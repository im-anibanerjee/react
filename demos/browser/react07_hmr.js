// doc 07 section 2: hot module replacement. usage: node react07_hmr.js <frontend folder> <dev server url>
// it edits the heading in LoginPage.tsx while the page is open, prints what vite sends, then puts the file back
const { chromium } = require("playwright"); const fs = require("fs");
const [dir, web] = [process.argv[2], process.argv[3]];
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage();
  page.on("console", (m) => { if (m.text().includes("[vite]")) console.log("browser console:", m.text()); });
  const frames = [];
  page.on("websocket", (ws) => { console.log("websocket opened:", ws.url().replace(/token=.*/, "token=...")); ws.on("framereceived", (f) => frames.push(f.payload)); });
  await page.goto(web + "/login"); await page.waitForSelector("form");
  console.log("heading:", JSON.stringify(await page.locator("h1").textContent()));
  await page.fill("form input >> nth=0", "typed-before-edit");
  const file = dir + "/src/pages/LoginPage.tsx"; const original = fs.readFileSync(file, "utf8");
  frames.length = 0;
  fs.writeFileSync(file, original.replace(/(<h1>)([^<]+)(<\/h1>)/, "$1$2 (edited)$3"));
  await page.waitForFunction(() => /edited/.test(document.querySelector("h1").textContent), null, { timeout: 8000 });
  console.log("heading after the edit, no reload:", JSON.stringify(await page.locator("h1").textContent()));
  console.log("text typed before the edit:", JSON.stringify(await page.inputValue("form input >> nth=0")));
  console.log("what vite sent:"); frames.forEach((f) => console.log("  " + f.slice(0, 260)));
  fs.writeFileSync(file, original); await page.waitForTimeout(800); await browser.close();
})();
