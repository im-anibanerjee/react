// doc 07 section 4: the order of everything that happens when the app starts, in a real browser
const { chromium } = require("playwright");
const API = "http://localhost:8000", WEB = "http://localhost:5173";
const post = (path, json) => fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) }).then((r) => r.json());
(async () => {
  const u = "starter" + Date.now() % 100000;
  await post("/auth/register", { username: u, display_name: "Starter", email: `${u}@example.com`, password: "secret123" });
  const token = (await (await fetch(API + "/auth/token", { method: "POST", body: new URLSearchParams({ username: u, password: "secret123" }) })).json()).access_token;
  const wallet = await (await fetch(API + "/wallets", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: "Flat 302", description: "" }) })).json();
  const browser = await chromium.launch();

  async function trace(title, saved, url) {
    console.log(`\n=== ${title}`);
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    if (saved) await ctx.addInitScript((t) => localStorage.setItem("shared_wallet_token", t), token);
    const t0 = Date.now(); const rows = [];
    page.on("request", (r) => { const x = r.url(); const kind = x.startsWith(API) ? "api" : x.includes("/node_modules/.vite/deps/") ? "lib" : x.includes("/src/") ? "src" : x.includes("@") ? "vite" : r.resourceType() === "document" ? "page" : "other"; rows.push({ ms: Date.now() - t0, kind, line: `${r.method()} ${x.replace(WEB, "").replace(API, "api:")}` }); });
    await page.goto(WEB + url);
    await page.waitForFunction(() => document.querySelector("#root")?.children.length > 0 && !/Loading/.test(document.body.innerText), null, { timeout: 8000 });
    await page.waitForTimeout(800);
    const counts = rows.reduce((a, r) => (a[r.kind] = (a[r.kind] || 0) + 1, a), {});
    console.log("requests by kind:", JSON.stringify(counts));
    const show = rows.filter((r) => r.kind === "page" || r.kind === "vite" || r.kind === "api" || (r.kind === "src" && /main|App\.tsx|AuthContext|RequireAuth|LoginPage|WalletLayout|DashboardPage/.test(r.line)));
    show.forEach((r) => console.log(String(r.ms).padStart(5) + " ms  " + r.line));
    console.log("final address:", page.url().replace(WEB, ""), "| root children:", await page.locator("#root > *").count(), "| h1/h2:", (await page.locator("h1,h2").first().textContent()));
    await ctx.close();
  }
  await trace("A. nobody logged in, open the wallet page directly", false, `/wallets/${wallet.id}`);
  await trace("B. a token is saved, open the wallet page directly", true, `/wallets/${wallet.id}`);
  await browser.close();
})();
