import { createServer } from "node:http";

const path = "/api/webhooks/whatsapp";
const server = createServer(async (req, res) => {
  const finish = (status, body = "") => {
    res.writeHead(status, {
      "Content-Type": "text/plain",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(body);
  };
  const [route, query] = req.url.split("?", 2);
  if (route !== path || !["GET", "POST"].includes(req.method))
    return finish(404);

  const target = new URL(path, "http://127.0.0.1:3000");
  const headers = {};
  let body;
  try {
    if (req.method === "GET") {
      const params = new URLSearchParams(query);
      for (const name of ["hub.mode", "hub.verify_token", "hub.challenge"]) {
        if (params.has(name)) target.searchParams.set(name, params.get(name));
      }
    } else {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1048576) return finish(413);
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
      headers["content-type"] = "application/json";
      headers["x-hub-signature-256"] = req.headers["x-hub-signature-256"] || "";
    }
    const upstream = await fetch(target, {
      method: req.method, headers, body, redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    // Never relay application headers, redirects, error pages or arbitrary data.
    if (upstream.status === 200 && req.method === "GET") {
      const challenge = target.searchParams.get("hub.challenge");
      if (!challenge || (await upstream.text()) !== challenge) return finish(502);
      return finish(200, challenge);
    }
    await upstream.body?.cancel();
    finish([200, 400, 403, 413, 503].includes(upstream.status) ? upstream.status : 502);
  } catch {
    finish(502);
  }
});
server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE"
    ? "Port 3001 is busy. Check whether the webhook proxy is already running."
    : "Unable to start webhook proxy.");
  process.exitCode = 1;
});
server.listen(3001, "127.0.0.1", () => {
  console.log("WhatsApp webhook listening at http://127.0.0.1:3001" + path);
});
