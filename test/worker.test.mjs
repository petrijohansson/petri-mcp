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
test("MCP discovery, twelve tools and evidence boundaries", async (t) => {
  const client = new Client({ name: "portfolio-check", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(base, { fetch: send }),
  );
  t.after(() => client.close());
  const { tools } = await client.listTools();
  assert.equal(tools.length, 12);
  assert(tools.every((tool) => tool.annotations.readOnlyHint));
  async function run(name, args = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert(!result.isError, JSON.stringify(result.content));
    if (name === "get_cv")
      assert.equal(result.content[0].text, result.structuredContent.text);
    else
      assert.deepEqual(
        result.structuredContent,
        JSON.parse(result.content[0].text),
      );
    assert.doesNotMatch(
      JSON.stringify(result),
      /career-story-bank|disclosureScope|evidenceRefs|approvedOn|@outlook|Tampere/i,
    );
    return result.structuredContent;
  }
  const profile = await run("get_profile");
  assert.equal(profile.name, "Petri Johansson");
  assert.equal(profile.currentRole, "IT Lead");
  assert.equal(profile.employer, "Tamturbo");
  assert.equal((await run("get_experience")).experience.length, 11);
  assert.equal(
    (await run("get_contact_info")).email,
    "hello@petrijohansson.com",
  );
  const preferences = await run("get_work_preferences");
  assert.deepEqual(preferences.preferredLocations, [
    "Singapore",
    "United States",
    "Ireland",
    "United Kingdom",
  ]);
  assert.equal(preferences.currentLocation, "Finland");
  assert.deepEqual(preferences.primaryRoles, [
    "AI Deployment Strategist",
    "AI Deployment Manager",
  ]);
  assert.deepEqual(profile.primaryRoles, preferences.primaryRoles);
  assert.deepEqual(profile.otherRoles, ["Forward Deployed Engineer"]);
  assert.equal(profile.internationalRelocation, true);
  assert.equal(profile.currentRole, "IT Lead");
  const cv = await run("get_cv");
  for (const role of [...preferences.primaryRoles, ...profile.otherRoles])
    assert.ok(!cv.text.includes(role), role);
  for (const phrase of [
    "Multi-agent orchestration",
    "AI-assisted security testing and remediation",
    "two custom ERP modules",
  ])
    assert.ok(cv.text.includes(phrase), phrase);
  assert.ok(
    (
      await run("search_projects", { query: "AI Deployment Strategist" })
    ).results.some((card) => card.id === "career-story-004"),
  );
  assert.ok(
    (
      await run("search_projects", { query: "custom ERP modules" })
    ).results.some((card) => card.id === "erp-delivery"),
  );
  assert.deepEqual(await run("fetch", { id: "cv" }), cv);
  assert.match(cv.text, /github.com\/petrijohansson/);
  assert.doesNotMatch(cv.text, /Tampere/i);
  assert.match(cv.text, /Finland · <hello@petrijohansson\.com>/);
  assert.match(cv.text, /hello@petrijohansson\.com/);
  assert.equal(
    (await client.readResource({ uri: "https://petrijohansson.com/cv.md" }))
      .contents[0].text,
    cv.text,
  );
  const topics = [
    "AI deployment",
    "change management",
    "enterprise adoption",
    "user training",
    "MCP",
    "production AI agents",
    "stakeholder management",
  ];
  const { byTopic: roleMatches } = await run("find_role_evidence", { topics });
  assert.equal(roleMatches.length, 7);
  for (const entry of roleMatches) {
    assert.equal(entry.topic, topics[entry.index]);
    assert(entry.results.length, entry.topic);
  }
  for (const query of [...topics, "cv"]) {
    const hits = (await run("search", { query })).results;
    assert(hits.length, query);
    assert.equal((await run("fetch", { id: hits[0].id })).url, hits[0].url);
  }
  assert.equal(
    (await run("search", { query: "robotics management" })).results.length,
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
    assert.match(item.story, /^## .+/m);
    if (card.id === "portfolio-mcp")
      assert.equal(item.source, "https://github.com/petrijohansson/petri-mcp");
    else if (cases.some((c) => c.id === card.id))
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
    byTopic.map((i) => i.topic),
    [
      "CIO",
      "Kubernetes",
      "user training",
      "AI adoption",
      "MCP",
      "production AI deployments",
    ],
  );
  assert.deepEqual(
    byTopic.map((i) => i.results.map((r) => r.id).sort()),
    [
      ["career-story-002"],
      [],
      ["career-story-003", "company-ai-training"],
      ["career-story-004", "career-story-005", "company-ai-training"],
      ["portfolio-mcp", "product-mcp"],
      ["career-story-004"],
    ],
  );
  assert(byTopic[1].suggestions.exampleTopics.includes("AI deployment"));
  assert.deepEqual(
    cards.slice(0, 6).map((c) => c.id),
    [
      "career-story-004",
      "career-story-005",
      "career-story-006",
      "career-story-007",
      "career-story-003",
      "career-story-002",
    ],
  );
  assert.deepEqual(
    await run("get_case_study", { id: "ai-coaching" }),
    await run("get_case_study", { id: "career-story-005" }),
  );
  assert.match(
    (await run("get_case_study", { id: "career-story-007" })).story,
    /connected plugins/,
  );
  const matches = {
    "AI adoption": [
      "career-story-004",
      "career-story-005",
      "company-ai-training",
    ],
    "AI training": [
      "career-story-005",
      "career-story-007",
      "company-ai-training",
    ],
    "production AI deployments": ["career-story-004"],
    MCP: ["product-mcp", "portfolio-mcp"],
    "Cloudflare Workers": ["portfolio-mcp"],
    TypeScript: ["portfolio-mcp"],
    "change management": [
      "career-story-005",
      "career-story-003",
      "company-ai-training",
    ],
    "technical sales": ["career-story-002"],
    Python: ["career-story-006"],
    "AI deployment": [
      "career-story-004",
      "career-story-006",
      "career-story-007",
      "same-day-feedback",
    ],
    "sales prospecting": ["career-story-007"],
    TCO: ["career-story-006"],
    "workflow automation": [
      "career-story-004",
      "career-story-007",
      "erp-delivery",
    ],
  };
  for (const query of [
    ...Object.keys(matches),
    "unlisted topic",
    "operator training",
    "Kubernetes",
  ]) {
    const hits = (await run("search_evidence", { query })).results;
    const expected = matches[query];
    assert.deepEqual(
      hits.map((item) => item.id).sort(),
      [...(expected ?? [])].sort(),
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
  const body = await r.text();
  assert.match(body, /petri-johansson/);
  assert.match(body, /"listChanged":false/);
  assert.match(body, /get_case_study/);
  assert.doesNotMatch(body, /"listChanged":true/);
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
  assert.equal(json.result.tools.length, 12);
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
    search: { query: "AI deployment" },
    fetch: { id: "cv" },
    get_case_study: { id: "career-story-003" },
    search_evidence: { query: "CIO" },
    find_role_evidence: { topics: ["CIO", "robotics"] },
  };
  assert.equal(tools.length, 12);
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

test("case-insensitive schema, AI search, empty suggestions and topic echo", async (t) => {
  const client = new Client({ name: "search-check", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(base, { fetch: send }),
  );
  t.after(() => client.close());
  const { tools } = await client.listTools();
  for (const tool of tools) {
    assert(tool.title, tool.name);
    assert(tool.outputSchema, tool.name);
    const props = tool.inputSchema.properties ?? {};
    for (const [name, schema] of Object.entries(props)) {
      assert(schema.description, tool.name + " " + name);
      if (schema.pattern) {
        assert.match("AI", new RegExp(schema.pattern));
        assert.match("CIO", new RegExp(schema.pattern));
        assert.match("ERP", new RegExp(schema.pattern));
        assert.match("MCP", new RegExp(schema.pattern));
      }
      if (schema.items?.pattern) {
        assert.match("AI", new RegExp(schema.items.pattern));
        assert(schema.items.description || schema.description);
      }
    }
  }
  async function run(name, args = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert(!result.isError, JSON.stringify(result.content));
    return result.structuredContent;
  }
  for (const query of ["AI", "CIO", "ERP", "MCP"]) {
    const projects = await run("search_projects", { query });
    assert(projects.results.length, query);
  }
  const ai = await run("search_evidence", { query: "AI" });
  assert(ai.results.some((item) => item.id === "career-story-004"));
  assert(ai.results.some((item) => item.id === "company-ai-training"));
  const expanded = await run("search_projects", {
    query: "artificial intelligence",
  });
  assert(expanded.results.length);
  assert.deepEqual(
    expanded.results.map((item) => item.id).sort(),
    ai.results.map((item) => item.id).sort(),
  );
  const documents = await run("search", { query: "AI" });
  assert(documents.results.some((item) => item.id === "cv"));
  assert(documents.results.some((item) => item.id === "career-story-004"));
  const python = await run("search_evidence", { query: "Python" });
  assert.deepEqual(
    python.results.map((item) => item.id),
    ["career-story-006"],
  );
  const empty = await run("search_evidence", { query: "Kubernetes" });
  assert.equal(empty.results.length, 0);
  assert.equal(empty.suggestions.listAllProjects, true);
  assert(empty.suggestions.exampleTopics.includes("Python"));
  const role = await run("find_role_evidence", {
    topics: ["CIO", "Kubernetes"],
  });
  assert.equal(role.byTopic[0].topic, "CIO");
  assert.equal(role.byTopic[1].topic, "Kubernetes");
  assert.equal(role.byTopic[1].results.length, 0);
  assert(role.byTopic[1].suggestions.hint.includes("search_projects"));
  const listed = (await run("search_projects")).results;
  const history = (await run("get_experience")).experience;
  assert.deepEqual(
    listed.map((item) => item.id),
    history.map((item) => item.id),
  );
});
test("2026 server discovery", async () => {
  const r = await send(base, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-method": "server/discover",
      "mcp-protocol-version": "2026-07-28",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "server/discover",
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
  assert(json.result.supportedVersions.includes("2026-07-28"));
});

test("public catalog advertises the live transport", async () => {
  const get = async (path) => send(new URL(path, base));
  const c = await (await get("/.well-known/ai-catalog.json")).json();
  const r = await get(new URL(c.entries[0].url).pathname);
  assert.equal(r.headers.get("content-type"), c.entries[0].type);
  const card = await r.json();
  assert.equal(card.remotes[0].url, "https://mcp.petrijohansson.com/mcp");
  assert.deepEqual(card.remotes[0].supportedProtocolVersions, [
    "2026-07-28",
    "2025-11-25",
  ]);
});
