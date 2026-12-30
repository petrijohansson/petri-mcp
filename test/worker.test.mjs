import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import cases from "../src/cases.json" with { type: "json" };
import { readFile } from "node:fs/promises";
import worker from "../src/index.ts";
const base = new URL(process.env.TEST_ENDPOINT || "http://localhost:8787/mcp");
assert(["127.0.0.1", "localhost"].includes(base.hostname));
const env = { LIMIT: { limit: async () => ({ success: true }) } };
const send = process.env.TEST_ENDPOINT
  ? fetch
  : (url, init) => worker.fetch(new Request(url, init), env);
test("MCP discovery, nine tools and evidence boundaries", async (t) => {
  const client = new Client({ name: "portfolio-check", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(base, { fetch: send }),
  );
  t.after(() => client.close());
  const { tools } = await client.listTools();
  assert.equal(tools.length, 9);
  assert(tools.every((tool) => tool.annotations.readOnlyHint));
  async function run(name, args = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert(!result.isError, JSON.stringify(result.content));
    assert.deepEqual(
      result.structuredContent,
      JSON.parse(result.content[0].text),
    );
    assert.doesNotMatch(
      JSON.stringify(result),
      /career-story-bank|disclosureScope|evidenceRefs|approvedOn|@outlook/i,
    );
    return result.structuredContent;
  }
  assert.equal((await run("get_profile")).name, "Petri Johansson");
  assert.equal((await run("get_experience")).experience.length, 11);
  assert.equal(
    (await run("get_contact_info")).email,
    "hello@petrijohansson.com",
  );
  assert.equal(
    (await run("get_work_preferences")).publishedPreferences.length,
    0,
  );
  const cards = (await run("search_projects")).results;
  assert.equal(cards.length, 11);
  assert.equal(new Set(cards.map((c) => c.id)).size, 11);
  const docs = (
    await readFile(new URL("../public/docs.html", import.meta.url), "utf8")
  ).replace(/\s+/g, " ");
  for (const item of cases) {
    const card = cards.find((c) => c.id === item.id);
    assert.equal(card.source, "https://mcp.petrijohansson.com/docs#" + item.id);
    const section = docs
      .split('<section id="' + item.id + '">')[1]
      .split("</section>")[0];
    for (const key of ["title", "role", "summary", "delivery", "result"])
      assert(section.includes(item[key]), item.id + " " + key);
    const hits = await run("search_projects", { query: item.label });
    assert(hits.results.some((c) => c.id === item.id));
  }
  for (const skill of (await run("get_skills")).skills)
    assert(cards.some((c) => c.id === skill.id));
  for (const card of cards) {
    const item = await run("get_case_study", { id: card.id });
    assert(item.story.includes("## Outcome"));
    if (card.id === "portfolio-mcp")
      assert.equal(item.source, "https://github.com/petrijohansson/petri-mcp");
    else if (card.id === "ai-coaching") {
      assert.equal(
        item.source,
        "https://mcp.petrijohansson.com/docs#ai-coaching",
      );
      assert.equal(
        item.result,
        "Participants reported saving several hours a week.",
      );
      assert.equal(
        item.summary,
        "I watched employees review lab results and coached them on using AI with their own data.",
      );
    } else if (cases.some((c) => c.id === card.id))
      assert(item.story.includes(cases.find((c) => c.id === card.id).delivery));
    else assert.match(item.source, /^https:\/\/petrijohansson\.com\/work\//);
  }
  assert.match(
    (await run("search_evidence", { query: "cost savings" })).results[0].result,
    /50%/,
  );
  const { byTopic } = await run("find_role_evidence", {
    topics: [
      "CIO",
      "Kubernetes",
      "user training",
      "AI adoption",
      "MCP",
      "production AI deployments",
    ],
  });
  assert.deepEqual(
    byTopic.map((i) => i.results.map((r) => r.id)),
    [
      ["career-story-002"],
      [],
      ["career-story-003", "company-ai-training"],
      ["department-agents", "company-ai-training", "ai-coaching"],
      ["product-mcp", "portfolio-mcp"],
      ["department-agents", "sales-tco"],
    ],
  );
  const topics = [
    "AI adoption",
    "AI training",
    "production AI deployments",
    "MCP",
    "Cloudflare Workers",
    "TypeScript",
    "unlisted topic",
    "change management",
    "technical sales",
    "Python",
    "operator training",
  ];
  for (const query of topics) {
    const hits = (await run("search_evidence", { query })).results;
    const expected = {
      "AI adoption": [
        "department-agents",
        "company-ai-training",
        "ai-coaching",
      ],
      "AI training": ["company-ai-training", "ai-coaching"],
      MCP: ["product-mcp", "portfolio-mcp"],
      "Cloudflare Workers": ["portfolio-mcp"],
      TypeScript: ["portfolio-mcp"],
      "change management": ["career-story-003", "company-ai-training"],
      "technical sales": ["career-story-002", "sales-tco"],
      Python: ["sales-tco", "product-mcp"],
      "production AI deployments": ["department-agents", "sales-tco"],
    }[query];
    assert.deepEqual(
      hits.map((item) => item.id),
      expected ?? [],
      query,
    );
  }
  for (const query of ["", "  ", "#", "x".repeat(181)]) {
    const r = await client.callTool({
      name: "search_projects",
      arguments: { query },
    });
    assert(r.isError);
  }
});
test("HTTP boundaries and local limit", async () => {
  const post = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
  };
  assert.equal((await send(base)).status, 405);
  assert.equal((await send(new URL("/health", base))).status, 200);
  assert.equal(
    (
      await send(base, {
        ...post,
        headers: { ...post.headers, origin: "https://example.net" },
      })
    ).status,
    403,
  );
  assert.equal(
    (await send(base, { ...post, body: "a".repeat(17000) })).status,
    413,
  );
  assert.equal(
    (
      await worker.fetch(new Request(base, post), {
        LIMIT: { limit: async () => ({ success: false }) },
      })
    ).status,
    429,
  );
});
test("2025 Streamable HTTP initialization", async () => {
  const r = await send(base, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "legacy", version: "1" },
      },
    }),
  });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /petri-johansson/);
});
test("2026 Streamable HTTP discovery", async () => {
  const r = await send(base, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-method": "tools/list",
      "mcp-protocol-version": "2026-07-28",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
  const json = await r.json();
  assert.equal(r.status, 200, JSON.stringify(json.error));
  assert.equal(json.result.tools.length, 9);
});
test("browser visits reach docs and MCP requests stay separate", async () => {
  for (const path of ["/", "/mcp?test=discard"]) {
    const res = await send(new URL(path, base), {
      redirect: "manual",
      headers: { accept: "text/html,application/xhtml+xml,*/*" },
    });
    assert.equal(res.status, 302);
    assert.equal(
      new URL(res.headers.get("location"), base).href,
      new URL("/docs", base).href,
    );
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  for (const headers of [
    { accept: "text/event-stream, text/html" },
    { accept: "text/html", "MCP-Protocol-Version": "2025-11-25" },
    { accept: "*/*" },
  ]) {
    assert.equal(
      (await send(base, { headers, redirect: "manual" })).status,
      405,
    );
  }
  if (process.env.TEST_ENDPOINT) {
    const page = await send(new URL("/docs", base), { redirect: "manual" });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Connect via MCP/);
  }
});
test("playground client discovers and calls each tool with the same-origin transport", async (t) => {
  const { rpc } = await import("../public/rpc.js");
  t.mock.method(globalThis, "fetch", (path, init) => {
    assert.equal(path, "/mcp");
    assert.equal(init.credentials, "omit");
    return send(new URL(path, base), {
      ...init,
      headers: { ...init.headers, Origin: base.origin },
    });
  });
  const { data: tools } = await rpc();
  const example = {
    get_case_study: { id: "career-story-003" },
    search_evidence: { query: "CIO" },
    find_role_evidence: { topics: ["CIO", "robotics"] },
  };
  assert.equal(tools.length, 9);
  for (const tool of tools) {
    const { data, json, payload } = await rpc(tool.name, example[tool.name]);
    assert.equal(json.id, payload.id);
    assert.deepEqual(data, json.result.structuredContent);
    assert.ok(Object.keys(data).length);
  }
  if (process.env.TEST_ENDPOINT) {
    for (const path of ["/docs", "/playground", "/status", "/changelog"]) {
      const page = await send(new URL(path, base));
      assert.equal(page.status, 200);
      assert.match(await page.text(), /aria-current="page"/);
    }
  }
});
