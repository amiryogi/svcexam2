# SVI +2 Exam Management

An admin-only web application for **Siddhartha Vanasthali Institute** that replaces the old MS Access
exam database (`StudentsDBforwebsite.accdb`). It manages Grade 11–12 (NEB) students, subject
enrollment, terminal/final exams, mark entry, results and A4 grade-sheet printing.

| Layer    | Technology |
|----------|------------|
| Frontend | React 19 · Vite · Tailwind CSS 4 · React Router · TanStack Query · React Hook Form |
| Backend  | Node 24 · Express 5 · Prisma 6 · Zod 4 · argon2 · Puppeteer (PDF) · ExcelJS |
| Database | MySQL 8.4 |
| Shared   | `@svi/shared` – Zod schemas, types and the NEB grading engine used by both sides |
| Language | TypeScript everywhere (strict) |

## Features

- **Students**: create, edit, search, soft-delete/restore, CSV import. Dates of birth in B.S. and A.D. are converted automatically and checked against each other.
- **Enrollment**: academic year → grade → stream → section/roll/symbol no. Subjects are chosen from **curriculum groups** (e.g. "Compulsory", "Social Studies / Mathematics", "Optional III"), and the API enforces the minimum and maximum per group. There is also a bulk symbol-number editor, a Grade XI → XII promotion that maps subjects by family code (only students who passed the published Grade XI Final move up), and a "Mark XII passed out" step that sets students who passed the Grade XII Final to *Passed out*. Academic years are named by the B.S. year the session **starts** (e.g. `2083` for the 2083/84 session). Grade sheets print each exam's own **Conducted in** year, so a Grade XI Final held in 2084 belongs to academic year 2083 and prints "conducted in 2084".
- **Exams**: any number of exams per year and grade (First Terminal, Send-up, Final …). An exam moves through `Draft → Mark entry → Published → Locked`. Full marks can be overridden per exam, and a component can be left out (e.g. a terminal exam with no internal marks).
- **Dashboard**: for each exam open for mark entry, which subjects still have missing marks (one click opens that grid), or that all marks are in and it is ready to publish.
- **Mark entry**: a spreadsheet-style grid with keyboard navigation (Enter / ↑ / ↓) and Present/Absent/Withheld status. Type `A` for absent or `W` for withheld, or paste a column of marks copied from Excel (`AB`/`W` codes are understood). The subject list shows how many marks are in, and Previous/Next buttons step through subjects; pending marks save when you switch. If two people change the same mark, neither is overwritten: the row shows both values and asks which to keep.
  - Shows a live grade for each mark and validates it against the full mark.
  - Saves automatically after you stop typing.
  - Uses optimistic locking: if two people edit the same cell, the second save is reported as a conflict instead of overwriting.
- **Results**: computed live with the NEB rules. The results screen can search, sort by roll, name or GPA, show each student's class position (rank by GPA among students who passed every subject; ties share a position), expand a student to see their marks, and show a subject summary (pass %, average and highest grade point, grade spread). **Publishing freezes each student's grade sheet** as a snapshot, so later edits to names, subjects or the grade scale cannot change grade sheets that were already issued. Unpublishing keeps the old snapshots (with the reason) in `superseded_result_snapshots`, so every issued version stays on record.
- **Printing**: A4 grade sheets (one student, or a whole class at once) and a landscape mark ledger, printed through the browser's print dialog ("Save as PDF" makes the file), plus the ledger as Excel. Drafts print with a **PROVISIONAL** watermark.
- **Admit cards**: from an exam's *Results & printing* tab, for the whole class, the selected stream and section, or one student. Eight cards per A4 page with dashed cut lines; each shows the school, the exam and its year, the student's name, grade, section, roll no., stream and symbol no. (left blank to fill in by hand when not set), and the principal's signature line. They use the current enrollments, at any exam status.
- **A5 terminal result sheets**: a terminal exam can print, instead of the official A4 grade sheet, an A5 sheet with **grades only** or **marks only** (full, pass and obtained marks with total, percentage and result; a withheld mark makes the result WITHHELD with no total or percentage), two per A4 landscape page to cut in half. These sheets carry only the date of issue and the campus chief's signature, with no footnote. Choose it under the exam's *Result sheet* setting (changeable after publishing).
- **Setup**: school details and logo, signatories, academic years, streams, subjects (NEB codes, credit hours, full marks), curriculum groups, grade scale, and administrator accounts.
- **Audit log**: every change, sign-in, publish and print, with before/after values.

