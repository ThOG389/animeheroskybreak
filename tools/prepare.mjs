// Adapter for the published Skybreak build at millZach/skybreak@74802a4.
// All edits are made to the local mod build, never the user's checkout.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { roster } from "./roster.mjs";
import { buildFighters } from "./models.mjs";

const UPSTREAM_COMMIT = "74802a413039d9435febd24295245cc8122f2539";
if (!process.argv[2]) throw Error("Usage: node tools/prepare.mjs /path/to/skybreak");
const checkout = resolve(process.argv[2]);
const assets = join(checkout, "assets");
let runtime = readFileSync(join(assets, "index-B7gX6jpf.js"), "utf8");
if (
  createHash("sha256").update(runtime).digest("hex") !==
  "647326d1374d8abcb6eefea35794771b56eabe47940998401c11708ac6e5e9e3"
) {
  throw Error("Expected the build from Skybreak commit " + UPSTREAM_COMMIT);
}

function replace(find, value) {
  const index = runtime.indexOf(find);
  if (index < 0 || index !== runtime.lastIndexOf(find)) throw Error("Unexpected Skybreak hook: " + find);
  runtime = runtime.slice(0, index) + value + runtime.slice(index + find.length);
}

function section(prefix, end, value) {
  const start = runtime.indexOf(prefix);
  const stop = runtime.indexOf(end, start);
  if (start < 0 || stop < 0) throw Error("Missing section: " + prefix);
  replace(runtime.slice(start, stop), value);
}

const fighters = Object.entries(roster);
const meta = Object.fromEntries(fighters.map(([key, { highlights, beam, portrait, ...data }]) => [key, data]));
const names = Object.fromEntries(fighters.map(([key, f]) => [key, f.name.toLowerCase()]));
const colors = Object.fromEntries(fighters.map(([slot, f]) => [slot, f.beam]));
const glow = Object.fromEntries(fighters.map(([, f]) => [f.name, f.highlights]));
const data = JSON.stringify;
section("pu={kira:", ",mu=Object.keys(pu)", "pu=" + data(meta));
section("ch={Kira:", ";function lh(", "ch=" + data(glow));
section("zh={kira:", ",Bh=0xfffefa", "zh=" + data(colors));
replace("t.name===`Ion`", "t.name===`Ichigo`");
replace("x_=`kira`,S_=`rook`", "x_=`rook`,S_=`kira`");
replace("`Five rivals`", "`Three rivals`");
replace("`5 wins`", "`3 wins`");
replace("all five rivals", "all three rivals");
replace("Pick a rival for a quick duel or best of three.", "Choose a rival for a one-on-one duel.");
replace("Choose Combos for a guided lesson, or practice freely.", "Practice freely or learn a new combo.");
replace("Learn the moves and how to counter them.", "Review movement, attacks and counters.");
replace("`Jet Rise`", "`Jet Pistol`");
replace("`Iron Drive`", "`Dragon Rush`");
replace("`Starfall`", "`Shadow Clone`");
replace("`Phase Cut`", "`Flash Step`");
// Theme each fighter's charge and awakened aura separately from their signature beam color.
replace(
  "this.aura(t,n,a)",
  "this.aura(t,t.id===`rook`?(t.transformed?[0xe65804,0xffba08,0xfffeaa]:[0x2368e8,0x7fd8ff,0xf2fcff]):t.id===`kira`&&t.transformed?[0x7352c9,0xe8e0ff,0xffffff]:t.id===`vale`&&t.transformed?[0xd94600,0xffa800,0xfff3a6]:n,a)",
);
// Center and tighten the awakened eye gleam to match the custom 3x2 face atlas without staining eyelids.
replace(
  "float iris=1.-smoothstep(1.45,2.,length(vec2(abs(head.x)-4.73,head.y-174.38)));\n      c += accent*iris*burst*smoothstep(.04,.44,max(detail.g,max(detail.b,detail.r)))*.82;",
  "float iris=1.-smoothstep(.65,1.15,length(vec2(abs(head.x)-4.3,head.y-174.9)));\n      c += accent*iris*burst*smoothstep(.04,.44,max(detail.g,max(detail.b,detail.r)))*.28;",
);
replace(
  "[...Object.keys(lg),`charge`,`air`,`score`]",
  "[...Object.keys(lg).filter(key=>key!==`bront`&&key!==`sen`),`charge`,`air`,`score`]",
);
replace("includes(t)?3:1,n=r_(mu.indexOf", "includes(t)?2:1,n=r_(mu.indexOf");
runtime = runtime.replaceAll("`skybreak.`+e", "`skybreak.four.`+e");
runtime = runtime.replaceAll("</kbd> Move <kbd>", "</kbd> Navigate <kbd>");

