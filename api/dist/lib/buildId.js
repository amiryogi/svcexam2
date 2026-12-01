import { readFileSync } from 'node:fs';
/**
 * The deployed build's id, from build-id.txt in the app root (../../ from dist/lib/). Only
 * `npm run deploy:git` writes that file, so this is undefined in dev, Docker and zip deploys.
 * /api/v1/health reports it so `npm run deploy:check` can tell whether Passenger restarted.
 */
export const buildId = (() => {
    try {
        return readFileSync(new URL('../../build-id.txt', import.meta.url), 'utf8').trim() || undefined;
    }
    catch {
        return undefined;
    }
})();
//# sourceMappingURL=buildId.js.map