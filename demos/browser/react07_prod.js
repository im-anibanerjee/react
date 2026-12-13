// doc 07 section 6: the production build, served by vite preview, opened in a real browser
const { chromium } = require("playwright");
const [WEB, API] = [process.argv[2], process.argv[3]];
(async () => {
  const u = "prod" + Date.now() % 100000;
  const j = (m, p, b, t) => fetch(API + p, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: b ? JSON.stringify(b) : undefined }).then((r) => r.json());
  await j("POST", "/auth/register", { username: u, display_name: "Prod", email: `${u}@example.com`, password: "secret123" });
  const token = (await (await fetch(API + "/auth/token", { method: "POST", body: new URLSearchParams({ username: u, password: "secret123" }) })).json()).access_token;
  const wallet = await j("POST", "/wallets", { name: "Flat 302", description: "" }, token);
  const browser = await chromium.launch(); const ctx = await browser.newContext(); const page = await ctx.newPage();
  await ctx.addInitScript((t) => localStorage.setItem("shared_wallet_token", t), token);
  const rows = []; const t0 = Date.now();
  page.on("request", (r) => rows.push({ ms: Date.now() - t0, line: `${r.method()} ${r.url().replace(WEB, "").replace(API, "api:")}`, api: r.url().startsWith(API) }));
  page.on("requestfailed", (r) => rows.push({ ms: Date.now() - t0, line: `FAILED ${r.method()} ${r.url().replace(API, "api:")} (${r.failure().errorText})`, api: true }));
  const errors = []; page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 230)); });
  await page.goto(`${WEB}/wallets/${wallet.id}`); await page.waitForTimeout(1800);
  console.log("page:", page.url().replace(WEB, ""), "| shows:", JSON.stringify((await page.locator("#root").innerText()).replace(/\s+/g, " ").slice(0, 70)));
  console.log("requests that are not the api:"); rows.filter((r) => !r.api).forEach((r) => console.log("  " + String(r.ms).padStart(4) + " ms  " + r.line));
  console.log("api requests:", rows.filter((r) => r.api).length); rows.filter((r) => r.api).slice(0, 6).forEach((r) => console.log("  " + String(r.ms).padStart(4) + " ms  " + r.line));
  console.log("console errors:", errors.length); errors.slice(0, 2).forEach((e) => console.log("  " + e));
  await browser.close();
})();
