// Writes the site and the API in Vercel's Build Output format:
// https://vercel.com/docs/build-output-api
import { build } from "esbuild";
import fs from "fs";

const out = ".vercel/output";
const fn = `${out}/functions/api.func`;
const json = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(fn, { recursive: true });
fs.cpSync("dist/public", `${out}/static`, { recursive: true });

await build({
  entryPoints: ["server/vercel.ts"], outfile: `${fn}/index.js`, bundle: true, platform: "node", format: "cjs",
  external: ["pg-native"], footer: { js: "module.exports = module.exports.default;" },
});
json(`${fn}/package.json`, { type: "commonjs" });
// Mumbai, next to the database: every request makes several queries, so distance adds up.
json(`${fn}/.vc-config.json`, { runtime: "nodejs22.x", handler: "index.js", launcherType: "Nodejs", shouldAddHelpers: false, regions: ["bom1"] });
json(`${out}/config.json`, {
  version: 3,
  routes: [
    { src: "/(.*)", headers: { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin" }, continue: true },
    { src: "/assets/(.*)", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { src: "/api(/.*)?", dest: "/api" },
    { handle: "filesystem" },
    { src: "/(.*)", dest: "/index.html" },
  ],
});