// Keep the native engine's input, camera, IK, effects, sound and match logic.
// Load uncompressed .glb files directly (avoiding .gz stripping and double-gzip
// issues on static hosts), validate GLB headers against SPA HTML fallbacks, and
// fall back to .glb.gz or the pinned upstream commit only if a local asset is absent.
section(
  "var e=new URL(`./`,document.baseURI)",
  "var l=`attached`",
  `
const variants=${data(names)};
const artFiles=Object.fromEntries(Object.entries(variants).map(([slot,name])=>[slot,'./fighters/'+name+'.png']));
const upstreamBases=[
  'https://raw.githubusercontent.com/millZach/skybreak/${UPSTREAM_COMMIT}/assets/',
  'https://cdn.jsdelivr.net/gh/millZach/skybreak@${UPSTREAM_COMMIT}/assets/',
];
async function decodeAsset(response, isGlb, label) {
  if(!response.ok) throw Error('Unable to load '+label+' ('+response.status+')');
  const contentType = response.headers.get('content-type') || '';
  if(contentType.includes('text/html')) throw Error('Unexpected HTML response for '+label);
  let bytes = await response.arrayBuffer();
  if(isGlb){
    const head = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
    if(head.length===2 && head[0]===0x1f && head[1]===0x8b){
      if(!('DecompressionStream' in globalThis)) throw Error('Gzip decompression unavailable for '+label);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes = await new Response(stream).arrayBuffer();
    }
    if(bytes.byteLength<12) throw Error('Incomplete GLB for '+label);
    const view = new DataView(bytes);
    if(view.getUint32(0,true)!==0x46546c67 || view.getUint32(8,true)!==bytes.byteLength){
      throw Error('Invalid GLB data for '+label);
    }
  }
  return bytes;
}
async function c(file) {
  const isGlb = file.endsWith('.glb');
  const fighter = isGlb && variants[file.slice(0,-4)];
  const candidates = fighter
    ? ['./fighters/'+fighter+'.glb']
    : isGlb
      ? ['./assets/'+file, './assets/'+file+'.gz', ...upstreamBases.map(base=>base+file)]
      : ['./assets/'+file, ...upstreamBases.map(base=>base+file)];
  let lastError;
  for(const location of candidates){
    try{
      const response = await fetch(location);
      return await decodeAsset(response, isGlb, location);
    }catch(error){
      lastError = error;
    }
  }
  throw lastError || Error('Unable to load '+file);
}
`,
);
replace("this.makePortraits()", "this.portraits=artFiles");
// On a software renderer, reduce the 3D buffer before reducing responsiveness.
// The text, portraits and all input controls still render at display resolution.
replace("this.software&&!e?2:1", "this.software&&!e?1.35:1");
replace("Qh(104e4,t*n*1.22)", "Qh(56e4,t*n*1.22)");
replace("V_+=t,B_>=60", "V_+=t,B_>=(D_.software?12:60)");
replace("D_.software?innerWidth>960?.81:.87:.72", "D_.software?.68:.72");
replace("else if(__===`title`)D_.showcase(`kira`,F_,i,`title`);else if(__===`select`)", "else if(__===`select`)");
replace("kira:1.16,rook:1.39,bront:1.39,sen:1.13,ion:1.16,vale:1.26", "kira:1.21,rook:1.32,ion:1.25,vale:1.26");
replace("-.021*this.closeup", "-.068*this.closeup");
replace("e===`rook`?.073*(1-this.closeup)", "e===`rook`?.105*(1-this.closeup)");
// Guard callbacks against transitions before a match or renderer is initialized.
replace("loseFocus:()=>{__===`fight`&&!v_&&T_.winner===null&&e1()}", "loseFocus:()=>{__===`fight`&&!v_&&T_?.winner===null&&e1()}");
replace("function e1(){T_.winner===null&&", "function e1(){T_?.winner===null&&");
replace("function y1(e){if(v1(),N_||T_.clash||!D_.courtCamera)return null;", "function y1(e){if(v1(),N_||!T_||T_.clash||!D_?.courtCamera)return null;");
replace("function J_(){q_(`title`)", "function J_(){waitingToFight=false,q_(`title`)");
replace("function h1(e){if(__===`loading`)return!1;", "function h1(e){if(__===`loading`)return e.code===`Escape`?(J_(),!0):!1;");
replace("$(`retry`).onclick=()=>location.reload();", "$(`retry`).onclick=()=>retryGraphics(true);");
replace(
  "function s1(){let e=C_?S_:x_,t=pu[e];",
  "function s1(){let e=C_?S_:x_,t=pu[e];e_.dataset.fighter=variants[e];$(`preview-art`).src=artFiles[e];",
);
replace(
  "function l1(){if(c1(),",
  `function l1(){
  if(graphicsError){C1(graphicsError);return}
  if(!canPlay){
    waitingToFight=true;
    document.querySelector('.progress').hidden=false;
    $('retry').hidden=true;
    document.querySelector('.loader-text').textContent=loadLabel();
    q_('loading');
    return;
  }
  waitingToFight=false;
  if(c1(),`,
);

