from style import *

# 1. what each tool does to the same source files, in development and for production
render("react07_toolchain", f'''
src [label="Your files\\nsrc/*.tsx  src/*.ts  index.html\\npackage.json  tsconfig.json  vite.config.ts", fillcolor="{BLUE}"];
npm [label="npm install / npm ci\\nreads package.json + package-lock.json\\nfills node_modules/ (react, vite, typescript ...)", fillcolor="{PURPLE}"];
dev [label="npm run dev  (vite)\\nserves each file when the browser asks,\\nturning TSX into plain JS on the way\\nand pushing changes over a websocket (HMR)", fillcolor="{AMBER}"];
tsc [label="npm run typecheck  (tsc --noEmit)\\nreads the same files and only reports\\ntype errors; writes nothing", fillcolor="{RED}"];
build [label="npm run build\\n1. tsc --noEmit  (stop here on any error)\\n2. vite build  (join everything into 3 files)", fillcolor="{GREEN}"];
dist [label="dist/\\nindex.html + assets/index-HASH.js + .css\\nany plain web server can serve this", fillcolor="{GREEN}"];
br1 [label="Browser at localhost:5173\\n(31 of your files + 6 library files,\\neach its own request)", fillcolor="{GREY}"];
br2 [label="Browser at the real address\\n(1 js + 1 css request)", fillcolor="{GREY}"];
npm -> src [label="installs the tools\\nyour files import"];
src -> dev -> br1;
src -> tsc;
src -> build -> dist -> br2;
tsc -> build [style=dotted, label="build runs it first"];
''', direction="TB")

# 2. what runs, in order, from the address bar to the first screen
render("react07_startup", f'''
a [label="1. You type\\nhttp://localhost:5173/wallets/6", fillcolor="{BLUE}"];
b [label="2. vite answers with index.html\\n(same file for every address that is not a file)", fillcolor="{AMBER}"];
c [label="3. The browser reads the script tag\\n<script type=module src=/src/main.tsx>\\nand asks vite for main.tsx", fillcolor="{AMBER}"];
d [label="4. main.tsx runs\\nimports App, AuthProvider, styles.css\\n(each import is one more request in dev)", fillcolor="{PURPLE}"];
e [label="5. createRoot(#root).render(...)\\nStrictMode > BrowserRouter > AuthProvider > App", fillcolor="{PURPLE}"];
f [label="6. AuthProvider renders first\\ntoken saved? checking = true\\nits effect calls GET /auth/me", fillcolor="{PURPLE}"];
g [label="7. App's Routes pick a screen\\nfor /wallets/6: RequireAuth", fillcolor="{BLUE}"];
h1 [label="8a. checking: draws Loading...\\nthen /auth/me answers:\\nuser set, RequireAuth draws the Outlet\\n(WalletLayout, then DashboardPage)", fillcolor="{GREEN}"];
h2 [label="8b. no token: user is null\\nRequireAuth redirects to /login\\n(no request to the backend at all)", fillcolor="{RED}"];
a -> b -> c -> d -> e -> f -> g;
g -> h1 [label="a token\\nis saved"]; g -> h2 [label="no token"];
''', direction="TB")

# 3. where an environment variable's value comes from, and where it ends up
render("react07_env", f'''
sh [label="1. The shell\\nVITE_API_URL=... npm run build", fillcolor="{AMBER}"];
envf [label="2. The .env file\\nVITE_API_URL=http://localhost:8001", fillcolor="{BLUE}"];
dflt [label="3. The default in the code\\nimport.meta.env.VITE_API_URL ?? \\"http://localhost:8000\\"", fillcolor="{GREY}"];
pick [label="vite takes the first one it finds:\\n1, then 2, then 3", fillcolor="{PURPLE}"];
bundle [label="Written into the browser's code\\n(everyone who opens the site can read it)", fillcolor="{GREEN}"];
secret [label="Names that do not start with VITE_\\n(DB_PASSWORD ...)\\nstay out of the browser's code", fillcolor="{RED}"];
{{ rank=same; sh -> envf -> dflt [style=invis]; }}
sh -> pick; envf -> pick; dflt -> pick;
pick -> bundle [label="only VITE_ names"];
envf -> secret [style=dashed, label="other names"];
''', direction="LR")
