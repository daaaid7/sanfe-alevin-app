import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "www");
const files = ["index.html", "app.js", "styles.css", "manifest.webmanifest", "service-worker.js", "standings.json"];

const standings = JSON.parse(await readFile(resolve(root, "standings.json"), "utf8"));
let embeddedApp = await readFile(resolve(root, "app.js"), "utf8");
const teamsPattern = /let teams = \[.*?\];\s*let standingsRound = \d+;/s;
if (!teamsPattern.test(embeddedApp)) throw new Error("No se encontró la tabla inicial en app.js");
embeddedApp = embeddedApp.replace(teamsPattern, () => `let teams = ${JSON.stringify(standings.teams)};\nlet standingsRound = ${Number(standings.round) || 1};`);
if (Array.isArray(standings.matches)) {
  const matchesPattern = /let officialMatches = \[.*?\];/s;
  if (!matchesPattern.test(embeddedApp)) throw new Error("No se encontró officialMatches en app.js");
  embeddedApp = embeddedApp.replace(matchesPattern, () => `let officialMatches = ${JSON.stringify(standings.matches)};`);
}
for (const htmlPath of [resolve(root, "Sanfe-android.html"), resolve(root, "Sanfe-movil", "Sanfe-android.html")]) {
  const html = await readFile(htmlPath, "utf8");
  const appScriptPattern = /<script>\s*let teams = \[.*?<\/script>/s;
  if (!appScriptPattern.test(html)) throw new Error(`No se encontró el script integrado en ${htmlPath}`);
  const updated = html.replace(appScriptPattern, () => `<script>\n${embeddedApp}\n</script>`);
  await writeFile(htmlPath, updated, "utf8");
}

await mkdir(output, { recursive: true });
for (const file of files) {
  await cp(resolve(root, file), resolve(output, file));
}
await cp(resolve(root, "assets"), resolve(output, "assets"), { recursive: true, force: true });