// The menu and illustrated portraits work as soon as the module is mounted;
// the heavier WebGL resources load behind them, not behind a splash timer.
section(
  "async function w1(){try{a(),D_=",
  "for(let e of mu){let t=document.createElement(`button`)",
  `
let canPlay=false,waitingToFight=false,graphicsError='',loadProgress=0,loadingGraphics=false,loopStarted=false;
function loadLabel(){
  const pct=Math.round(loadProgress*100);
  return pct>0&&pct<100?'Loading arena · '+pct+'%':'Loading arena';
}
function updateLoadProgress(progress){
  loadProgress=Math.max(0,Math.min(1,progress));
  const bar=document.querySelector('.progress i');
  if(bar)bar.style.width=(100*loadProgress)+'%';
  const status=$('loading-status');
  if(status)status.textContent=loadLabel();
  if(__==='loading'&&!graphicsError){
    const text=document.querySelector('.loader-text');
    if(text)text.textContent=loadLabel();
  }
}
async function loadGraphics(){
  if(loadingGraphics||canPlay)return;
  loadingGraphics=true;
  graphicsError='';
  e_.dataset.ready='loading';
  const err=$('graphics-error');
  if(err)err.textContent='';
  updateLoadProgress(0);
  try{
    if(!D_)D_=new cg($('scene'));
    await D_.load(updateLoadProgress);
    canPlay=true;
    e_.dataset.ready='true';
    window.dispatchEvent(new Event('skybreak:ready'));
    if(waitingToFight)l1();
    if(!loopStarted){loopStarted=true;I_=performance.now();requestAnimationFrame(S1);}
  }catch(error){
    console.error(error);
    graphicsError = D_ ? 'The arena could not load. Check your connection and try again.' : 'Battles require a browser with WebGL 2 enabled.';
    e_.dataset.ready='failed';
    if(err)err.textContent=graphicsError;
    if(waitingToFight||__==='loading'){waitingToFight=false;C1(graphicsError);}
  }finally{
    loadingGraphics=false;
  }
}
function retryGraphics(enterLoading){
  if(D_?.arena){location.reload();return;}
  if(enterLoading){
    waitingToFight=true;
    document.querySelector('.progress').hidden=false;
    $('retry').hidden=true;
    document.querySelector('.loader-text').textContent='Loading arena';
    q_('loading');
  }
  void loadGraphics();
}
async function w1(){
`,
);
replace('src="${D_.portraits[e]}"', 'src="${artFiles[e]}"');
replace("t_.preload(),await document.fonts.ready,q_(`title`);", "t_.preload(),q_(`title`);");
section(
  ",requestAnimationFrame(S1)}catch(e){console.error(e),C1(",
  "w1();",
  `;
  const retrySelect=$('retry-select');
  if(retrySelect)retrySelect.onclick=()=>retryGraphics(false);
  await loadGraphics();
}
`,
);

