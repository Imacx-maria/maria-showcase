// Shared by the capture scripts: rewrite the scripts a page loads, before they run, so demo data
// can be filmed without naming real companies or people. The app's own files are never changed.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Pairs [real name, name to show], from a file that stays on this machine (scripts/demo/local/). */
export const localNames = (file) => {
  const path = join(dirname(fileURLToPath(import.meta.url)), "local", file);
  if (!existsSync(path)) throw new Error(`${path} is missing: it lists the real names to replace and is not in the repository`);
  return JSON.parse(readFileSync(path, "utf8"));
};

/** `modulePath` exports default (url, body) => body. */
export const routeThrough = async (context, modulePath) => {
  if (!modulePath) return;
  const { default: transform } = await import(pathToFileURL(resolve(modulePath)).href);
  await context.route(/\.(js|jsx)(\?.*)?$/, async (route) => {
    // a small local server can refuse a burst of parallel requests; ask again
    let response;
    for (let attempt = 0; ; attempt++) {
      try {
        response = await route.fetch();
        break;
      } catch (err) {
        if (attempt === 5) throw err;
        await new Promise((done) => setTimeout(done, 150 * (attempt + 1)));
      }
    }
    const body = await response.text();
    await route.fulfill({ response, body: transform(route.request().url(), body) });
  });
};
