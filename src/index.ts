import cv from "./cv.json" with { type: "json" };
import catalog from "./catalog.json" with { type: "json" };
import registry from "../server.json" with { type: "json" };
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import workStories from "./stories.json" with { type: "json" };

import cases from "./cases.json" with { type: "json" };

const site = "https://petrijohansson.com";
const stories = [
  ...workStories,
  ...cases.map(({ id, title, role, summary, delivery, result }) => ({
    id,
    title,
    role,
    summary,
    result,
    source: "https://mcp.petrijohansson.com/docs#" + id,
    verified: "2026-12-30",
    story: [
      "## Context",
      summary,
      "## Delivery",
      delivery,
      "## Outcome",
      result,
    ].join("\n\n"),
  })),
  {
    id: "portfolio-mcp",
    title: "Making a portfolio queryable by AI assistants",
    role: "Project owner and developer, with AI-assisted implementation",
    summary:
      "I deployed this TypeScript MCP server on Cloudflare Workers. A visitor can use the playground to run the same read-only tools an assistant calls and inspect the underlying requests, responses and sources.",
    result:
      "All nine tools verified against the live endpoint on 29 December 2026",
    source: "https://github.com/petrijohansson/petri-mcp",
    verified: "2026-12-29",
    story: [
      "## Context",
      "I wanted a recruiter to be able to ask what I had shipped and check the answer against the original work. Someone without an MCP client needed a way to try it too.",
      "## Decision",
      "I chose a separate Cloudflare Worker so the server and its browser playground could change independently of my personal site. The service searches published material and leaves hiring judgments to the reader.",
      "## Delivery",
      "I used AI assistance to build and test a TypeScript server with the MCP SDK. Browser visits open the guide. The playground calls the same Streamable HTTP endpoint as external clients. It shows the source for each project and the JSON exchanged with the server.",
      "## Outcome",
      "The public server passed live checks for all nine tools. A follow-up search exposed a problem. A question about introducing AI to employees matched a cloud migration because I had trained users on SharePoint and OneDrive. That prompted a regression test for unsupported claims.",
      "The tests establish technical functionality. Recruiter usage and hiring impact have not been measured.",
    ].join("\n\n"),
  },
];
const skills = [
  {
    label: "AI agent deployment",
    terms: [
      "AI deployment",
      "AI agents",
      "agent deployment",
      "AI agent",
      "enterprise AI",
      "production AI deployments",
      "production AI agents",
      "production AI agent",
      "enterprise AI deployment",
      "agentic workflows",
      "AI implementation",
      "business process automation",
      "cross-functional AI deployment",
      "applied AI",
      "AI deployment manager",
      "deploying AI agents",
      "AI agent development",
      "CRM",
      "pipeline review",
      "sales pipeline",
      "supplier follow-up",
      "fault investigation",
      "workflow automation",
      "AI adoption",
    ],
    id: "career-story-004",
  },
  {
    label: "Rapid iteration",
    terms: [
      "same-day feedback",
      "same day",
      "user feedback",
      "rapid prototyping",
      "workflow discovery",
      "six improvements",
      "forward deployed engineering",
      "FDE",
    ],
    id: "career-story-004",
  },
  {
    label: "Cost estimation",
    terms: [
      "TCO",
      "total cost of ownership",
      "Python",
      "calculation engine",
      "AI evaluation",
      "validation",
      "AI agents",
      "AI deployment",
      "sales enablement",
      "cost modeling",
    ],
    id: "career-story-006",
  },
  {
    label: "Sales enablement",
    terms: [
      "prospecting",
      "sales prospecting",
      "outreach",
      "GTM",
      "go to market",
      "sales automation",
      "sales pipeline",
      "pipeline review",
      "CRM",
      "lead generation",
      "workflow automation",
      "AI training",
      "sales training",
      "human in the loop",
      "AI deployment",
    ],
    id: "career-story-007",
  },
  ...cases.map(({ id, label, terms }) => ({ id, label, terms })),
  {
    label: "AI coaching",
    terms: [
      "coaching",
      "AI adoption",
      "AI enablement",
      "AI training",
      "lab results",
      "workflow observation",
      "AI-assisted analysis",
      "enterprise AI adoption",
      "enterprise adoption",
      "end user adoption",
      "adoption coaching",
      "AI literacy",
      "employee training",
      "bilingual training",
      "change management",
    ],
    id: "career-story-005",
  },
  {
    label: "MCP server development",
    terms: [
      "mcp",
      "model context protocol",
      "mcp server",
      "mcp servers",
      "mcp deployment",
      "streamable http",
      "mcp tools",
    ],
    id: "portfolio-mcp",
  },
  {
    label: "TypeScript on Cloudflare Workers",
    terms: [
      "typescript",
      "cloudflare",
      "cloudflare workers",
      "serverless",
      "workers builds",
    ],
    id: "portfolio-mcp",
  },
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
      "user training",
      "sharepoint training",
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
      "stakeholder management",
      "executive stakeholders",
      "C-suite engagement",
      "stakeholder engagement",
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
  // An isolated word in a compound requirement can imply work the story never describes.
  const relevantSkills = skills.filter((s) =>
    [s.label, ...s.terms].some((t) => q === normalise(t)),
  );
  const results = cards.flatMap((card, index) => {
    const matches = relevantSkills
      .filter((s) => s.id === card.id)
      .map((s) => s.label);
    const direct =
      card.id !== "portfolio-mcp" &&
      !relevantSkills.length &&
      q.trim().length >= 3 &&
      [card.title, card.role, card.summary, stories[index].story].some(
        (field) => normalise(field).includes(q),
      );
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
const publicCV = {
  id: "cv",
  title: "Petri Johansson — CV",
  url: site + "/cv/",
  text: cv.markdown,
};
const documents = [
  publicCV,
  ...stories.map((s) => ({
    id: s.id,
    title: s.title,
    url: s.source,
    text: [s.title, s.role, s.summary, s.story, s.result].join("\n\n"),
  })),
];
function build() {
  const server = new McpServer({
    name: "petri-johansson",
    version: registry.version,
    websiteUrl: registry.websiteUrl,
    description: registry.description,
  });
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
    focus: "AI deployment, agent development, training and adoption",
    background:
      "Microsoft Technical Specialist and hands-on IT leadership at an international industrial company.",
    github: "https://github.com/petrijohansson",
    cv: publicCV.url,
    publicProject: "https://github.com/petrijohansson/petri-mcp",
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
      publishedPreferences: cv.preferences.preferredLocations,
      currentLocation: "Finland",
      ...cv.preferences,
      note: "Locations are in preference order. Ask Petri directly about availability and work authorization.",
      source: publicCV.url,
    },
  );
  server.registerTool(
    "search_projects",
    {
      description:
        "List all published projects or filter by a topic such as AI deployment, Python or CIO.",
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
      inputSchema: z.strictObject({
        id: z.enum([...cards.map((c) => c.id), "ai-coaching"]),
      }),
      annotations,
    },
    async ({ id }) =>
      reply(
        stories.find(
          (c) => c.id === (id === "ai-coaching" ? "career-story-005" : id),
        )!,
      ),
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
  simple(
    "get_cv",
    "Read Petri Johansson’s public CV as Markdown with evidence links.",
    publicCV,
  );
  server.registerResource(
    "public-cv",
    site + "/cv.md",
    { mimeType: "text/markdown", description: "Petri Johansson’s public CV" },
    async (uri) => ({
      contents: [
        { uri: uri.href, mimeType: "text/markdown", text: publicCV.text },
      ],
    }),
  );
  server.registerTool(
    "search",
    {
      description:
        "Search public CV and portfolio by topic or phrase. Fetch a result by ID. Do not send private information.",
      inputSchema: z.strictObject({ query }),
      annotations,
    },
    async ({ query }) => {
      const ids = new Set(search(query).results.map((row) => row.id));
      const q = normalise(query);
      if (
        [
          "cv",
          "resume",
          "curriculum vitae",
          "work preferences",
          "relocation",
          "experience",
          "skills",
          "contact",
        ].includes(q.trim()) ||
        normalise(publicCV.text).includes(q)
      )
        ids.add("cv");
      return reply({
        results: documents
          .filter((d) => ids.has(d.id))
          .map(({ id, title, url }) => ({ id, title, url })),
      });
    },
  );
  server.registerTool(
    "fetch",
    {
      description:
        "Fetch a full public document by search result ID, including its citation URL.",
      inputSchema: z.strictObject({ id: z.enum(documents.map((d) => d.id)) }),
      annotations,
    },
    async ({ id }) => reply(documents.find((d) => d.id === id)!),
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
    const isCatalog = url.pathname === "/.well-known/ai-catalog.json";
    if (isCatalog || url.pathname === "/mcp/server-card") {
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        Allow: "GET, HEAD, OPTIONS",
        "Cache-Control": "public, max-age=300",
        "Content-Type": isCatalog
          ? "application/ai-catalog+json"
          : "application/mcp-server-card+json",
      };
      if (request.method === "OPTIONS")
        return new Response(null, { status: 204, headers });
      if (!["GET", "HEAD"].includes(request.method))
        return new Response(null, { status: 405, headers });
      const card = {
        ...registry,
        $schema:
          "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
        remotes: registry.remotes.map((remote) => ({
          ...remote,
          supportedProtocolVersions: ["2026-07-28", "2025-11-25"],
        })),
      };
      return new Response(
        request.method === "HEAD"
          ? null
          : JSON.stringify(isCatalog ? catalog : card),
        { headers },
      );
    }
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