const baseStyle = readFileSync(join(assets, "index-G9lqk7qY.css"), "utf8");
const style = baseStyle.replace(/@font-face\{[^}]+\}/g, "");
mkdirSync("public/assets", { recursive: true });
writeFileSync(
  "public/skybreak.js",
  `/* Skybreak 74802a4 + local roster patch. See tools/prepare.mjs and three-license.txt. */\n${runtime}`,
);
writeFileSync("public/skybreak.css", style);
cpSync(join(checkout, "three-license.txt"), "public/three-license.txt");
const licenses = [
  "@fontsource/anton",
  "@fontsource/barlow",
  "@fontsource/barlow-condensed",
  "lucide-react",
  "react",
  "react-dom",
];
writeFileSync(
  "public/notices.txt",
  licenses.map((pkg) => pkg + "\n\n" + readFileSync(join("node_modules", pkg, "LICENSE"), "utf8")).join("\n\n"),
);
buildFighters(checkout);

const mark = readFileSync("public/mark.svg");
for (const value of [192, 512]) {
  const icon = new Resvg(mark, { fitTo: { mode: "width", value } }).render();
  writeFileSync("public/images/icon-" + value + ".png", icon.asPng());
}

// Mount the existing game's unchanged dependencies as plain .glb + audio for
// standalone builds. Plain .glb avoids .gz stripping in archive/upload pipelines
// and Content-Encoding mismatches on static hosts.
const audio = readdirSync(join(assets, "audio"))
  .filter((n) => !["sen.wav", "bront.wav"].includes(n))
  .sort()
  .map((n) => "audio/" + n);
const media = ["arena.glb", "effects.glb", ...audio];
if (!process.argv.includes("--overlay")) {
  for (const stale of ["arena.glb.gz", "effects.glb.gz"]) {
    rmSync(join("public/assets", stale), { force: true });
  }
  for (const name of media) cpSync(join(assets, name), join("public/assets", name));
}

// Generate a versioned offline service worker that skips failed or HTML-fallback
// responses for binary/script assets so a single missing file never poisons cache.
const shell = [
  "skybreak.js",
  "skybreak.css",
  "combos.html",
  "skybreak.webmanifest",
  "mark.svg",
  ...["images", "fighters"].flatMap((dir) =>
    readdirSync("public/" + dir)
      .filter((file) => !file.startsWith("."))
      .sort()
      .map((file) => dir + "/" + file),
  ),
];
const fingerprint = createHash("sha256");
for (const file of [
  "index.html",
  "src/App.tsx",
  "src/index.css",
  "package-lock.json",
  ...shell.map((n) => "public/" + n),
]) {
  if (existsSync(file)) fingerprint.update(readFileSync(file));
}
const release = {
  version: "four-" + fingerprint.digest("hex").slice(0, 16),
  shell: ["./", ...shell.map((n) => "./" + n), ...media.map((n) => "./assets/" + n)],
};
const workerBody = `const release = ${JSON.stringify(release)};
const home = self.registration.scope;
const prefix = "skybreak.shell." + home;
const name = prefix + release.version;
const pages = new Set(release.shell.map((file) => new URL(file, home).href));

function isValidForCache(url, response) {
  if (!response || !response.ok) return false;
  const isHtml = url === home || url.endsWith(".html");
  const type = response.headers.get("content-type") || "";
  return isHtml || !type.includes("text/html");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await Promise.allSettled(
        [...pages].map(async (url) => {
          const response = await fetch(url);
          if (isValidForCache(url, response)) await cache.put(url, response);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const obsolete = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name);
      await Promise.all(obsolete.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") url.search = "";
  const key = url.href === home + "index.html" ? home : url.href;
  if (!pages.has(key)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(name);
      if (request.mode === "navigate") {
        // Online navigation should always pick up the latest build.
        try {
          const init = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(4000) } : undefined;
          const response = await fetch(request, init);
          if (response.ok) {
            void cache.put(key, response.clone()).catch(() => {});
            return response;
          }
        } catch {}
      }
      const cached = await cache.match(key);
      if (cached) return cached;
      const response = await fetch(request);
      if (isValidForCache(key, response)) void cache.put(key, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
`;
writeFileSync("public/worker.js", workerBody);
