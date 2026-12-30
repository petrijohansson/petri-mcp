import assert from "node:assert/strict";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import pkg from "../package.json" with { type: "json" };
const host = new URL(process.argv[2] || "https://mcp.petrijohansson.com");
assert(
  host.origin === "https://mcp.petrijohansson.com" ||
    ["localhost", "127.0.0.1"].includes(host.hostname),
);
const get = (path, headers = {}) =>
  fetch(new URL(path, host), {
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
for (const path of ["/", "/mcp"]) {
  const r = await get(path, { accept: "text/html" });
  assert.equal(r.status, 302);
  assert.equal(
    new URL(r.headers.get("location"), host).href,
    new URL("/docs", host).href,
  );
}
for (const path of ["/docs", "/playground", "/status", "/changelog"]) {
  const r = await get(path);
  assert.equal(r.status, 200, path);
  assert.match(
    r.headers.get("content-security-policy") || "",
    /default-src 'none'/,
  );
  assert.match(await r.text(), /Petri Johansson/);
}
assert.equal((await get("/mcp", { Accept: "text/event-stream" })).status, 405);
assert.equal((await (await get("/health")).json()).status, "ok");
const client = new Client({ name: "portfolio-smoke", version: pkg.version });
try {
  await client.connect(
    new StreamableHTTPClientTransport(new URL("/mcp", host), {
      requestInit: { redirect: "error" },
    }),
  );
  const version = client.getServerVersion()?.version;
  assert.equal(
    version,
    pkg.version,
    `${host.origin} reports MCP server ${version}, expected ${pkg.version}`,
  );
  const { tools } = await client.listTools();
  assert.equal(tools.length, 9);
  assert(tools.every((t) => t.annotations?.readOnlyHint));
  const result = await client.callTool({ name: "get_profile", arguments: {} });
  assert.equal(result.structuredContent?.name, "Petri Johansson");
  const catalog = await client.callTool({
    name: "search_projects",
    arguments: {},
  });
  const cards = catalog.structuredContent.results;
  assert.equal(cards.length, 11);
  const docs = await (await get("/docs")).text();
  for (const card of cards.filter(
    (c) =>
      c.source.startsWith(host.origin + "/docs#") ||
      c.source.startsWith("https://mcp.petrijohansson.com/docs#"),
  )) {
    assert(docs.includes('id="' + card.id + '"'));
    const detail = await client.callTool({
      name: "get_case_study",
      arguments: { id: card.id },
    });
    assert.equal(detail.structuredContent.result, card.result);
  }
  console.log(host.origin, "passed portal, health and MCP checks");
} finally {
  await client.close();
}
