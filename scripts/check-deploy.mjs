// Checks a deployment from outside, the way a browser sees it: the web app's index.html, every
// /assets file it references, the API health endpoint, and the build id each half reports.
// Run it after "Deploy HEAD Commit"; `npm run deploy:git` prints the exact command.
// A missing asset is not a 404 on this hosting: the .htaccess single-page-app fallback answers with
// index.html, the browser refuses HTML as a script, and the page stays blank. So the content type is
// what gets checked.
// The API's health answer alone does not show which code is running (the old process answers it just
// as well), so the API's build id is compared with the web app's /build-id.txt and with --build.
//
// Usage: npm run deploy:check [-- --web-origin https://…] [--api-origin https://…] [--build <id>]
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    'web-origin': { type: 'string', default: 'https://svc.nevanhandicraft.com.np' },
    'api-origin': { type: 'string', default: 'https://api.nevanhandicraft.com.np' },
    build: { type: 'string' },
  },
});
const webOrigin = new URL(args['web-origin']).origin;
const apiOrigin = new URL(args['api-origin']).origin;
console.log(`Checking ${webOrigin} and ${apiOrigin}\n`);

// The host's Imunify360 firewall challenges or blocks clients that do not look like a browser.
const headers = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en',
};

let failed = false;
const report = (ok, what, detail) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}  (${detail})`);
  if (!ok) failed = true;
};
// The start of a response body, on one line, so a firewall page can be told from a broken deploy.
const excerpt = (body) => {
  const text = body.replace(/\s+/g, ' ').trim();
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
};
const get = (url) => fetch(url, { headers, signal: AbortSignal.timeout(20_000) });

// Fetches a URL and reports it; `check` returns an error text, or nothing when the response is fine.
const probe = async (url, check) => {
  try {
    const res = await get(url);
    const type = res.headers.get('content-type') ?? 'no content type';
    const body = await res.text();
    const problem = res.ok ? check(body, type) : 'not found or refused';
    if (problem) {
      report(false, url, `${res.status} ${type}: ${problem}`);
      if (body) console.log(`      body: ${excerpt(body)}`);
      if (res.status === 403 || /imunify|captcha|challenge/i.test(body))
        console.log('      This looks like the host firewall, not a broken deployment.');
      return null;
    }
    report(true, url, `${res.status} ${type}`);
    return body;
  } catch (err) {
    report(false, url, err instanceof Error ? (err.cause?.message ?? err.message) : String(err));
    return null;
  }
};

const index = await probe(`${webOrigin}/`, (body) =>
  body.includes('<div id="root">') ? undefined : 'this is not the app page',
);
if (index !== null) {
  const assets = [...index.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  if (assets.length === 0) report(false, `${webOrigin}/`, 'index.html references no /assets files');
  for (const asset of assets) {
    await probe(webOrigin + asset, (_body, type) =>
      type.includes('text/html') ? 'the file is missing, index.html was served instead' : undefined,
    );
  }
}

// The web app's build id; a missing file comes back as index.html (the fallback), so that means none.
let webBuild;
try {
  const res = await get(`${webOrigin}/build-id.txt`);
  const body = (await res.text()).trim();
  if (res.ok && !(res.headers.get('content-type') ?? '').includes('text/html')) webBuild = body;
} catch {
  // Reported below as "no build id".
}

let apiBuild;
const health = await probe(`${apiOrigin}/api/v1/health`, (body) =>
  body.includes('"status":"ok"') ? undefined : 'unexpected health response',
);
if (health !== null) {
  try {
    apiBuild = JSON.parse(health).build;
  } catch {
    // Not JSON: already reported by the health probe's check.
  }
}

const show = (id) => id ?? 'none';
if (args.build) {
  report(
    webBuild === args.build,
    'web app build',
    `expected ${args.build}, found ${show(webBuild)}`,
  );
  report(apiBuild === args.build, 'API build', `expected ${args.build}, found ${show(apiBuild)}`);
} else if (webBuild || apiBuild) {
  report(webBuild === apiBuild, 'same build', `web app ${show(webBuild)}, API ${show(apiBuild)}`);
} else {
  console.log('\nNote: neither half reports a build id (not deployed with deploy:git), so this');
  console.log('cannot confirm that the API is running the new code.');
}

if (failed) {
  console.error(
    '\nThe deployment is not healthy. See README, "Deploying with Git".\n' +
      'A build that differs from the expected one: the deployment log stopped before that half was\n' +
      'copied (read it in cPanel), or, for the API, Passenger has not restarted (click Restart in\n' +
      'Setup Node.js App).',
  );
  process.exitCode = 1;
} else console.log('\nThe web app and the API are up.');
