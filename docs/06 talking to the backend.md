# 06 — Talking to the backend (React)

This is doc 6 of the React series. Docs [01](01%20react%20and%20typescript%20basics.md)–[05](05%20context%20and%20custom%20hooks.md) were about React itself. This doc is about the line between the frontend and the FastAPI backend: how every request is sent, where the log-in token is kept, what happens with errors and an expired token, why the browser sometimes refuses to send a request at all (CORS), how live updates arrive over WebSockets, and how a file is uploaded.

All of it lives in two small files, [`api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts) and [`api/endpoints.ts`](../../fast_api/project/shared_wallet/frontend/src/api/endpoints.ts), plus the socket hook [`hooks/useSocket.ts`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts). Code comments in the project that say "react doc 06 section N" point here. The backend side of the same conversations is in the FastAPI series: JWT in FastAPI doc 07, CORS in FastAPI doc 11, WebSockets in FastAPI doc 09.

The outputs here are more real than in the earlier React docs: each demo ran in **Chromium** (a real browser, through Playwright), loaded the project's **own** `client.ts` and `endpoints.ts` from the Vite dev server, and talked to the **real** Shared Wallet backend and PostgreSQL. The network details (headers, bodies, preflights) were recorded from the browser and the backend's own log. The two scripts are in `react/demos/browser/` (`react06.js` and `reconnect.js`); they need the backend and the Vite dev server running, as in the project's README.

**Common questions about this doc, and where each one is answered:**

- Why does every request go through one `request()` function? → [section 1](#1-one-fetch-wrapper)
- What exactly does the browser send for log-in, `/auth/me` and creating a wallet? → [section 1](#1-one-fetch-wrapper)
- Why is the log-in request a form and not JSON? → [section 1](#1-one-fetch-wrapper)
- Where is the token kept, why does a refresh not log you out, and what's inside the token? → [section 2](#2-keeping-the-token)
- Is `localStorage` safe for a token? → [section 2](#2-keeping-the-token)
- What does the frontend do with a 422, 404 or 401 from the backend? → [section 3](#3-errors-and-401)
- Why does a wrong password not log you out? (a real bug found while writing this doc) → [section 3](#3-errors-and-401)
- What is CORS, what is a preflight, and why can `curl` do what the browser refuses? → [section 4](#4-cors-from-the-browser-side)
- How does the browser open a WebSocket, why is the token in the URL, and what happens after a Wi-Fi drop? → [section 5](#5-websockets-in-the-browser)
- How is a file uploaded, and what is `multipart/form-data`? → [section 6](#6-uploading-a-file-with-formdata)

---

## 1. One fetch wrapper

### Simple version

The frontend talks to the backend about 50 different ways (one per endpoint). Each conversation needs the same chores: put the backend's address in front, attach the log-in token, turn the data into JSON, check whether the answer was an error, and read the JSON that comes back.

Instead of repeating those chores 50 times, Shared Wallet does them in **one** function, `request()`, in `api/client.ts`. Then `api/endpoints.ts` has one tiny function per endpoint, like `api.createWallet(name, description)`, each a single call to `request()`. Pages only ever call `api.something(...)`; they never build a URL or touch `fetch` themselves.

### Real-life example

An office's dispatch desk. Staff don't each find envelopes, look up addresses and buy stamps. They hand a letter to dispatch, which does the same steps for every letter, and brings back the reply, or a note saying it bounced. `request()` is the dispatch desk; `api.createWallet` is a pre-printed form for one kind of letter.

### Real-world use case

When doc 03's race demo showed that a slow answer can overwrite a newer one ([doc 03 section 4](03%20effects%20and%20loading%20data.md#4-async-await-and-fetch)), or this doc found that a wrong password could log you out ([section 3](#3-errors-and-401)), the fix went into **one** place and every screen got it at once.

### Technical deep dive

![One request's journey: 1. a page calls api.createWallet("Flat 302", ""); 2. request() in api/client.ts adds Authorization: Bearer <token> and turns the object into JSON; 3. the browser asks whether this is a simple request; it isn't (JSON and an Authorization header), so it first sends OPTIONS /wallets, a preflight; 4. the backend's CORSMiddleware sees that origin http://localhost:5173 is allowed and answers 200 with access-control-allow headers; 5. the real POST /wallets goes route, service, repository, SQL, and answers 201 with the new wallet; 6a. for a 2xx answer, request() returns the JSON as a Wallet object; 6b. otherwise request() throws ApiError(status, error, detail), and on a 401 with a token it calls onUnauthorized()](../diagrams/react06_request_journey.png)

**How to read this diagram:**

- **Read top to bottom: one call from a page, all the way to the database and back.**
- **Blue and purple are the frontend's code**: the page, then `request()`.
- **Amber is the browser acting on its own**: you never wrote the `OPTIONS` request; the browser sends it to ask permission first ([section 4](#4-cors-from-the-browser-side)).
- **The grey boxes are the backend** (FastAPI series docs 06 and 11).
- **The two boxes at the bottom are the only two ways a call can end**: a value, or an `ApiError` the page can show ([section 3](#3-errors-and-401)).

**1. The wrapper.** From [`src/api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts):

