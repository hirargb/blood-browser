// node page206.mjs <blood-browser> <iters> [flags...]: the page of issue #206 over CDP, one line with what was painted
import { spawn } from "node:child_process"; import { createServer } from "node:http"; import { readFileSync } from "node:fs";
const [bin, iters, ...flags] = process.argv.slice(2), wait = ms => new Promise(r => setTimeout(r, ms)), html = readFileSync(new URL("draw206.html", import.meta.url));
const site = createServer((q, a) => a.writeHead(200, { "content-type": "text/html" }).end(html)); await new Promise(r => site.listen(0, "127.0.0.1", r));
const port = 9300 + Math.floor(Math.random() * 500), b = spawn(bin, ["serve", "--cdp", "--port", port, "--allow-private-networks", ...flags], { stdio: ["ignore", "ignore", "inherit"] });
try {
  let v; for (let i = 0; i < 100 && !v; i++) { await wait(100); v = await fetch(`http://127.0.0.1:${port}/json/version`).then(r => r.json()).catch(() => 0) }
  const w = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => w.onopen = r); let n = 0; const P = new Map(); w.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { P.get(d.id)(d); P.delete(d.id) } };
  const say = (method, params = {}, sessionId) => new Promise(r => { P.set(++n, r); w.send(JSON.stringify({ id: n, method, params, sessionId })) });
  const { result: { targetId } } = await say("Target.createTarget", { url: `http://127.0.0.1:${site.address().port}/?iters=${iters}` }), { result: { sessionId: s } } = await say("Target.attachToTarget", { targetId, flatten: true });
  let R; for (let i = 0; i < 3000 && !R; i++) { await wait(200); R = (await say("Runtime.evaluate", { expression: "window.result && JSON.stringify(window.result)", returnByValue: true }, s)).result?.result?.value }
  const F = JSON.parse(R); console.log(JSON.stringify({ iters: +iters, flags: flags.join(" "), painted: F.map(f => f.painted), errors: [...new Set(F.map(f => f.glError))], ms: F.map(f => f.ms) }));
} finally { b.kill(); site.close() }