## NEB grading rules

The defaults live in [packages/shared/src/grading/neb.ts](packages/shared/src/grading/neb.ts) and are seeded into the database. They can be edited under **Setup → Grade scale** without changing any code.

1. **Component grade**: the theory (TH) and internal (IN) components are each graded on their percentage. ≥90 A+ 4.0, ≥80 A 3.6, ≥70 B+ 3.2, ≥60 B 2.8, ≥50 C+ 2.4, ≥40 C 2.0, ≥35 D 1.6, otherwise **NG**. The pass percentage is stored per component (35% by default).
2. **NG rule**: if TH **or** IN is NG, absent or withheld, the whole subject is **NG**.
3. **Subject final grade point**: (GP<sub>TH</sub>×CH<sub>TH</sub> + GP<sub>IN</sub>×CH<sub>IN</sub>) / CH. It is mapped with NEB's "above X" table: >3.6 A+, >3.2 A, >2.8 B+, >2.4 B, >2.0 C+, >1.6 C, =1.6 D.
4. **GPA**: Σ(CH×GP) / ΣCH, to 2 decimals. It is **withheld ("—") when any subject is NG**. This is a setting.
5. All arithmetic is done in integer hundredths, so values that land exactly on a boundary can't round down by mistake (e.g. 2.8 computed as 2.7999999999999996).

> ⚠️ Before production use, check the scale, the final-grade table and the GPA-withholding rule against the latest NEB directive.

## Repository layout

```
apps/api            Express API (Prisma schema & migrations in apps/api/prisma)
apps/web            React SPA
packages/shared     Zod schemas, DTO types, grading engine (+ tests)
tools/import-access PowerShell exporter for the old Access database
docker/             Dockerfiles, Nginx config, backup script
```

## Local development

Requirements: Node 24+, and either Docker (for MySQL) or a local MySQL 8.4.

```bash
npm install                       # installs all workspaces, generates the Prisma client
docker compose up -d              # MySQL on 127.0.0.1:3306 (or use your own MySQL)
cp apps/api/.env.example apps/api/.env
npm run db:deploy -w @svi/api     # apply migrations
npm run db:seed                   # grade scale, streams, Grade 11 subjects, curriculum
npm run create-admin              # interactive; there is no default password
npm run dev:api                   # http://localhost:4000
npm run dev:web                   # http://localhost:5173 (proxies /api to the API)
```

The web app prints reports in the browser: the API sends the report page (`?as=html`) and the browser's print dialog makes the PDF. The API can still render PDFs itself for direct report links, using a locally installed Chrome, Chromium or Edge. Common install paths are detected automatically; otherwise set `CHROME_PATH` in `apps/api/.env`.

Quality checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Importing the old Access database

Each academic year's results live in their own Access file (e.g. `Final Exam XI (2081).accdb`) with the tables `StudentDetails`, `NEB_Details`, `Subject` and `Scores`. Import one file per year as follows.

**[tools/import-access/IMPORT-GUIDE.md](tools/import-access/IMPORT-GUIDE.md)** is the detailed step-by-step version for the live cPanel server, with what to look for in each output and fixes for common errors. The summary:

**On a Windows PC** (with Access or the Access Database Engine installed):

