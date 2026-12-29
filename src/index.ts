import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import stories from "./stories.json" with { type: "json" };

const site = "https://petrijohansson.com";
const skills = [
  {
    label: "Cloud migration",
    terms: [
      "cloud",
      "exchange online",
      "sharepoint",
      "oneDrive",
      "infrastructure",
      "migration",
      "modernisation",
    ],
    id: "career-story-003",
  },
  {
    label: "Identity and access",
    terms: [
      "identity",
      "mfa",
      "multifactor authentication",
      "conditional access",
      "access controls",
    ],
    id: "career-story-003",
  },
  {
    label: "Business case and cost reduction",
    terms: [
      "cost savings",
      "business case",
      "cost",
      "savings",
      "run rate",
      "payback",
      "roi",
    ],
    id: "career-story-003",
  },
  {
    label: "User adoption",
    terms: [
      "training",
      "adoption",
      "change management",
      "trained",
      "business owners",
    ],
    id: "career-story-003",
  },
  {
    label: "Information protection",
    terms: [
      "information protection",
      "compliance",
      "data leakage",
      "ediscovery",
      "retention",
      "regulatory requirements",
    ],
    id: "career-story-002",
  },
  {
    label: "Enterprise technical sales",
    terms: [
      "technical sales",
      "cio",
      "executive engagement",
      "enterprise sales",
      "demo",
      "demonstration",
      "e5",
      "microsoft 365",
      "technical win",
    ],
    id: "career-story-002",
  },
];
const cards = stories.map(({ story, ...card }) => card);
function normalise(q: string) {
  return (
    " " +
    q
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim() +
    " "
  );
}
function search(query: string) {
  const q = normalise(query);
  const results = cards.flatMap((card) => {
    const matches = skills
      .filter(
        (s) =>
          s.id === card.id &&
          [s.label, ...s.terms].some((t) => q.includes(normalise(t))),
      )
      .map((s) => s.label);
    const direct =
      q.trim().length >= 3 &&
      normalise(stories.find((s) => s.id === card.id)!.story).includes(q);
    return matches.length || direct ? [{ ...card, matches }] : [];
  });
  return {
    results,
    scope: results.length
      ? "Topic matches only. Verify each claim against the linked story."
      : "No match in the published case studies. This does not establish a lack of experience.",
  };
}
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};
const reply = (data: Record<string, unknown>) => ({
  structuredContent: data,
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});
const empty = z.strictObject({});
const query = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/[a-z0-9]/i);
function build() {
  const server = new McpServer({ name: "petri-johansson", version: "0.2.0" });
  function simple(
    name: string,
    description: string,
    data: Record<string, unknown>,
  ) {
    server.registerTool(
      name,
      { description, inputSchema: empty, annotations },
      async () => reply(data),
    );
  }
  simple("get_profile", "Public professional profile and focus.", {
    name: "Petri Johansson",
    focus: "Enterprise AI enablement, governance and adoption",
    background:
      "Microsoft Technical Specialist and hands-on IT leadership at an international industrial company.",
    source: site + "/profile/",
  });
  simple(
    "get_experience",
    "Selected responsibilities and outcomes. This is a partial history.",
    { experience: cards, source: site + "/profile/" },
  );
  simple(
    "get_skills",
    "Skills linked to published examples. No proficiency scores.",
    {
      skills: skills.map(({ label, id }) => ({
        label,
        id,
        source: cards.find((c) => c.id === id)!.source,
      })),
    },
  );
  simple("get_contact_info", "Public professional contact details.", {
    email: "hello@petrijohansson.com",
    linkedin: "https://www.linkedin.com/in/petri-johansson/",
    source: site + "/hello/",
  });
  simple(
    "get_work_preferences",
    "Check which work preferences have been made public.",
    {
      publishedPreferences: [],
      note: "Ask Petri directly about roles, location and availability.",
      source: site + "/hello/",
    },
  );
  server.registerTool(
    "search_projects",
    {
      description:
        "List all published projects or filter by a topic such as cloud migration or CIO.",
      inputSchema: z.strictObject({ query: query.optional() }),
      annotations,
    },
    async ({ query }) => reply(query ? search(query) : { results: cards }),
  );
  server.registerTool(
    "search_evidence",
    {
      description:
        "Search public case studies by one topic or exact phrase. Follow up by ID.",
      inputSchema: z.strictObject({ query }),
      annotations,
    },
    async ({ query }) => reply(search(query)),
  );
  server.registerTool(
    "get_case_study",
    {
      description:
        "Read the published account, role, outcome and source for an ID returned by search_projects.",
      inputSchema: z.strictObject({ id: z.enum(cards.map((c) => c.id)) }),
      annotations,
    },
    async ({ id }) => reply(stories.find((c) => c.id === id)!),
  );
  server.registerTool(
    "find_role_evidence",
    {
      description:
        "Map up to ten short skill topics to candidate sources. Extract topics locally. Never send a job description, names or private data. This does not score fit.",
      inputSchema: z.strictObject({
        topics: z.array(query.max(70)).min(1).max(10),
      }),
      annotations,
    },
    async ({ topics }) =>
      reply({
        byTopic: topics.map((topic, index) => ({ index, ...search(topic) })),
      }),
  );
  return server;
}
const handler = createMcpHandler(build, {
  maxRequestBodySize: 16384,
  maxSubscriptions: 0,
});
export default {
  async fetch(request: Request, env: { LIMIT: RateLimit }) {
    const url = new URL(request.url);
    // Redirect human visits only. A transport probe must never receive HTML.
    if (request.method === "GET" || request.method === "HEAD") {
      const accepts = (request.headers.get("Accept") ?? "")
        .toLowerCase()
        .split(",")
        .map((value) => value.split(";")[0].trim());
      const browserVisit =
        accepts.includes("text/html") &&
        !accepts.includes("text/event-stream") &&
        !request.headers.has("MCP-Protocol-Version") &&
        !request.headers.has("MCP-Session-Id") &&
        !request.headers.has("MCP-Method");
      if (url.pathname === "/" || (url.pathname === "/mcp" && browserVisit)) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: "/docs",
            "Cache-Control": "no-store",
            Vary: "Accept",
          },
        });
      }
    }
    if (url.pathname === "/health" && request.method === "GET")
      return Response.json(
        { status: "ok", stories: cards.length },
        { headers: { "cache-control": "no-store" } },
      );
    if (url.pathname !== "/mcp") return new Response(null, { status: 404 });
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== url.origin && origin !== site)
      return new Response(null, { status: 403 });
    if (request.method !== "POST")
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    if (
      !(
        await env.LIMIT.limit({
          key: request.headers.get("CF-Connecting-IP") ?? "local",
        })
      ).success
    )
      return new Response(null, {
        status: 429,
        headers: { "retry-after": "60" },
      });
    return handler.fetch(request);
  },
};
