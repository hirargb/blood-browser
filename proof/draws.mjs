// node draws.mjs <blood-browser> <loops> <frames> [flags...]: one line of numbers for one run
import { spawn } from "node:child_process"; import { resolve } from "node:path";
const callback = process.argv.at(-1) === "callback" && !!process.argv.pop(), [bin, loops, frames, ...flags] = process.argv.slice(2), port = 9300 + Math.floor(Math.random() * 500), wait = ms => new Promise(r => setTimeout(r, ms));
const b = spawn(bin, ["serve", "--cdp", "--port", port, "--allow-local-files", ...flags], { stdio: "ignore" });
try {
  let v; for (let i = 0; i < 100 && !v; i++) { await wait(100); v = await fetch(`http://127.0.0.1:${port}/json/version`).then(r => r.json()).catch(() => 0) }
  const w = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => w.onopen = r); let n = 0; const P = new Map(); w.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { P.get(d.id)(d); P.delete(d.id) } };
  const say = (method, params = {}, sessionId) => new Promise(r => { P.set(++n, r); w.send(JSON.stringify({ id: n, method, params, sessionId })) });
  const { result: { targetId } } = await say("Target.createTarget", { url: "file://" + resolve(import.meta.dirname, "draws.html") }), { result: { sessionId: s } } = await say("Target.attachToTarget", { targetId, flatten: true });
  for (let i = 0; i < 100; i++) { const r = await say("Runtime.evaluate", { expression: "typeof run", returnByValue: true }, s); if (r.result?.result?.value === "function") break; await wait(50) }
  if (callback) {
    await say("Runtime.evaluate", { expression: `requestAnimationFrame(() => run(${loops},${frames})); 1` }, s); await wait(20000);
    const o = JSON.parse((await say("Runtime.evaluate", { expression: "JSON.stringify(window.done || [])", returnByValue: true }, s)).result.result.value);
    console.log(JSON.stringify({ callback: true, loops: +loops, asked: +frames, drawn: o.length, cut: o.filter(f => f[0]).length, total_ms: o.reduce((a, f) => a + f[3], 0), last: o.at(-1) })); process.exitCode = 0; b.kill(); process.exit();
  }
  const r = await say("Runtime.evaluate", { expression: `run(${loops},${frames})`, returnByValue: true }, s); if (!r.result?.result?.value) throw JSON.stringify(r).slice(0, 400);
  const F = JSON.parse(r.result.result.value), all = 1920 * 1080, cut = F.filter(f => f[0]).length;
  console.log(JSON.stringify({ loops: +loops, flags: flags.join(" "), frames: F.length, cut, worst: +(100 * Math.max(...F.map(f => f[0])) / all).toFixed(1), errors: [...new Set(F.map(f => f[2]))], ms: F.map(f => f[3]).sort((a, b) => a - b)[F.length >> 1], hash: F.map(f => f[1]).join(",") }));
} finally { b.kill() }