```ts
// sends one request with the token, turns the json answer into T, or throws ApiError
// withToken is false only for logging in, so a wrong password can't look like an expired session
export async function request<T>(method: string, path: string, body?: Body, withToken = true): Promise<T> {
  const headers: Record<string, string> = {};
  const token = withToken ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload: BodyInit | undefined;
  if (body instanceof FormData || body instanceof URLSearchParams) {
    // the browser sets the right content-type (multipart or form) itself
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(API_URL + path, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, "network", "Can't reach the server. Is the backend running?");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized();
    throw new ApiError(response.status, data?.error ?? "error", data?.detail ?? response.statusText);
  }
  return data as T;
}
```

What each part does:

- `request<T>(...)` — generic ([doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)): each caller says what type the answer will be, e.g. `request<Wallet>`.
- `withToken = true` — a parameter with a default; only the log-in call passes `false` ([section 3](#3-errors-and-401) explains why).
- `headers.Authorization = \`Bearer ${token}\`` — the OAuth2 "bearer" format that FastAPI's `OAuth2PasswordBearer` reads (FastAPI doc 07).
- `body instanceof FormData || body instanceof URLSearchParams` — a file upload or a form; the browser must set the `Content-Type` itself (for a file it includes a "boundary", [section 6](#6-uploading-a-file-with-formdata)).
- `JSON.stringify(body)` — any other object becomes JSON text, with `Content-Type: application/json`.
- `try { await fetch(...) } catch` — `fetch` only throws when the server can't be reached at all (backend not running, no network); that becomes a friendly `ApiError` with status 0.
- `response.status === 204` — "No Content": nothing to read (deletes, accept/decline).
- `response.json().catch(() => null)` — reads the body as JSON; if it isn't JSON, `null`.
- `if (!response.ok)` — any status outside 200–299 becomes an `ApiError` carrying the backend's `{"error": code, "detail": message}`.

**2. One function per endpoint.** From [`src/api/endpoints.ts`](../../fast_api/project/shared_wallet/frontend/src/api/endpoints.ts):

```ts
// the oauth2 password flow wants form fields, not json (fastapi doc 07)
login: (username: string, password: string) =>
  request<{ access_token: string }>("POST", "/auth/token", new URLSearchParams({ username, password }), false),
me: () => request<User>("GET", "/auth/me"),
createWallet: (name: string, description: string) => request<Wallet>("POST", "/wallets", { name, description }),
```

What each part does:

- `new URLSearchParams({ username, password })` — encodes `username=ravi&password=secret123`, the form format the OAuth2 password flow requires (FastAPI's `OAuth2PasswordRequestForm`).
- `request<User>("GET", "/auth/me")` — no body; the token goes in the header.
- `{ name, description }` — short for `{ name: name, description: description }`; `request()` turns it into JSON.

**3. What actually went over the wire.** The demo called the project's own `api.login`, `api.me` and `api.createWallet` in Chromium and recorded each request.

Real output:

```
api.me() returned:         {"id":1,"username":"ravi","display_name":"Ravi","email":"ravi@example.com"}
api.createWallet returned: {"id":1,"name":"Flat 302","my_role":"owner"}
  POST   /auth/token  content-type: application/x-www-form-urlencoded;charset=UTF-8 authorization: -
         body: username=ravi&password=secret123
  GET    /auth/me     content-type: -                                  authorization: Bearer eyJhbGciOiJIU…
  POST   /wallets     content-type: application/json                   authorization: Bearer eyJhbGciOiJIU…
         body: {"name":"Flat 302","description":""}
```

What it shows:

- Log-in went as a form, with no token. `/auth/me` had no body and a bearer token. Creating a wallet went as JSON with the token.
- The answers came back as typed objects: the page never parsed JSON or checked a status itself.

### Connecting back

`request()` is the dispatch desk, and `endpoints.ts` is the pile of pre-printed forms. Technically, one generic async wrapper around `fetch` adds the base URL and bearer token, encodes JSON (or passes `FormData`/`URLSearchParams` through), turns network failures and non-2xx statuses into a typed `ApiError`, and returns the parsed JSON; endpoint functions are one-line calls to it, so cross-cutting fixes happen in one place.

---

## 2. Keeping the token

### Simple version

When you log in, the backend gives the frontend a **token** (a JWT): a signed piece of text that proves who you are for the next 60 minutes. The frontend has to keep it somewhere, and send it with every request.

Shared Wallet keeps it in **`localStorage`**: a small storage area that each website gets in the browser, which survives closing the tab and refreshing the page. That's why a refresh doesn't log you out. Logging out simply deletes it.

### Real-life example

A gym's day pass. You get it at the front desk (log in), keep it in your pocket (localStorage), and show it at every door (each request). It has the expiry time printed on it. If you leave and come back the same day, it's still in your pocket.

### Real-world use case

In the 19-step browser test of Shared Wallet, Arjun's token was swapped for an expired one, the app sent him to log in, and after logging in he got a fresh token and went straight back to the page he wanted. The token's 60-minute life is set by the backend's `access_token_expire_minutes`.

### Technical deep dive

**1. The three functions.** From [`src/api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts):

```ts
const TOKEN_KEY = "shared_wallet_token";

// the jwt lives in localStorage so a page refresh doesn't log you out (react doc 06 section 2)
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
```

What each part does:

- `localStorage.getItem(key)` — the saved text for that key, or `null`. Everything in localStorage is text.
- `setItem` / `removeItem` — save and delete.
- `TOKEN_KEY` — one name, written once, so there's no typo between saving and reading.

**2. The token, and a refresh.** After logging in, the demo read the saved token, decoded its middle part, and then reloaded the whole page.

Real output:

```
localStorage.shared_wallet_token = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ…
its payload decoded: {"sub":"1","exp":1797190258} -> expires 2026-12-13T19:30:58.000Z
after a full page reload, api.me() still works for: ravi
```

What it shows:

- A JWT is three parts separated by dots: header, **payload**, signature. The payload is only base64-encoded, not secret: anyone can read `"sub":"1"` (user id 1) and `"exp"` (when it expires, in seconds since 1970). What they can't do is change it, because the signature would stop matching the backend's secret key (FastAPI doc 07).
- `exp` is 60 minutes after the log-in time.
- After a full reload, the token was still there and `/auth/me` still worked. At start-up, [`AuthProvider`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx) does exactly this call to find out who you are ([doc 05 section 3](05%20context%20and%20custom%20hooks.md#3-a-provider-component)).

**3. Is localStorage safe?** It's the common, simple choice, with one known weakness: any JavaScript running on the page can read it. If an attacker ever got script onto the page (an **XSS** bug, for example by showing user text as raw HTML), they could copy the token. React protects against the usual way that happens: everything in `{ }` is inserted as text, never as HTML. The stronger alternative is an **httpOnly cookie**, which page scripts can't read at all, but then the backend has to set cookies and defend against **CSRF** (other sites making your browser send requests with your cookie). Shared Wallet chose localStorage plus short 60-minute tokens; in an interview, naming this trade-off is the point.

### Connecting back

The token is the day pass in your pocket. Technically, the JWT returned by `/auth/token` is stored in `localStorage` (per-origin, persists across reloads, readable by page scripts), sent as `Authorization: Bearer <token>` by `request()`, and removed on log-out or when the backend rejects it; its payload is readable but tamper-proof thanks to the signature.

---

## 3. Errors and 401

### Simple version

The backend answers problems with a status code and a small JSON message: `{"error": "not_found", "detail": "Wallet not found"}`. `request()` turns any such answer into an **`ApiError`**, a JavaScript error that carries the status, the code and the message. Pages catch it and show the message in a red box.

One status is special: **401** means "I don't accept your token" (expired or invalid). Then the frontend must forget the token and send the person to log in. `request()` doesn't decide *how*; it just calls a function the auth provider registered, `onUnauthorized()`.

### Real-life example

A courier returning a parcel with a stamped reason: "address not found", "refused", "no such building". The dispatch desk turns every returned parcel into a note for whoever sent it. But "your company badge has expired" goes to security, who takes the badge and walks you to reception.

### Real-world use case

Every red error message in Shared Wallet is the backend's own `detail`, word for word: "Settle up first: Arjun's balance is ₹776.98", "This expense was changed by someone else, reload it", "Viewers can't add expenses". The frontend never invents its own wording for the backend's rules.

### Technical deep dive

**1. The error class.** From [`src/api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts):

```ts
// an error the backend sent back: {"error": code, "detail": message} (react doc 06 section 3)
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// set by the auth provider: what to do when the token is rejected
let onUnauthorized: () => void = () => {};

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}
```

What each part does:

- `class ApiError extends Error` — a kind of `Error`, so `throw` and `catch` work as usual, with two extra fields.
- `super(message)` — the backend's `detail` becomes the error's `message`, which pages show with `(err as Error).message`.
- `status` — lets a page react to one kind specially, e.g. the expense form shows a "Reload the latest version" button when `err.status === 409`.
- `onUnauthorized` — starts as a function that does nothing; `AuthProvider` replaces it at start-up with one that clears the token and the user ([doc 04 section 6](04%20routing.md#6-protected-routes)).

**2. Four real errors.** The demo called the project's `api` functions in Chromium with things that the backend refuses, after registering its own 401 counter.

Real output:

```
add a wallet with no name      ApiError status=422 code=validation_error message="name: String should have at least 1 character"
someone else's wallet 999      ApiError status=404 code=not_found message="Wallet not found"
log in, wrong password         ApiError status=401 code=not_authenticated message="Incorrect username or password"
any call with a bad token      ApiError status=401 code=not_authenticated message="Could not validate credentials"
the unauthorized handler was called 1 time(s)
```

What it shows:

- `422` — the backend's validation handler (FastAPI doc 08) sends the first bad field as `detail`.
- `404` — not your wallet: the backend hides it ([project doc 1](../../fast_api/project/01%20app%20overview.md), section 2).
- Both 401s became `ApiError`s, but the handler ran only once: for the bad token, not for the wrong password.

**3. The bug this demo found.** The first time this demo ran, the handler ran for the wrong password too, and the next request in the demo failed with "Could not validate credentials". The reason: the old `request()` attached the saved token to *every* request, including the log-in request. A wrong password answers 401, and with a token attached that looked like "your session expired", so the app forgot the (perfectly good) saved token. In real use: if you were logged in, opened the log-in page and mistyped a password, you'd be logged out.

The fix is the `withToken` parameter shown in [section 1](#1-one-fetch-wrapper): `api.login` passes `false`, so the log-in request carries no token, and its 401 can only mean "wrong password". After the fix, the same demo gives the output above.

**4. How a page shows an error.** From [`src/pages/BalancesPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/BalancesPage.tsx):

```tsx
try {
  await api.recordPayment(wallet.id, { ... });
  setForm({ ...form, amount: "", note: "" });
} catch (err) {
  setError((err as Error).message);
}
...
<ErrorBox message={balances.error ?? payments.error ?? error} />
```

What each part does:

- `try { await ... } catch (err)` — `await` turns a rejected Promise into a thrown error, so normal `try`/`catch` works.
- `(err as Error).message` — TypeScript doesn't know what was thrown; `as Error` says "treat it as an Error" to read `.message`.
- `ErrorBox` — the red box ([doc 01 section 6](01%20react%20and%20typescript%20basics.md#6-conditional-rendering)); `??` shows the first error that isn't null.

### Connecting back

Returned parcels come back with stamped reasons; an expired badge goes to security. Technically, `request()` converts non-2xx responses into an `ApiError(status, code, detail)` that pages catch and display, and calls a registered `onUnauthorized` only for a 401 on a request that carried a token; the log-in request is sent without a token so that "wrong password" can never be mistaken for "session expired".

---

## 4. CORS from the browser side

### Simple version

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:8000`. To a browser those are different **origins** (an origin is scheme + host + port; change any one and it's a different origin).

Browsers protect you with a rule: page code from one origin may *send* requests to another, but may only *read the answer* if the other origin says "I allow this origin". That permission is the response header `Access-Control-Allow-Origin`. This system is **CORS** (Cross-Origin Resource Sharing). For requests that could change data or carry special headers (JSON, `Authorization`), the browser asks first with an `OPTIONS` request, called a **preflight**.

CORS is enforced by **browsers** only. A program like `curl` or a Python script isn't a browser, so it doesn't care.

### Real-life example

A school gate. Visitors from outside (another origin) can walk up, but the guard checks a list from the principal (the backend's allowed origins). For a quick question, the guard just checks the list when the answer comes back. For anything bigger, like collecting a child, the guard phones the office first ("can this person come in for this?"): the preflight. A delivery van (curl) doesn't use the visitor gate at all.

### Real-world use case

Shared Wallet's backend allows exactly `http://localhost:5173` (`cors_origins` in `app/config.py`, used by `CORSMiddleware` in `app/main.py`; FastAPI doc 11). The demo below shows the same `/health` request allowed from `localhost:5173` and blocked from `127.0.0.1:5173`, which is the same computer but a different origin.

### Technical deep dive

**1. Allowed, blocked, and not a browser.** The same request from three places.

Real output:

```
from http://localhost:5173: GET /health -> 200; the header on the wire: access-control-allow-origin: http://localhost:5173; what page code can read: null
from http://127.0.0.1:5173 (a different origin): TypeError: Failed to fetch
  browser console: Access to fetch at 'http://localhost:8000/health' from origin 'http://127.0.0.1:5173' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
the same request from node (not a browser): 200 {"status":"ok"}; allow-origin header: null
```

What it shows:

- From the allowed origin, the backend sent `access-control-allow-origin: http://localhost:5173`, so the browser let the page read the answer. (The page's code can't read that header itself, hence `null`: CORS headers are for the browser, not for your code.)
- From `127.0.0.1:5173`, the backend didn't send the permission header, so the browser hid the answer and `fetch` threw `TypeError: Failed to fetch`. The real reason is only in the browser's console. This is the error you'll see if the backend's `cors_origins` doesn't list the frontend's address.
- Node (not a browser) got `200` and the body, with no permission header at all. CORS protects users' browsers; it's **not** a way to stop other programs from calling your API. Only authentication (the token) does that.

**2. The preflight.** Playwright doesn't list the browser's own `OPTIONS` requests, but the backend's access log does. During the demos above, the backend logged:

```
INFO:     127.0.0.1:43486 - "OPTIONS /auth/me HTTP/1.1" 200 OK
INFO:     127.0.0.1:43486 - "OPTIONS /wallets HTTP/1.1" 200 OK
INFO:     127.0.0.1:43498 - "OPTIONS /wallets/999 HTTP/1.1" 200 OK
INFO:     127.0.0.1:43486 - "OPTIONS /wallets/1 HTTP/1.1" 200 OK
INFO:     127.0.0.1:43498 - "PATCH /wallets/1 HTTP/1.1" 200 OK
INFO:     127.0.0.1:43498 - "OPTIONS /wallets/1/imports HTTP/1.1" 200 OK
```

What it shows:

- Every request with an `Authorization` header or JSON body was preceded by an `OPTIONS` for the same path: that's the browser asking first. For `PATCH /wallets/1`, the preflight came right before the real request.
- There's no `OPTIONS /auth/token`. The log-in request is a form post with no `Authorization` header, which counts as a **simple request**, so the browser sends it straight away and checks permission only on the answer.

A preflight can be sent by hand with `curl`, to see the backend's full answer:

```
$ curl -i -X OPTIONS http://localhost:8000/wallets/1 -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: PATCH" -H "Access-Control-Request-Headers: authorization,content-type"
HTTP/1.1 200 OK
vary: Origin, Access-Control-Request-Method, Access-Control-Request-Headers, Access-Control-Request-Private-Network
access-control-allow-methods: DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY
access-control-max-age: 600
access-control-allow-credentials: true
access-control-allow-origin: http://localhost:5173
access-control-allow-headers: authorization,content-type
```

What each part means:

- The request's three headers are the question: "from this origin, may I send a `PATCH` with these headers?"
- `access-control-allow-origin` and `access-control-allow-headers` — yes, this origin, and these headers.
- `access-control-max-age: 600` — the browser may remember this answer for 600 seconds and skip repeated preflights.
- From `127.0.0.1:5173`, the same question got `HTTP/1.1 400 Bad Request` with no `access-control-allow-origin`: permission refused.

**3. Where the frontend's address comes from.** The frontend reads the backend's address from `VITE_API_URL` (default `http://localhost:8000`, doc 07 section 5). If you change where the frontend runs, the backend's `CORS_ORIGINS` must list the new address, or every request fails as in the blocked line above.

### Connecting back

The school gate checks a list for quick questions and phones ahead for big ones; delivery vans don't use the gate. Technically, the browser attaches an `Origin` header, sends an `OPTIONS` preflight for non-simple requests (JSON bodies, `Authorization`), and exposes a response to page code only if `Access-Control-Allow-Origin` matches; CORS is enforced by browsers alone and is not access control, which is the token's job.

---

## 5. WebSockets in the browser

### Simple version

Normal requests are one question, one answer. For live updates, the server needs to speak *first*: "Ravi just added an expense". A **WebSocket** is a connection that stays open, so either side can send a message whenever it wants.

The browser opens one with `new WebSocket("ws://...")` and gets told about four moments: `onopen` (connected), `onmessage` (a message arrived), `onerror`, and `onclose` (the connection ended). Browsers don't let a WebSocket carry an `Authorization` header, so Shared Wallet puts the token in the address: `?token=...`.

Connections drop (Wi-Fi, a server restart). Shared Wallet's [`useSocket`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts) waits 2 seconds and reconnects by itself, then tells the page to reload, because messages sent while it was away were missed.

### Real-life example

A phone call instead of letters. Once connected, either side can talk at any moment. If the call drops, you redial, and the first thing you say is "sorry, I got cut off, what did I miss?" (the reload).

### Real-world use case

In Shared Wallet's browser test, Priya's open dashboard showed Ravi's new expense and the "Groceries is at 90%" banner without her doing anything. Those arrived as `{"type": "expense_added", ...}` and `{"type": "budget_alert", ...}` on her wallet socket.

### Technical deep dive

**1. A socket in the browser, a good token and a bad one.** The demo opened two sockets from the page, one with Ravi's token and one with `token=garbage`, then had Priya add an expense through the API.

Real output:

```
  open
  bad: error
  bad: close code=1006
  message {"type":"expense_added","expense_id":1}
```

What it shows:

- The good socket opened, then received the backend's message the moment Priya's expense was committed (FastAPI doc 09 section 10: commit first, then broadcast).
- The bad socket never opened. The backend closed the handshake with code 1008 (policy violation), but a browser only reports `1006` ("closed abnormally") with no reason, on purpose, so pages can't probe servers. All the frontend knows is "it didn't work".

**2. What `useSocket` does, piece by piece.** From [`src/hooks/useSocket.ts`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts):

```ts
const connect = () => {
  // browsers can't add an Authorization header to a websocket, so the token goes in the url (doc 1 section 11)
  socket = new WebSocket(`${WS_URL}${path}?token=${getToken() ?? ""}`);
  socket.onopen = () => {
    // after a reconnect, things may have changed while we were away, so pages reload
    if (!firstConnect) handler.current({ type: "reconnected" });
    firstConnect = false;
  };
  socket.onmessage = (event) => handler.current(JSON.parse(event.data) as LiveMessage);
  socket.onclose = () => {
    if (!closedByUs) retry = window.setTimeout(connect, 2000);
  };
};
connect();
```

What each part does:

- `WS_URL` — the API address with `http` replaced by `ws` (`ws://localhost:8000`); a real deployment over HTTPS would use `wss://`.
- `?token=${getToken() ?? ""}` — the token in the query string, read by the backend's `/ws/wallets/{id}` route.
- `JSON.parse(event.data) as LiveMessage` — messages arrive as text; `LiveMessage` in [`types.ts`](../../fast_api/project/shared_wallet/frontend/src/api/types.ts) lists every kind ([doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)).
- `handler.current(...)` — the newest handler, through a ref ([doc 05 section 5](05%20context%20and%20custom%20hooks.md#5-useref-and-usecallback)).
- `onclose` → `setTimeout(connect, 2000)` — try again in 2 seconds, unless the page closed the socket itself (`closedByUs`, set in the cleanup, [doc 03 section 3](03%20effects%20and%20loading%20data.md#3-cleanup)).
- `{ type: "reconnected" }` — not from the server: the hook makes it up so the wallet frame bumps its versions and every tab reloads ([doc 05 section 4](05%20context%20and%20custom%20hooks.md#4-custom-hooks)).

![The life of a socket in useSocket: connect() creates new WebSocket(ws://.../ws/wallets/1?token=...); onopen fires (after a reconnect, the page is sent { type: "reconnected" } so it reloads); onmessage parses the JSON and calls handler.current(message), and WalletLayout bumps its version; this repeats for every change in the wallet; onclose fires on a Wi-Fi drop or server restart; then wait 2 seconds with setTimeout(connect, 2000) and go back to connect(); a dashed line from onclose leads to the cleanup when the page closes or the wallet changes: closedByUs = true, so there are no more retries](../diagrams/react06_socket_life.png)

**How to read this diagram:**

- **Follow the arrows left to right, then back along the bottom: it's a loop.** A healthy socket sits in the amber box, receiving one message per change.
- **The red box is any drop.** From there the purple box waits 2 seconds and the loop starts again at the blue box.
- **The green box is where "what did I miss?" happens**: on every connection after the first, the page is told to reload.
- **The dashed exit is the only way out of the loop**: the page itself closed the socket (you left the wallet), so no retry.

**3. A real drop and reconnect.** The demo opened a wallet's dashboard in the real app, stopped the backend, waited, and started it again, recording what the browser did.

Real output:

```
  1.6s dashboard open; now the backend is stopped
  3.7s browser opens a websocket to /ws/wallets/1
  3.7s websocket /ws/wallets/1 closed
  3.7s browser opens a websocket to /ws/me
  3.7s websocket /ws/me closed
  4.6s backend started again
  5.7s browser opens a websocket to /ws/wallets/1
  5.8s browser asks GET /wallets/1/dashboard
  5.8s browser opens a websocket to /ws/me
```

What it shows:

- At 1.6 s the backend stopped and both sockets (the wallet's and the bell's) dropped.
- About 2 seconds later (3.7 s) each tried again and failed straight away: still no server.
- The backend came back at 4.6 s; the next tries at 5.7 s connected. Immediately (5.8 s), the page asked for the dashboard again: the "reconnected" message bumped the version and `useLoad` reloaded. Nobody touched the page.

### Connecting back

A WebSocket is a phone call that either side can speak on, and the hook redials after a drop and asks "what did I miss?". Technically, `new WebSocket(url)` opens a persistent connection with `onopen`, `onmessage`, `onerror` and `onclose` events; the token travels in the query string because browsers can't set headers on the handshake; refused handshakes surface only as code 1006; and `useSocket` retries every 2 seconds and emits a synthetic `reconnected` message so the UI resynchronises.

---

## 6. Uploading a file with FormData

### Simple version

JSON can't carry a file. To upload one, the browser uses a different format, **`multipart/form-data`**: the request body is split into parts, each with a small header saying what it is (a field name, a file name, a type), separated by a unique **boundary** line.

In JavaScript, you build such a body with **`FormData`**: `form.append("file", file)`. Pass it as the `fetch` body, and the browser does the encoding and sets the `Content-Type` (with the boundary) itself. FastAPI receives it as an `UploadFile` (FastAPI doc 08).

A file box (`<input type="file">`) gives you the chosen file as a `File` object; you can't set it from code, only read it ([doc 02 section 3](02%20state%20and%20events.md#3-controlled-form-inputs)).

### Real-life example

Sending a parcel that contains a letter and a photo. You can't fold the photo into the letter's text. So you put each item in its own envelope with a label ("letter", "photo: holiday.jpg"), and all of them in one box. The boundary is the divider between envelopes.

### Real-world use case

Shared Wallet's import screen uploads a bank statement (`.csv` or `.xlsx`). The backend saves it, answers `202 Accepted` at once, processes the rows in a background task, and reports progress over the wallet's WebSocket ([section 5](#5-websockets-in-the-browser)).

### Technical deep dive

**1. The upload code.** From [`src/api/endpoints.ts`](../../fast_api/project/shared_wallet/frontend/src/api/endpoints.ts) and [`src/pages/ImportPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ImportPage.tsx):

```ts
// imports: the file travels as multipart form data (react doc 06 section 6)
uploadStatement: (id: number, file: File) => {
  const form = new FormData();
  form.append("file", file);
  return request<ImportJob>("POST", `${w(id)}/imports`, form);
},

// in ImportPage: read the chosen file, don't control the box
<input type="file" accept=".csv,.xlsx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
```

What each part does:

- `form.append("file", file)` — the part's name, `"file"`, must match the backend route's parameter name, `file: UploadFile`.
- `request(..., form)` — `request()` sees `FormData` and does **not** set `Content-Type` ([section 1](#1-one-fetch-wrapper)); if it set `multipart/form-data` itself, the boundary would be missing and the backend couldn't split the parts.
- `accept=".csv,.xlsx"` — the browser's file picker shows only those; the backend checks again.
- `e.target.files?.[0] ?? null` — the chosen files as a list; `?.[0]` takes the first if there is a list.

**2. What was sent.** The demo uploaded a one-row CSV with the project's own `api.uploadStatement` and recorded the request. Playwright can't show a file upload's body, so the demo also asked the browser to encode the same `FormData` and print it (each encoding gets its own random boundary, so the two boundaries differ).

Real output:

```
  POST /wallets/1/imports content-type: multipart/form-data; boundary=----WebKitFormBoundarybnYQOSeyW7NyKoed
  the same FormData, encoded by the browser:
    ------WebKitFormBoundaryBIOYweXr6DBr39Bf
    Content-Disposition: form-data; name="file"; filename="bank.csv"
    Content-Type: text/csv
    
    date,description,amount
2026-12-02,Bread,45

    ------WebKitFormBoundaryBIOYweXr6DBr39Bf--
    
  answer: status=pending filename=bank.csv id=1
  a moment later: status=done added=1 skipped=0
```

What it shows:

- The `Content-Type` was set by the browser, with a boundary.
- The body: a boundary line, the part's headers (`name="file"`, the file name, `text/csv`), a blank line, the file's bytes, and a closing boundary ending in `--`.
- The answer came back immediately as `pending`; half a second later the background task had finished: 1 row added.

### Connecting back

`multipart/form-data` is the parcel of labelled envelopes, and the boundary is the divider. Technically, `FormData` builds a multipart body whose `Content-Type` (including the boundary) the browser must set itself, which is why `request()` leaves it alone for `FormData`; the part name must match the FastAPI `UploadFile` parameter, and file inputs are read, never controlled.

---

## 7. Interview questions about this doc

- **Why wrap `fetch`?** — One place for the base URL, auth header, JSON encoding, error conversion and 401 handling ([section 1](#1-one-fetch-wrapper)).
- **Does `fetch` reject on HTTP errors?** — No, only on network failure; check `response.ok` ([section 1](#1-one-fetch-wrapper)).
- **Where would you store a JWT, and what are the trade-offs?** — `localStorage` (simple, survives reloads, readable by XSS) vs an httpOnly cookie (not readable by scripts, needs CSRF protection) ([section 2](#2-keeping-the-token)).
- **Is a JWT encrypted?** — No, it's signed: the payload is readable but can't be changed without the key ([section 2](#2-keeping-the-token)).
- **How do you handle an expired token on the frontend?** — On a 401 for an authenticated request, clear the token and redirect to log in, remembering the page; don't treat a failed log-in as expiry ([section 3](#3-errors-and-401)).
- **What is CORS, and who enforces it?** — Browser rules for cross-origin reads; the server opts in with `Access-Control-Allow-*` headers; non-simple requests get an `OPTIONS` preflight; it's not an access-control mechanism ([section 4](#4-cors-from-the-browser-side)).
- **Why is the WebSocket token in the URL?** — The browser WebSocket API can't set custom headers; alternatives are cookies or sending the token as the first message ([section 5](#5-websockets-in-the-browser)).
- **How do you make live updates resilient?** — Reconnect with a delay, and refetch after reconnecting because messages during the gap were lost ([section 5](#5-websockets-in-the-browser)).
- **How do you upload a file from React?** — `FormData` with `append`, and let the browser set the multipart `Content-Type` ([section 6](#6-uploading-a-file-with-formdata)).