1. Export the tables. The `.accdb` is opened **read-only**. This writes four CSV files and `svi-import.zip` to `tools/import-access/out/`:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\import-access\export-accdb.ps1 -Database ".\Final Exam XI (2081).accdb"
   ```
2. Check the data. This needs no database: it prints counts, missing dates and numbers, and every warning.
   ```bash
   npm run import:access:check -w @svi/api -- --dir ../../tools/import-access/out --year 2081
   ```

**On the server** (cPanel):

3. In File Manager, create `svi-import` in the home folder (**not** in `public_html`), empty it if it already exists, then upload and extract `svi-import.zip` into it.
4. In Terminal, run the dry run. It imports everything inside a transaction, prints a summary, then rolls back:
   ```bash
   source /home/<cpuser>/nodevenv/svi-api/22/bin/activate && cd /home/<cpuser>/svi-api
   node dist/scripts/importAccess.js --dir /home/<cpuser>/svi-import --year 2081 --grade 11 --exam Final --dry-run
   ```
   If the summary looks right, run the same command without `--dry-run`.
   - Locally, against a development database, use `npm run import:access -w @svi/api -- …` with the same options instead.
   - `--year` is the session's **starting** year: a file of the XI Final held in 2083 is session 2082, so use `--year 2082 --exam-year-bs 2083`.
   - `--exam-year-bs` / `--exam-year-ad` are optional: by default, grade sheets print the academic year as the year the exam was conducted. Either way, it can be changed later under the exam's **Edit**.

**In the app:**

5. Open the imported exam, set the date of issue, and compare a few grade sheets with the paper ones. Then click **Publish results**.
6. Delete the CSV files and the zip, on the server (`svi-import`) and on the PC (`tools/import-access/out`). They contain student personal data.

**How records are matched and fixed:**

- **Admission numbers:** new students get `SVI-<year>-<Access StuId>`, e.g. `SVI-2081-0001`, because every yearly file numbers students from 1. Override this with `--admission-prefix`.
- **Existing students:** they are found by NEB registration number first, then by admission number, and keep their admission number. If an admission number already belongs to a student with a different registration number, the import stops and saves nothing.
- **Re-running:** the import is idempotent. Re-running it updates the existing records instead of creating duplicates.
- **Data clean-up:**
  - Surnames stored in `MiddleName` are moved to the last name.
  - B.S. dates stored as `m/d/yyyy` text or in Access Date fields are both read.
  - The A.D. date is recalculated from the B.S. date.
  - Students already enrolled in the same grade in another year stop the import, because that usually means last year's files were uploaded. Real repeaters are let through with `--allow-repeaters`.
  - Every subject combination is checked against the curriculum. If a student's subjects don't fit their recorded stream but fit exactly one other stream, that stream is used, and the dry run lists each correction (Access files often record the wrong stream).

**Verified on real files:** the Grade XI file of the 2083 Final (session 2082) imported 64 students and 768 marks with no warnings. 63 of 64 GPAs are identical to the Access calculation. The exception is student 3 (0/50 in Computer Science theory), who Access wrongly graded "C" and who is now correctly NG with the GPA withheld.

## Importing marks from Excel

Terminal-exam marks kept by teachers in a workbook can be loaded into an existing exam with `importMarks`. The workbook needs:

- one sheet per class, named (or titled) with the grade and stream, e.g. `XII MGMT`, `XI SCIENCE`;
- a header row of subject abbreviations (`ENG`, `NEP`, `ECO`, `ACC`, `CHE`, `PHY`, `HM`, `CS` …) with a full-mark row under it (`FM 75`). The block may repeat further down a sheet;
- one row per student: roll number in column A, name in column B, then one cell per subject.

| Cell | Meaning |
| --- | --- |
| a number | theory mark (must not exceed the FM, which must match the exam's theory full mark) |
| `A` | absent |
| `*` or blank | left as it is (a blank also means the student doesn't take the subject) |

Each grade's exam is found by year and name, and must be in **Mark entry**. Students are matched in this order:

1. by stream and roll number, checked by name;
2. by the same name under another roll (common after promotion, which keeps last year's roll numbers);
3. by the clearly closest similar name (spelling differences, a missing middle name). The report lists each of these to check.

Marks are saved through the same code as mark entry in the app, and each change is in the audit log. **The workbook wins:** marks already in the app are overwritten. Any error stops the import before anything is saved.

**New students (`--create-students`):** students who match nobody in that year's class are created and enrolled, with the sheet's roll number and its non-blank subject columns as their subjects (checked against the curriculum). They get admission numbers like `SVI-2083-G11-MGMT001` (`--admission-prefix` changes `SVI-2083-`). The sheet then needs a **Gender** column (M/F), in the subject row or the FM row; for students without one, `--default-gender O` (or `M`/`F`) creates them with that gender as a placeholder, listed in the report, to correct in the app later. A student is never created when someone with the same or a similar name already exists in the app outside this year's classes: enroll or promote them in the app instead. A student with no marks at all is skipped. Fill in the other details (date of birth, NEB registration number …) in the app later.

On the server, after uploading the deploy zip and the workbook (e.g. to `/home/<cpuser>/svi-import`):

```bash
source /home/<cpuser>/nodevenv/svi-api/22/bin/activate && cd /home/<cpuser>/svi-api
node dist/scripts/importMarks.js --file "/home/<cpuser>/svi-import/First Term 2083.xlsx" --year 2083 --exam "First Term" --create-students
# read the report, then save:
node dist/scripts/importMarks.js --file "…" --year 2083 --exam "First Term" --create-students --user <your username> --commit
```

Without `--commit` nothing is saved. `--parse-only` checks just the workbook, without the database. Locally: `npm run import:marks -w @svi/api -- --file …`. Delete the workbook from the server afterwards: it contains student data.

## Deployment (Linux VPS with Docker)

1. Point a DNS record (e.g. `exam.school.edu.np`) at the server and open ports 80 and 443.
2. `cp .env.example .env`, then fill in `DOMAIN`, the database passwords and `BACKUP_PASSPHRASE`. Use long random values.
3. Get the first TLS certificate (Nginx needs it before it can start):
   ```bash
   docker compose -f docker-compose.prod.yml run --rm -p 80:80 --entrypoint certbot certbot \
     certonly --standalone -d "$DOMAIN" --agree-tos -m admin@your-school.edu.np
   ```
4. Start the stack, then seed the database and create the first admin:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   docker compose -f docker-compose.prod.yml exec api node dist/scripts/seed.js
   docker compose -f docker-compose.prod.yml exec api node dist/scripts/createAdmin.js
   ```
