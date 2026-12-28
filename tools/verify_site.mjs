#!/usr/bin/env node
/*
 * Real-browser QA for the HOSHIFURU screening page.
 * Zero npm dependencies: Node 22+ (global WebSocket/fetch) + local Chrome/Edge.
 * Usage: node tools/verify_site.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = path.join(ROOT, "docs");
const CHROME = process.env.CHROME_PATH || [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error("Chrome or Edge not found; set CHROME_PATH.");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".wav": "audio/wav", ".aep": "application/octet-stream",
};

const server = http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); return;
    }
    const stat = fs.statSync(file);
    const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    const range = req.headers.range && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if (range) {
      const start = Number(range[1]); const end = range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
      if (start <= end && start < stat.size) {
        res.writeHead(206, { "Content-Type": type, "Content-Length": end - start + 1, "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Accept-Ranges": "bytes" });
        fs.createReadStream(file, { start, end }).pipe(res); return;
      }
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
    if (req.method === "HEAD") res.end(); else fs.createReadStream(file).pipe(res);
  } catch (error) { res.writeHead(500, { "Content-Type": "text/plain" }); res.end(String(error)); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const PORT = server.address().port;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const CDP_PORT = 9360 + Math.floor(Math.random() * 25);
const profile = path.join(os.tmpdir(), `hoshifuru-site-cdp-${Date.now()}`);
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars",
  "--force-device-scale-factor=1", "--window-size=1440,1000", "about:blank",
], { stdio: "ignore", windowsHide: true });

let target;
for (let i = 0; i < 80; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    target = list.find((t) => t.type === "page");
    if (target) break;
  } catch {}
  await sleep(150);
}
if (!target) throw new Error("Chrome DevTools endpoint did not come up");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
let nextId = 1;
const pending = new Map();
const listeners = new Set();
ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    if (!p) return;
    if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`)); else p.resolve(msg.result);
  } else listeners.forEach((fn) => fn(msg));
});
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject, method }); ws.send(JSON.stringify({ id, method, params })); });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function viewport(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
}
async function navigate(url) {
  await send("Page.navigate", { url });
  for (let i = 0; i < 100; i++) { await sleep(100); if (await evaluate("document.readyState")) { if ((await evaluate("document.readyState")) === "complete") break; } }
  await sleep(450);
}
async function screenshot(name) {
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 88, fromSurface: true, captureBeyondViewport: false });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(shot.data, "base64"));
}
async function clickAt(x, y) {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}
async function key(key, code, vk) {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

const errors = [];
const requests = [];
listeners.add((msg) => {
  if (msg.method === "Runtime.exceptionThrown") errors.push("exception: " + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push("console: " + msg.params.args.map((a) => a.value || a.description || "").join(" "));
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") errors.push("log: " + msg.params.entry.text);
  if (msg.method === "Network.requestWillBeSent") requests.push(msg.params.request.url);
});
await Promise.all(["Page.enable", "Runtime.enable", "Network.enable", "Log.enable"].map((m) => send(m)));

const checks = [];
async function check(name, fn) {
  try { const detail = await fn(); checks.push({ ok: true, name, detail }); console.log("ok  " + name + (detail ? " · " + detail : "")); }
  catch (error) { checks.push({ ok: false, name, detail: error.message }); console.log("FAIL " + name + " · " + error.message); }
}
function must(condition, message) { if (!condition) throw new Error(message); }

try {
  await viewport(1440, 1000, false);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__siteAnims=[];const __origAnimate=Element.prototype.animate;Element.prototype.animate=function(k,o){window.__siteAnims.push({target:this.id||this.className,duration:o&&o.duration,easing:o&&o.easing});return __origAnimate.apply(this,arguments);};" });
  await navigate(ORIGIN + "/index.html");

  await check("page title, main film, and six storyboard thumbnails exist", async () => {
    const d = await evaluate(`JSON.stringify({title:document.title,thumbs:document.querySelectorAll('.thumb').length,video:!!document.getElementById('filmPlayer'),stills:[...document.querySelectorAll('.thumb img')].map(i=>i.getAttribute('src')),links:[...document.querySelectorAll('.link-row a')].map(a=>a.getAttribute('href'))})`);
    const j = JSON.parse(d); must(j.title.includes("HOSHIFURU") && j.video && j.thumbs === 6, d);
    must(j.stills.every((s) => fs.existsSync(path.join(ROOT, s))), "a still is missing");
    must(j.links.every((s) => fs.existsSync(path.join(ROOT, s))), "a download link is missing");
    return "6 stills + MP4 / WAV / AEP";
  });
  await check("desktop hero fits the viewport without horizontal overflow", async () => {
    const r = JSON.parse(await evaluate(`JSON.stringify({sw:document.documentElement.scrollWidth,iw:innerWidth,poster:document.querySelector('.hero-poster').getBoundingClientRect().toJSON(),hero:document.querySelector('.hero').getBoundingClientRect().toJSON()})`));
    must(r.sw <= r.iw, `${r.sw}>${r.iw}`); must(r.poster.left >= 0 && r.poster.right <= r.iw + 1, "poster clipped horizontally"); must(r.poster.height > 500, "poster too small: " + r.poster.height);
    return `${Math.round(r.poster.width)}×${Math.round(r.poster.height)} poster in ${r.iw}px viewport`;
  });
  await screenshot("site-desktop.jpg");

  await check("hero PLAY seeks to the video and starts real playback", async () => {
    const pos = JSON.parse(await evaluate(`JSON.stringify(document.getElementById('heroPlay').getBoundingClientRect().toJSON())`));
    await clickAt(pos.x + pos.width / 2, pos.y + pos.height / 2);
    await sleep(1600);
    const r = JSON.parse(await evaluate(`JSON.stringify({paused:filmPlayer.paused,t:filmPlayer.currentTime,duration:filmPlayer.duration,ready:filmPlayer.readyState,scrollY:scrollY,filmTop:document.getElementById('film').getBoundingClientRect().top})`));
    await evaluate("filmPlayer.pause()");
    must(r.ready >= 2 && Math.abs(r.duration - 10) < 0.08, "metadata wrong " + JSON.stringify(r));
    must(!r.paused && r.t > 0.05, "playback did not advance " + JSON.stringify(r));
    must(r.scrollY > 200, "page did not move toward the film " + JSON.stringify(r));
    return `playing → paused at ${r.t.toFixed(2)}s · duration ${r.duration.toFixed(2)}s`;
  });

  await evaluate("window.scrollTo({top:document.getElementById('story').offsetTop-4,behavior:'instant'})");
  await sleep(750);
  await screenshot("site-storyboard.jpg");

  await check("thumbnail click opens an accessible lightbox with a 300ms FLIP", async () => {
    const pos = JSON.parse(await evaluate(`JSON.stringify(document.querySelector('.thumb').getBoundingClientRect().toJSON())`));
    await clickAt(pos.x + pos.width / 2, pos.y + pos.height / 2);
    await sleep(80);
    const r = JSON.parse(await evaluate(`JSON.stringify({display:getComputedStyle(lb).display,hidden:lb.getAttribute('aria-hidden'),role:lb.getAttribute('role'),modal:lb.getAttribute('aria-modal'),count:count.textContent,overflow:getComputedStyle(document.body).overflow,focus:document.activeElement.id,anims:window.__siteAnims.slice()})`));
    must(r.display === "flex" && r.hidden === "false" && r.role === "dialog" && r.modal === "true", JSON.stringify(r));
    must(r.count === "1 / 6" && r.overflow === "hidden", JSON.stringify(r));
    must(r.anims.some((a) => a.target === "big" && a.duration === 300 && a.easing === "cubic-bezier(.2,.8,.25,1)"), "missing FLIP open animation");
    return "role=dialog · aria-modal · body scroll locked · FLIP 300ms";
  });
  await sleep(360);
  await screenshot("site-lightbox.jpg");

  await check("keyboard arrows step cyclically with a 180ms fade and update download", async () => {
    await key("ArrowRight", "ArrowRight", 39);
    await sleep(60);
    let r = JSON.parse(await evaluate(`JSON.stringify({count:count.textContent,src:bigImg.getAttribute('src'),dl:dl.getAttribute('href'),file:dl.getAttribute('download'),anims:window.__siteAnims.slice(-2)})`));
    must(r.count === "2 / 6" && r.src.includes("02_the_call.jpg") && r.dl === r.src && r.file === "02_the_call.jpg", JSON.stringify(r));
    must(r.anims.some((a) => a.target === "big" && a.duration === 180), "missing 180ms fade");
    await key("ArrowLeft", "ArrowLeft", 37);
    await sleep(40);
    must((await evaluate("count.textContent")) === "1 / 6", "left arrow did not wrap back");
    await key("ArrowLeft", "ArrowLeft", 37);
    await sleep(40);
    r = JSON.parse(await evaluate(`JSON.stringify({count:count.textContent,src:bigImg.getAttribute('src')})`));
    must(r.count === "6 / 6" && r.src.includes("06_title.jpg"), "left arrow did not wrap to last image " + JSON.stringify(r));
    return "→ 2/6 · ← 1/6 · ← wraps 6/6 · download updated";
  });

  await check("Escape closes with reverse FLIP and returns focus to the current thumbnail", async () => {
    await key("Escape", "Escape", 27);
    await sleep(330);
    const r = JSON.parse(await evaluate(`JSON.stringify({display:getComputedStyle(lb).display,hidden:lb.getAttribute('aria-hidden'),overflow:getComputedStyle(document.body).overflow,focus:document.activeElement.className,index:document.activeElement.getAttribute('data-i'),anims:window.__siteAnims.slice(-4)})`));
    must(r.display === "none" && r.hidden === "true" && r.overflow !== "hidden", JSON.stringify(r));
    must(r.focus === "thumb" && r.index === "5", "focus not returned to the image now shown (6/6): " + JSON.stringify(r));
    must(r.anims.some((a) => a.target === "big" && a.duration === 240 && a.easing === "ease-in"), "missing close animation");
    return "closed · focus on matching thumb[6/6] · reverse FLIP 240ms";
  });

  await check("backdrop click closes the lightbox", async () => {
    await evaluate("document.querySelector('.thumb').click()");
    await sleep(370);
    await evaluate("lb.dispatchEvent(new MouseEvent('click',{bubbles:true}))");
    await sleep(330);
    const display = await evaluate("getComputedStyle(lb).display");
    must(display === "none", "backdrop did not close");
    return "background click dismisses";
  });

  await evaluate("window.scrollTo({top:document.getElementById('fusion').offsetTop-4,behavior:'instant'})");
  await sleep(700);
  await screenshot("site-fusion.jpg");
  await check("fusion section exposes four method cards and source boundary note", async () => {
    const r = JSON.parse(await evaluate(`JSON.stringify({cards:document.querySelectorAll('.fcard').length,note:document.querySelector('.credit-note').textContent,fusion:document.querySelector('.fusion-link').getAttribute('href')})`));
    must(r.cards === 4 && r.fusion === "FUSION.md" && r.note.includes("原创边界"), JSON.stringify(r));
    return "4 fusion cards + FUSION.md link";
  });

  await viewport(390, 844, true);
  await navigate(ORIGIN + "/index.html");
  await check("390px mobile hero is overflow-free with readable HTML title and poster", async () => {
    const r = JSON.parse(await evaluate(`JSON.stringify({sw:document.documentElement.scrollWidth,iw:innerWidth,poster:document.querySelector('.hero-poster').getBoundingClientRect().toJSON(),copy:document.querySelector('.hero-copy h1').innerText,display:getComputedStyle(document.querySelector('.hero-copy')).display,nav:document.querySelector('.site-nav').getBoundingClientRect().toJSON()})`));
    must(r.sw <= r.iw, `${r.sw}>${r.iw}`); must(r.display === "block" && r.copy.includes("去见你"), JSON.stringify(r));
    must(r.poster.width <= r.iw && r.poster.width > 350, "poster width wrong " + r.poster.width);
    must(r.nav.right <= r.iw + 1, "nav overflow " + JSON.stringify(r.nav));
    return `${r.iw}px viewport · poster ${Math.round(r.poster.width)}×${Math.round(r.poster.height)} · no horizontal scroll`;
  });
  await screenshot("site-mobile.jpg");

  await check("mobile storyboard stacks and lightbox fits within the screen", async () => {
    await evaluate("window.scrollTo({top:document.getElementById('story').offsetTop-4,behavior:'instant'})");
    await sleep(650);
    const layout = JSON.parse(await evaluate(`JSON.stringify({cols:getComputedStyle(document.querySelector('.story-grid')).gridTemplateColumns.split(' ').length,sw:document.documentElement.scrollWidth,iw:innerWidth})`));
    must(layout.cols === 1 && layout.sw <= layout.iw, JSON.stringify(layout));
    await evaluate("document.querySelector('.thumb').click()");
    await sleep(380);
    const r = JSON.parse(await evaluate(`JSON.stringify({display:getComputedStyle(lb).display,big:big.getBoundingClientRect().toJSON(),iw:innerWidth,ih:innerHeight,tool:document.getElementById('close').getBoundingClientRect().toJSON(),prev:document.getElementById('prev').getBoundingClientRect().toJSON(),next:document.getElementById('next').getBoundingClientRect().toJSON()})`));
    must(r.display === "flex", "lightbox did not open on mobile");
    must(r.big.left >= -1 && r.big.right <= r.iw + 1 && r.big.width > 330, "big image out of viewport " + JSON.stringify(r.big));
    must(r.tool.right <= r.iw && r.prev.left >= 0 && r.next.right <= r.iw, "controls out of viewport");
    return `1-column storyboard · lightbox ${Math.round(r.big.width)}×${Math.round(r.big.height)} inside ${r.iw}×${r.ih}`;
  });
  await evaluate("document.getElementById('close').click()");
  await sleep(320);

  await check("no external network requests, console errors, or uncaught exceptions", async () => {
    const external = [...new Set(requests.filter((u) => !u.startsWith(ORIGIN) && !u.startsWith("data:") && !u.startsWith("blob:") && u !== "about:blank"))];
    must(external.length === 0, "external requests: " + external.join(", "));
    must(errors.length === 0, errors.join(" | "));
    return `${requests.length} local requests · 0 external · 0 errors`;
  });

  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${failed.length ? "FAIL" : "PASS"} ${checks.length - failed.length}/${checks.length} checks · screenshots → docs/site-*.jpg`);
  if (failed.length) process.exitCode = 1;
} finally {
  try { ws.close(); } catch {}
  try { server.close(); } catch {}
  try { spawnSync("taskkill", ["/PID", String(chrome.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
  await sleep(250);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
