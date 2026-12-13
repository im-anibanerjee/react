// a tiny backend for the demos: /wallets/1 answers slowly, /wallets/2 quickly, /wallets/9 is a 404
import { createServer, type Server } from "node:http";

export const DELAYS: Record<string, number> = { "1": 300, "2": 50 };

export function startServer(): Promise<Server> {
  const server = createServer((req, res) => {
    const id = req.url!.split("/").pop()!;
    setTimeout(() => {
      res.setHeader("Content-Type", "application/json");
      if (id === "9") {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: "not_found", detail: "Wallet not found" }));
      } else {
        res.end(JSON.stringify({ id: Number(id), name: id === "1" ? "Flat 302" : "Goa trip" }));
      }
    }, DELAYS[id] ?? 10);
  });
  return new Promise((resolve) => server.listen(8765, () => resolve(server)));
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