5. Sign in at `https://$DOMAIN`, then complete **Setup**: school details, logo, signatories, academic year, and the Grade 12 subjects.

**What runs:**
- `mysql`: internal network only, never published to the host.
- `api`: runs migrations on start, includes a health check, and runs as a non-root user.
- `web`: Nginx serving the SPA with TLS, HSTS and a strict CSP, and proxying `/api`.
- `certbot`: renews certificates every 12 hours.
- `backup`: a nightly encrypted `mysqldump` to `./backups`, kept for 30 days. Copy `./backups` off the server (rclone, S3 …) and test a restore regularly. The restore command is at the top of [docker/backup/backup.sh](docker/backup/backup.sh).

**Scaling:** sessions are stored in MySQL, so the API is stateless and can be scaled with `--scale api=N` behind Nginx. The per-IP rate limiter is in-memory per replica, while account lockout is stored in the database and so applies across all replicas. If bulk PDF exports grow, move them to a job queue.

## Deployment (cPanel shared hosting)

Both parts run on the same cPanel account (here NestNepal, on its WebPro server since November 2026), each on its own subdomain:
- **API:** a Node app (**Setup Node.js App**) at `https://api.nevanhandicraft.com.np`.
- **Web app:** static files at `https://svc.nevanhandicraft.com.np`.

The browser calls the API directly. The API allows exactly the web app's address (`APP_ORIGIN`) with CORS ([apps/api/src/middleware/cors.ts](apps/api/src/middleware/cors.ts)). Both subdomains are on the same *site*, so the `SameSite=Strict` session cookie, the CSRF check and the logo images all keep working.

The web app used to run on Vercel, which forwarded `/api/*` to the API ([apps/web/vercel.json](apps/web/vercel.json), now unused). The host's Imunify360 firewall kept blocking requests coming from Vercel's servers, so the web app moved to the same hosting.

### Deploying with Git (current method)

Nothing is built on the server. `npm run deploy:git` builds the API bundle and the web app on your PC (the same output as the zips described below), commits them to the `deploy` branch of this repository and pushes it. On the server, cPanel's **Git Version Control** holds a clone of that branch, and its `.cpanel.yml` (generated from [scripts/cpanel.yml](scripts/cpanel.yml)) copies `api/` into `~/svi-api`, runs `npm install`, `prisma generate` and `prisma migrate deploy` (with the Wasm flag, see the Prisma gotcha below) inside the app's Node environment, restarts Passenger through `tmp/restart.txt`, and copies `web/` into the web subdomain's document root.

**First time on a server** (the Node app must exist before the first deploy, because `.cpanel.yml` uses its `nodevenv`):

