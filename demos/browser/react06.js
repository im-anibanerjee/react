// doc 06 demos: the project's own api/client.ts and endpoints.ts, in a real browser, against the real backend
const { chromium } = require("playwright");
const API = "http://localhost:8000";

async function backend(method, path, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) { headers["Content-Type"] = "application/json"; body = JSON.stringify(json); }
  if (form) { body = new URLSearchParams(form); }
  const r = await fetch(API + path, { method, headers, body });
  return r.status === 204 ? null : r.json();
}

(async () => {
  // two people made straight through the api, so the browser demos have someone to talk to
  for (const u of ["ravi", "priya"]) await backend("POST", "/auth/register", { json: { username: u, display_name: u[0].toUpperCase() + u.slice(1), email: `${u}@example.com`, password: "secret123" } });
  const priyaToken = (await backend("POST", "/auth/token", { form: { username: "priya", password: "secret123" } })).access_token;

  const browser = await chromium.launch();
  const page = await (await browser.newContext()).newPage();
  const requests = [];
  page.on("request", (r) => { if (r.url().startsWith(API)) requests.push(r); });
  await page.goto("http://localhost:5173/login");

  console.log("=== section 1: one fetch wrapper");
  const s1 = await page.evaluate(async () => {
    const { api } = await import("/src/api/endpoints.ts");
    await api.login("ravi", "secret123").then((t) => localStorage.setItem("shared_wallet_token", t.access_token));
    const me = await api.me();
    const wallet = await api.createWallet("Flat 302", "");
    return { me, wallet: { id: wallet.id, name: wallet.name, my_role: wallet.my_role } };
  });
  console.log("api.me() returned:        ", JSON.stringify(s1.me));
  console.log("api.createWallet returned:", JSON.stringify(s1.wallet));
  for (const r of requests) {
    const h = await r.allHeaders();
    console.log(`  ${r.method().padEnd(6)} ${r.url().replace(API, "").padEnd(12)} content-type: ${(h["content-type"] ?? "-").padEnd(34)} authorization: ${h.authorization ? h.authorization.slice(0, 20) + "…" : "-"}`);
    if (r.postData()) console.log(`         body: ${r.postData()}`);
  }

  console.log("=== section 2: keeping the token");
  const s2 = await page.evaluate(() => localStorage.getItem("shared_wallet_token"));
  console.log("localStorage.shared_wallet_token =", s2.slice(0, 40) + "…");
  const payload = JSON.parse(Buffer.from(s2.split(".")[1], "base64url").toString());
  console.log("its payload decoded:", JSON.stringify(payload), "-> expires", new Date(payload.exp * 1000).toISOString());
  await page.reload();
  const afterReload = await page.evaluate(async () => (await (await import("/src/api/endpoints.ts")).api.me()).username);
  console.log("after a full page reload, api.me() still works for:", afterReload);

  console.log("=== section 3: errors and 401");
  const s3 = await page.evaluate(async () => {
    const { api } = await import("/src/api/endpoints.ts");
    const client = await import("/src/api/client.ts");
    const out = [];
    const tryIt = async (label, fn) => {
      try { await fn(); out.push(`${label}: no error`); }
      catch (e) { out.push(`${label.padEnd(30)} ApiError status=${e.status} code=${e.code} message="${e.message}"`); }
    };
    await tryIt("add a wallet with no name", () => api.createWallet("", ""));
    await tryIt("someone else's wallet 999", () => api.wallet(999));
    await tryIt("log in, wrong password", () => api.login("ravi", "wrongpass"));
    let calls = 0;
    client.setUnauthorizedHandler(() => { calls += 1; });
    const good = localStorage.getItem("shared_wallet_token");
    localStorage.setItem("shared_wallet_token", "not-a-real-token");
    await tryIt("any call with a bad token", () => api.myWallets());
    out.push(`the unauthorized handler was called ${calls} time(s)`);
    localStorage.setItem("shared_wallet_token", good);
    const original = client.API_URL;
    return { out, original };
  });
  s3.out.forEach((l) => console.log(l));

  console.log("=== section 4: cors from the browser side");
  const preflights = [];
  page.on("request", (r) => { if (r.method() === "OPTIONS") preflights.push(r); });
  page.on("response", async (r) => {
    if (r.request().method() === "OPTIONS") {
      const h = r.headers();
      console.log(`  preflight OPTIONS ${r.url().replace(API, "")} -> ${r.status()}; allow-origin: ${h["access-control-allow-origin"]}; allow-methods: ${h["access-control-allow-methods"]}; allow-headers: ${h["access-control-allow-headers"]}`);
    }
  });
  const healthResponse = page.waitForResponse((r) => r.url().endsWith("/health"));
  const cors = await page.evaluate(async () => {
    const r = await fetch("http://localhost:8000/health");
    return { status: r.status, readable: r.headers.get("access-control-allow-origin") };
  });
  const seen = (await healthResponse).headers()["access-control-allow-origin"];
  console.log(`from http://localhost:5173: GET /health -> ${cors.status}; the header on the wire: access-control-allow-origin: ${seen}; what page code can read: ${cors.readable}`);
  await page.evaluate(async () => (await import("/src/api/endpoints.ts")).api.updateWallet(1, { description: "two bedrooms" }));
  const other = await (await browser.newContext()).newPage();
  const consoleLines = [];
  other.on("console", (m) => consoleLines.push(m.text()));
  await other.goto("http://127.0.0.1:5173/login");
  const blocked = await other.evaluate(async () => {
    try { const r = await fetch("http://localhost:8000/health"); return `status ${r.status}`; }
    catch (e) { return `${e.name}: ${e.message}`; }
  });
  console.log(`from http://127.0.0.1:5173 (a different origin): ${blocked}`);
  console.log(`  browser console: ${consoleLines.find((l) => l.includes("CORS")) ?? consoleLines.join(" | ")}`);
  const curl = await fetch(API + "/health", { headers: { Origin: "http://127.0.0.1:5173" } });
  console.log(`the same request from node (not a browser): ${curl.status} ${await curl.text()}; allow-origin header: ${curl.headers.get("access-control-allow-origin")}`);

  console.log("=== section 5: websockets in the browser");
  await backend("POST", "/wallets/1/invites", { token: await page.evaluate(() => localStorage.getItem("shared_wallet_token")), json: { username: "priya", role: "member" } });
  const inviteId = (await backend("GET", "/invites", { token: priyaToken }))[0].id;
  await backend("POST", `/invites/${inviteId}/accept`, { token: priyaToken });
  await page.evaluate(() => {
    window.events = [];
    const token = localStorage.getItem("shared_wallet_token");
    const socket = new WebSocket(`ws://localhost:8000/ws/wallets/1?token=${token}`);
    socket.onopen = () => window.events.push("open");
    socket.onmessage = (e) => window.events.push(`message ${e.data}`);
    socket.onclose = (e) => window.events.push(`close code=${e.code}`);
    const bad = new WebSocket("ws://localhost:8000/ws/wallets/1?token=garbage");
    bad.onopen = () => window.events.push("bad: open");
    bad.onerror = () => window.events.push("bad: error");
    bad.onclose = (e) => window.events.push(`bad: close code=${e.code}`);
  });
  await page.waitForTimeout(500);
  const me = await page.evaluate(async () => (await (await import("/src/api/endpoints.ts")).api.me()).id);
  const cats = await backend("GET", "/wallets/1/categories", { token: priyaToken });
  await backend("POST", "/wallets/1/expenses", { token: priyaToken, json: { description: "Milk", amount_paise: 6000, expense_date: new Date().toISOString().slice(0, 10), category_id: cats[1].id, paid_by_id: 2, split_type: "equal", shares: [{ user_id: me, value: 0 }, { user_id: 2, value: 0 }] } });
  await page.waitForTimeout(500);
  (await page.evaluate(() => window.events)).forEach((e) => console.log("  " + e));

  console.log("=== section 6: uploading a file with FormData");
  const uploads = [];
  page.on("request", (r) => { if (r.url().endsWith("/imports") && r.method() === "POST") uploads.push(r); });
  const job = await page.evaluate(async () => {
    const { api } = await import("/src/api/endpoints.ts");
    const file = new File(["date,description,amount\n2026-12-02,Bread,45\n"], "bank.csv", { type: "text/csv" });
    return api.uploadStatement(1, file);
  });
  const h = await uploads[0].allHeaders();
  console.log(`  POST /wallets/1/imports content-type: ${h["content-type"]}`);
  const encoded = await page.evaluate(async () => {
    const form = new FormData();
    form.append("file", new File(["date,description,amount\n2026-12-02,Bread,45\n"], "bank.csv", { type: "text/csv" }));
    return new Response(form).text();
  });
  console.log("  the same FormData, encoded by the browser:\n" + encoded.split("\r\n").map((l) => "    " + l).join("\n"));
  console.log(`  answer: status=${job.status} filename=${job.filename} id=${job.id}`);
  await page.waitForTimeout(500);
  const done = await page.evaluate(async () => (await (await import("/src/api/endpoints.ts")).api.imports(1))[0]);
  console.log(`  a moment later: status=${done.status} added=${done.added} skipped=${done.skipped}`);
  await browser.close();
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
