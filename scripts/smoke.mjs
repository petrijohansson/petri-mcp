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
  const html = await r.text();
  assert.match(html, /Petri Johansson/);
  const csp = r.headers.get("content-security-policy") || "";
  assert.equal(html.includes('src="/docs-analytics.js"'), path === "/docs");
  assert.equal(csp.includes("https://eu.i.posthog.com"), path === "/docs");
  if (path === "/docs") {
    assert.equal(csp.split("connect-src").length, 2);
    const bundle = await get("/docs-analytics.js");
    assert.equal(bundle.status, 200);
    assert.match(bundle.headers.get("content-type") || "", /javascript/);
  }
  if (path === "/docs") {
    assert.doesNotMatch(r.headers.get("x-robots-tag") || "", /noindex/i);
    assert(
      html.includes(
        'rel="canonical" href="https://mcp.petrijohansson.com/docs"',
      ),
    );
    assert.equal(
      JSON.parse(
        html.match(
          /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
        )[1],
      ).author["@id"],
      "https://petrijohansson.com/#person",
    );
  } else assert.match(r.headers.get("x-robots-tag") || "", /noindex/i);
}
for (const [path, needle] of [
  ["/robots.txt", "User-agent: ExaSearchBot"],
  ["/sitemap.xml", "<loc>https://mcp.petrijohansson.com/docs</loc>"],
  ["/llms.txt", "https://petrijohansson.com/cv/"],
]) {
  const response = await get(path);
  assert.equal(response.status, 200);
  assert((await response.text()).includes(needle), path);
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
  assert.equal(tools.length, 12);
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
  assert.equal(new Set(cards.map((c) => c.source)).size, 11);
  for (const card of cards) {
    if (card.source.startsWith("https://mcp.petrijohansson.com/docs#"))
      assert(docs.includes('id="' + card.id + '"'));
    const detail = await client.callTool({
      name: "get_case_study",
      arguments: { id: card.id },
    });
    assert.equal(detail.structuredContent.result, card.result);
  }
  for (const [name, args] of Object.entries({
    get_experience: {},
    get_skills: {},
    get_contact_info: {},
    get_work_preferences: {},
    get_cv: {},
    search: { query: "cv" },
    fetch: { id: "cv" },
    search_evidence: { query: "AI deployment" },
    find_role_evidence: { topics: ["Python", "sales prospecting"] },
  })) {
    const r = await client.callTool({ name, arguments: args });
    assert(!r.isError && r.structuredContent, name);
    if (name === "search_evidence")
      assert(
        r.structuredContent.results.some((c) => c.id === "career-story-004"),
      );
    if (name === "find_role_evidence")
      assert.deepEqual(
        r.structuredContent.byTopic.map((t) => t.results[0].id),
        ["career-story-006", "career-story-007"],
      );
  }
  console.log(host.origin, "passed portal, health and MCP checks");
} finally {
  await client.close();
}