1. Create the API subdomain, the database and `~/svi-storage` as in steps 2–4 of "API (cPanel)" below, and the web subdomain as in step 2 of "Web app". Its document root must match `--web-root` (default `svc.nevanhandicraft.com.np`).
2. *Setup Node.js App → Create Application* with the settings and environment variables of step 5 of "API (cPanel)". Skip **Run NPM Install**.
3. On your PC: `npm run deploy:git`. Options: `--api-origin`, `--home` (default `/home2/nevanhan`, the account's home directory on WebPro: `echo $HOME` in Terminal shows it), `--node` (default `22`, the Node version chosen in step 2), `--web-root` (the web app's document root folder), `--web-origin` (default `https://svc.nevanhandicraft.com.np`, the web app's address, used in the `deploy:check` command it prints), and `--no-push` to only commit locally.
4. cPanel → *Git Version Control* → **Create**: turn on *Clone a Repository*, clone URL `https://github.com/amiryogi/svcexam2.git`, repository path `<home>/repositories/svcexam2` (on WebPro `/home2/nevanhan/repositories/svcexam2`). Then *Manage → Basic Information*: set the checked-out branch to `deploy` and save. On *Pull or Deploy*, click **Deploy HEAD Commit** and read the whole log: no task may show an error. cPanel stops at the first task that fails, so a complete deployment runs through `prisma migrate deploy`, the `touch` of `tmp/restart.txt` and the four web tasks (copy the assets, copy the other files, copy `build-id.txt`, remove old assets). A log that ends earlier failed at its last task.
5. For a new installation, finish with `npm run db:seed:prod` and `npm run create-admin` in Terminal (step 6 of "API (cPanel)"). Then run the `npm run deploy:check -- …` command that `deploy:git` printed.

**Every update:** `npm run deploy:git`, then in cPanel → *Git Version Control → Manage → Pull or Deploy*: **Update from Remote**, then **Deploy HEAD Commit**. Then run the `npm run deploy:check -- …` command that `deploy:git` printed at the end, on your PC. It requests the web app's page, each script and stylesheet the page loads, and the API health address, and fails if one of them is missing. It also compares build ids: `deploy:git` writes a hash of the build into `build-id.txt` in both halves, the web app serves it and `/api/v1/health` reports it. So the check fails if the web copy did not run, or if the API is still the old process. When only the API's build is old and the log shows no error, Passenger has not restarted: click **Restart** in *Setup Node.js App*. The script prints "Nothing changed" and makes no commit when the build is identical to the last deploy.

The zip steps below are the fallback when Git Version Control is not available.

### API (cPanel)

1. **Build the bundle** on your PC: `npm run build:deploy`. This creates `deploy/svi-api.zip`, which contains the compiled API, Prisma migrations, `@svi/shared`, a lockfile and `app.cjs` (the Passenger startup file).
2. **Subdomain:** in cPanel, go to *Domains*, create `api.nevanhandicraft.com.np`, and run *SSL/TLS Status → Run AutoSSL*.
3. **Database:** in *MySQL Databases*, create a database and a user, and add the user to the database with ALL PRIVILEGES. The real names carry your cPanel prefix, e.g. `cpuser_svi`.
4. **Upload:** in *File Manager*, create `/home/<cpuser>/svi-api` (outside `public_html`), upload `svi-api.zip` there and extract it. Also create `/home/<cpuser>/svi-storage`, where uploaded logos are stored.
5. **Setup Node.js App → Create Application:**
   - Node.js version: the newest **22.x** the host offers (puppeteer-core needs 22.12 or newer)
   - Application mode: Production
   - Application root: `svi-api`
   - Application URL: `api.nevanhandicraft.com.np`
   - Application startup file: `app.cjs`
   - Environment variables:

   | Name | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `mysql://cpuser_svi:PASSWORD@localhost:3306/cpuser_svi` (URL-encode special characters in the password) |
   | `APP_ORIGIN` | `https://svc.nevanhandicraft.com.np`, the web app's exact address, with no trailing slash |
   | `COOKIE_SECURE` | `true` |
   | `TRUST_PROXY` | `1` (the hosting's web server in front of Node; see the check below) |
   | `STORAGE_DIR` | `/home/<cpuser>/svi-storage` |

6. Click **Run NPM Install**. Then open **Terminal**, paste the `source …/activate && cd …` command shown at the top of the app page, and run (the Prisma CLI needs `--disable-wasm-trap-handler` on this hosting; see the Prisma gotcha below):
   ```bash
   node --disable-wasm-trap-handler node_modules/prisma/build/index.js generate
   node --disable-wasm-trap-handler node_modules/prisma/build/index.js migrate deploy
   npm run db:seed:prod
   npm run create-admin
   ```
7. **Restart** the app. `https://api.nevanhandicraft.com.np/api/v1/health` should return `{"status":"ok"}`.

**Printing:** grade sheets and ledgers are printed by the user's browser, so the server never runs Chrome. Shared hosting's process limit (about 100 threads per account on NestNepal, shared by all of the account's Node apps) is too low for headless Chromium, which needs about 50 threads. Direct PDF links to the API therefore fail there with "PDF rendering is not configured".

**Shared-hosting gotchas we hit:**
- Imunify360 bot-protection blocked requests that came through Vercel's proxy (403 `Access denied by Imunify360 bot-protection`). The API only saw Vercel's data-centre addresses, and those change all the time, so no IP whitelist could help. That's why the web app now runs on the same hosting and browsers call the API directly.
  - If blocks still happen, ask the host to disable bot-protection (WebShield anti-bot) for the API subdomain. The app has its own login, rate limiting and CSRF checks, and ordinary ModSecurity rules can stay on.
  - The web app retries requests that the firewall blocks with a 403 for about 15 s, and keeps unsaved marks on screen until they save.
- A blank white page on the web address, while the API health check is fine, means the `assets` folder is missing from the web document root: the server then answers every script request with `index.html`. `npm run deploy:check` reports it. This happened after the move to WebPro (November 2026): the folder was gone and the Git deployment could not put it back, because cPanel stops a deployment at the first task that fails and the web copy came last, after the Prisma task (see the next point). The tasks now use absolute paths. The web copy still runs last, so a failed API task leaves the previous web app in place, which still works. It adds the new assets before it replaces `index.html` and removes old assets only after that, so the live page never refers to missing files. On a new server the web root stays empty until the API tasks succeed. To repair by hand, run `cp -R ~/repositories/svcexam2/web/. ~/svc.nevanhandicraft.com.np/` in Terminal.
- `RangeError: WebAssembly.Instance(): Out of memory: Cannot allocate Wasm memory for new instance` from `npx prisma …` (in the deployment log or in Terminal): the Prisma CLI loads WebAssembly, for which Node reserves about 10 GB of address space, and WebPro's memory limit refuses that. Run the Prisma CLI with the flag on the node command line (Node 22.2 or newer), as `.cpanel.yml` does: in Terminal, after the app's `source …/activate && cd ~/svi-api`, `node --disable-wasm-trap-handler node_modules/prisma/build/index.js generate` and `node --disable-wasm-trap-handler node_modules/prisma/build/index.js migrate deploy`. `NODE_OPTIONS=--disable-wasm-trap-handler npx prisma …` did not help in the December 2026 deployment.
- If cPanel Terminal or Setup Node.js App fail with `Resource temporarily unavailable`, the account is at its process limit. `kill -9 -1` in Terminal (a shell built-in, so it still works) ends all of the account's processes, and the Node apps restart on their next request.

### Web app (cPanel subdomain)

1. **Build the bundle** on your PC: `npm run build:web-deploy`. This creates `deploy/svi-web.zip`, the built app for the API at `https://api.nevanhandicraft.com.np` (another API address: `npm run build:web-deploy -- --api-origin https://…`). It includes `.htaccess` files that replace what `vercel.json` did on Vercel: every app path is served `index.html`, plus the security headers (CSP allowing the API address) and caching.
2. **Subdomain:** in cPanel → *Domains*, create `svc.nevanhandicraft.com.np`. Note its **document root** (e.g. `/home/<cpuser>/svc.nevanhandicraft.com.np`), then run *SSL/TLS Status → Run AutoSSL*.
3. **Upload:** in *File Manager*, open the document root, delete anything already there (e.g. a default `index.html` or `cgi-bin`), upload `svi-web.zip` and extract it. Turn on *Settings → Show Hidden Files* to see the `.htaccess` files.
4. **API settings:** in *Setup Node.js App*, set `APP_ORIGIN` to `https://svc.nevanhandicraft.com.np` and `TRUST_PROXY` to `1`, then **Restart**.
5. Open `https://svc.nevanhandicraft.com.np`, sign in, and complete **Setup** as in step 5 of the Docker section if this is a new installation.

Logins only work on the address in `APP_ORIGIN`; the API refuses every other origin.

### Checks after the first deploy

- Open the **Audit** page and check that the IP address on your own sign-in is your real public IP. If it shows `127.0.0.1` or a server address, change `TRUST_PROXY` (try `2`) and restart. The login rate limiter depends on this IP.
- Print a grade sheet and a ledger. Reload a deep link such as `/students` and check that you're still signed in.
- Backups: turn on the host's database backups (e.g. JetBackup in cPanel), or download a copy regularly from *phpMyAdmin → Export*.

### Updating

With Git Version Control, see "Deploying with Git" above. By zip:

- **Web:** run `npm run build:web-deploy`, then in File Manager delete the old `assets` folder in the web app's document root, upload `svi-web.zip` and extract it, overwriting. No restart is needed. Pushing to Git no longer deploys the web app.
- **API:**
  1. Run `npm run build:deploy` on your computer (stop `npm run dev:api` first; on Windows it locks a Prisma file and the build fails with `EPERM`).
  2. Upload `svi-api.zip` and extract it over `svi-api` (this overwrites `dist/` and `prisma/`).
  3. Click **Run NPM Install** if dependencies changed. Then run `node --disable-wasm-trap-handler node_modules/prisma/build/index.js generate` in Terminal (after the app's `source …/activate && cd …` command) if dependencies **or `prisma/schema.prisma`** changed (any update with a new migration). The bundle has no postinstall (on this hosting npm would run it outside the app folder, where it fails), and without a regenerated Prisma client the API starts but crashes on the new tables.
  4. Run `node --disable-wasm-trap-handler node_modules/prisma/build/index.js migrate deploy` in Terminal if there are new migrations. (Plain `npx prisma …` fails on this hosting with "Cannot allocate Wasm memory"; see the Prisma gotcha above.)
  5. Click **Restart**.

### Moving to another cPanel server

When the host moves the account to a new server (November 2026: Cloud Babal → WebPro), the transfer copies the home folder, the subdomains, their certificates and the MySQL database, but **not** the Node.js application: the *Setup Node.js App* entry, `~/nodevenv/` and the Passenger block in the API subdomain's `.htaccess` are server-specific, and the Node version may differ (WebPro offers 22.x; Cloud Babal had 24). On the new server:

1. Take safety copies from the old server first: phpMyAdmin → Export of the database, a zip of `svi-storage`, and the app's environment variables (`DATABASE_URL` holds the database password). Compare `SELECT COUNT(*), MAX(updated_at) FROM marks` on both servers; if the old one is newer, import the dump on the new one before anyone signs in.
2. Delete the copied `~/nodevenv/svi-api` and `svi-api/node_modules`, and remove the `CLOUDLINUX PASSENGER CONFIGURATION` block from the `.htaccess` in the API subdomain's document root.
3. Create the Node app again as in "API (cPanel)" above, with the same environment variables, but skip Run NPM Install. Then deploy with Git as in "Deploying with Git": `npm run deploy:git` on the PC, clone the repository in *Git Version Control*, check out `deploy`, **Deploy HEAD Commit**. No seed and no create-admin: the data is already there.
4. In *Zone Editor*, point the `api` and `svc` A records at the new server's IP. The host's transfer only changed the main domain's record, so the subdomains kept answering from the old server.
5. Run `npm run deploy:check`, sign in, and check the Audit page IP (see "Checks after the first deploy").

## Security summary

- **Admin-only.** Every API route except login requires a session. The only other public routes are `/api/v1/public/branding` and `/api/v1/public/logo`. They return just the school name, address and logo (already printed on every grade sheet), so the login page can show them. Roles are `SUPER_ADMIN` (manages users, can unlock exams) and `ADMIN`.
- **Passwords:** argon2id with OWASP parameters, a minimum of 10 characters with mixed case and digits. No default password exists. Changing a password signs out the account's other sessions.
- **Sessions:** a random 256-bit token in an `HttpOnly; Secure; SameSite=Strict` cookie (`__Host-` prefix in production). Only its SHA-256 hash is stored. Timeouts are 30 minutes idle and 12 hours absolute.
- **CSRF:** a synchronizer token (`X-CSRF-Token`), plus Origin/Referer checks, plus SameSite=Strict.
- **Login protection:** per-IP+username rate limiting, and the account locks after 5 failures for 15 minutes. Error messages are generic, and response times are the same for unknown and known usernames.
- **Validation:** every input is validated with Zod and all queries are parameterised (Prisma). Every value in PDF templates is HTML-escaped. Uploaded logos are checked by magic bytes.
- **Report printing:** the web app loads report pages into a sandboxed iframe that cannot run scripts. Server-side PDF rendering (where Chrome is installed) runs Chromium with JavaScript disabled and every network request blocked.
- **Headers and logs:** Helmet with `default-src 'none'` on the API and a strict CSP on the SPA. Logs (pino) redact cookies and CSRF tokens.

**Planned next:** TOTP two-factor login for admins, and a Playwright end-to-end suite in CI.
