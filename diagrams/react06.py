from style import *

render("react06_request_journey", f'''
page [label="1. A page\\napi.createWallet(\\"Flat 302\\", \\"\\")", fillcolor="{BLUE}"];
req [label="2. request() in api/client.ts\\nadds Authorization: Bearer <token>\\nturns the object into JSON", fillcolor="{PURPLE}"];
pre [label="3. The browser: is this a 'simple' request?\\nno (JSON + Authorization), so first\\nOPTIONS /wallets  (preflight)", fillcolor="{AMBER}"];
cors [label="4. Backend CORSMiddleware\\norigin http://localhost:5173 is allowed\\n-> 200 with access-control-allow-*", fillcolor="{GREY}"];
real [label="5. The real POST /wallets\\nroute -> service -> repository -> SQL\\n-> 201 {{ id: 1, name: \\"Flat 302\\", ... }}", fillcolor="{GREY}"];
ok [label="6a. 2xx: request() returns the JSON\\nas a Wallet object", fillcolor="{GREEN}"];
bad [label="6b. not ok: request() throws\\nApiError(status, error, detail);\\non 401 with a token: onUnauthorized()", fillcolor="{RED}"];
page -> req -> pre -> cors -> real;
real -> ok; real -> bad;
''', direction="TB")

render("react06_socket_life", f'''
c [label="connect()\\nnew WebSocket(ws://.../ws/wallets/1?token=...)", fillcolor="{BLUE}"];
o [label="onopen\\n(after a reconnect: send the page\\n{{ type: \\"reconnected\\" }} so it reloads)", fillcolor="{GREEN}"];
m [label="onmessage\\nJSON.parse -> handler.current(message)\\n-> WalletLayout bumps version", fillcolor="{AMBER}"];
x [label="onclose\\n(Wi-Fi drop, server restart)", fillcolor="{RED}"];
w [label="wait 2 seconds\\nsetTimeout(connect, 2000)", fillcolor="{PURPLE}"];
cl [label="cleanup (page closes / wallet changes)\\nclosedByUs = true: no more retries", fillcolor="{GREY}"];
c -> o -> m;
m -> m [label="every change in the wallet"];
m -> x -> w -> c;
x -> cl [style=dashed, label="if we closed it"];
''', direction="LR")
