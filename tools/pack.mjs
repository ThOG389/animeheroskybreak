import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { zipSync } from "fflate";

// An overlay for an existing checkout, not another copy of its arena and audio.
const paths = [
  "index.html",
  "combos.html",
  "skybreak.js",
  "skybreak.css",
  "skybreak.webmanifest",
  "mark.svg",
  "worker.js",
  "notices.txt",
  "three-license.txt",
  ...["fighters", "images"].flatMap((dir) => readdirSync(`dist/${dir}`).map((file) => `${dir}/${file}`)),
];
const files = Object.fromEntries(paths.map((path) => [path, readFileSync(`dist/${path}`)]));
if (!files["skybreak.js"].equals(readFileSync("public/skybreak.js"))) {
  throw Error("Rebuild the mod with npm run build before packaging it");
}
const zip = zipSync(files, { level: 7 });
writeFileSync("skybreak-roster.zip", zip);
console.log(`skybreak-roster.zip: ${paths.length} replacement files (${(zip.length / 1048576).toFixed(1)} MiB)`);
