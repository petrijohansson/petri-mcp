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
      "The catalog now has twelve read-only tools. Live checks on 29 December 2026 covered the original nine.",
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
      "The public server passed live checks for the original nine tools on 29 December 2026. The catalog now has twelve read-only tools. A follow-up search exposed a problem. A question about introducing AI to employees matched a cloud migration because I had trained users on SharePoint and OneDrive. That prompted a regression test for unsupported claims.",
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
      "AI deployment strategist",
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
    label: "Custom ERP modules",
    terms: ["ERP development", "custom ERP modules", "ERP modules"],
    id: "erp-delivery",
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
      "forward deployed engineer",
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
const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "to",
  "in",
  "for",
  "on",
  "with",
  "by",
  "at",
  "from",
  "as",
  "is",
]);
const EXAMPLE_TOPICS = [
  "AI deployment",
  "Python",
  "CIO",
  "MCP",
  "cost savings",
  "change management",
];
function tokens(q: string) {
  return normalise(q)
    .trim()
    .split(/\s+/)
    .filter((token) => token && !STOPWORDS.has(token));
}
function expandQueries(query: string) {
  const n = normalise(query).trim();
  const queries = [query];
  if (n === "artificial intelligence") queries.push("AI");
  if (n === "rest api" || n === "rest apis") queries.push("REST APIs");
  return queries;
}
function hasToken(field: string, token: string) {
  return normalise(field).includes(" " + token + " ");
}
function searchable(card: (typeof cards)[number], index: number) {
  const skillText = skills
    .filter((s) => s.id === card.id)
    .flatMap((s) => [s.label, ...s.terms])
    .join(" ");
  // The portfolio story recounts unsuccessful searches, so it is matched by
  // curated fields and aliases rather than that anecdote.
  const story = card.id === "portfolio-mcp" ? "" : stories[index].story;
  return {
    title: card.title,
    summary: card.summary,
    role: card.role,
    result: card.result,
    story,
    skills: skillText,
    all: [
      card.title,
      card.role,
      card.summary,
      card.result,
      story,
      skillText,
    ].join(" "),
  };
}
function scoreQuery(
  card: (typeof cards)[number],
  index: number,
  query: string,
) {
  const q = normalise(query);
  const toks = tokens(query);
  const fields = searchable(card, index);
  const alias = skills.filter(
    (s) =>
      s.id === card.id && [s.label, ...s.terms].some((t) => q === normalise(t)),
  );
  let score = alias.length ? 1000 + alias.length : 0;
  const phrase = q.trim().length >= 2;
  if (phrase && normalise(fields.title).includes(q)) score += 80;
  if (phrase && normalise(fields.summary).includes(q)) score += 50;
  if (
    phrase &&
    (normalise(fields.role).includes(q) || normalise(fields.result).includes(q))
  )
    score += 30;
  if (phrase && fields.story && normalise(fields.story).includes(q))
    score += 15;
  if (phrase && normalise(fields.skills).includes(q)) score += 40;
  let covered = 0;
  let contentCovered = 0;
  for (const token of toks) {
    let hit = false;
    let contentHit = false;
    if (hasToken(fields.title, token)) {
      score += 12;
      hit = true;
      contentHit = true;
    }
    if (hasToken(fields.summary, token)) {
      score += 8;
      hit = true;
      contentHit = true;
    }
    if (hasToken(fields.role, token) || hasToken(fields.result, token)) {
      score += 5;
      hit = true;
      contentHit = true;
    }
    if (fields.story && hasToken(fields.story, token)) {
      score += 2;
      hit = true;
      contentHit = true;
    }
    if (hasToken(fields.skills, token)) {
      score += 6;
      hit = true;
    }
    if (hit) covered++;
    if (contentHit) contentCovered++;
  }
  // Skill aliases stay exact. A multi-word query must also land in the
  // published story, so a skill tag cannot combine with an unrelated mention.
  const keywordHit =
    toks.length === 1
      ? covered === 1
      : toks.length > 1 && contentCovered === toks.length;
  const phraseHit = phrase && normalise(fields.all).includes(q);
  if (!alias.length && !phraseHit && !keywordHit) return null;
  return { score, matches: alias.map((s) => s.label) };
}
function emptySearch() {
  return {
    results: [] as typeof cards,
    scope:
      "No match in the published case studies. This does not establish a lack of experience.",
    suggestions: {
      hint: "Call search_projects with no query to list all published projects, or try one of the example topics.",
      listAllProjects: true,
      exampleTopics: EXAMPLE_TOPICS,
    },
  };
}
function search(query: string) {
  const variants = expandQueries(query);
  const ranked = cards
    .flatMap((card, index) => {
      let best: { score: number; matches: string[] } | null = null;
      for (const variant of variants) {
        const hit = scoreQuery(card, index, variant);
        if (hit && (!best || hit.score > best.score)) best = hit;
      }
      return best ? [{ card, index, ...best }] : [];
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);
  if (!ranked.length) return emptySearch();
  return {
    results: ranked.map(({ card, matches }) => ({ ...card, matches })),
    scope:
      "Keyword and topic matches. Verify each claim against the linked story.",
  };
}
function cvMatches(query: string) {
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
    ].includes(q.trim())
  )
    return true;
  return expandQueries(query).some((variant) => {
    const phrase = normalise(variant);
    if (phrase.trim().length >= 2 && normalise(publicCV.text).includes(phrase))
      return true;
    const toks = tokens(variant);
    return (
      toks.length > 0 && toks.every((token) => hasToken(publicCV.text, token))
    );
  });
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
  .regex(/[A-Za-z0-9]/)
  .describe(
    "Short public topic or keywords, such as AI, Python or CIO. Case does not matter. Do not send private information.",
  );
const projectId = z
  .enum([...cards.map((c) => c.id), "ai-coaching"])
  .describe(
    "Project ID returned by search_projects or search_evidence. The legacy ID ai-coaching opens the coaching story.",
  );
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
const documentId = z
  .enum(documents.map((d) => d.id))
  .describe("Document ID returned by search, including cv for the public CV.");
const cardSchema = z.object({
  id: z.string(),
  title: z.string(),
  role: z.string(),
  summary: z.string(),
  result: z.string(),
  source: z.string(),
  verified: z.string(),
  matches: z.array(z.string()).optional(),
});
const suggestionsSchema = z.object({
  hint: z.string(),
  listAllProjects: z.boolean(),
  exampleTopics: z.array(z.string()),
});
const searchResultSchema = z.object({
  results: z.array(cardSchema),
  scope: z.string().optional(),
  suggestions: suggestionsSchema.optional(),
});
const documentSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  text: z.string(),
});
const instructions = [
  "Read-only portfolio for Petri Johansson. Send short public topics only.",
  "Start with get_profile or get_cv for the current role and overview.",
  "Use get_experience for the selected history cards, or search_projects with no query to list the same 11 projects.",
  "Filter projects with search_projects or search_evidence, then call get_case_study with a returned ID.",
  "search_projects and search_evidence return the same case-study matches when both are given a query. search_projects can also list every project.",
  "Use find_role_evidence for up to ten short skill topics. It does not score fit.",
  "Use search to find CV and project documents, then fetch with a returned ID.",
  "An empty search is not proof of missing experience. Follow the suggestions, list all projects, or try another topic.",
].join(" ");
function build() {
  const server = new McpServer(
    {
      name: "petri-johansson",
      version: registry.version,
      websiteUrl: registry.websiteUrl,
      description: registry.description,
    },
    {
      instructions,
      capabilities: {
        tools: { listChanged: false },
        resources: { listChanged: false },
      },
    },
  );
  function simple(
    name: string,
    title: string,
    description: string,
    data: Record<string, unknown>,
    outputSchema: z.ZodType,
  ) {
    server.registerTool(
      name,
      { title, description, inputSchema: empty, outputSchema, annotations },
      async () => reply(data),
    );
  }
  simple(
    "get_profile",
    "Professional profile",
    "Public professional profile, current role and focus. Use get_cv for the full CV and get_experience for selected project history.",
    {
      name: "Petri Johansson",
      currentRole: "IT Lead",
      employer: "Tamturbo",
      focus: "AI deployment, agent development, training and adoption",
      primaryRoles: cv.preferences.primaryRoles,
      otherRoles: cv.preferences.otherRoles,
      currentLocation: "Finland",
      internationalRelocation: cv.preferences.internationalRelocation,
      background:
        "IT Lead at Tamturbo. Previously a Microsoft Technical Specialist. Hands-on IT leadership at an international industrial company.",
      github: "https://github.com/petrijohansson",
      cv: publicCV.url,
      publicProject: "https://github.com/petrijohansson/petri-mcp",
      source: site + "/profile/",
    },
    z.object({
      name: z.string(),
      currentRole: z.string(),
      employer: z.string(),
      focus: z.string(),
      primaryRoles: z.array(z.string()),
      otherRoles: z.array(z.string()),
      currentLocation: z.string(),
      internationalRelocation: z.boolean(),
      background: z.string(),
      github: z.string(),
      cv: z.string(),
      publicProject: z.string(),
      source: z.string(),
    }),
  );
  simple(
    "get_experience",
    "Work experience",
    "Selected responsibilities and outcomes. This is a partial history of the same 11 published projects returned by search_projects with no query. Use search_projects or search_evidence to filter by topic, then get_case_study for the full story.",
    { experience: cards, source: site + "/profile/" },
    z.object({
      experience: z.array(cardSchema),
      source: z.string(),
    }),
  );
  simple(
    "get_skills",
    "Skills and evidence",
    "Skills linked to published examples. Use get_cv for additional skills, including multi-agent orchestration and AI-assisted security testing and remediation. No proficiency scores. Follow a skill ID with get_case_study.",
    {
      skills: skills.map(({ label, id }) => ({
        label,
        id,
        source: cards.find((c) => c.id === id)!.source,
      })),
    },
    z.object({
      skills: z.array(
        z.object({
          label: z.string(),
          id: z.string(),
          source: z.string(),
        }),
      ),
    }),
  );
  simple(
    "get_contact_info",
    "Contact details",
    "Public professional contact details.",
    {
      email: "hello@petrijohansson.com",
      linkedin: "https://www.linkedin.com/in/petri-johansson/",
      source: site + "/hello/",
    },
    z.object({
      email: z.string(),
      linkedin: z.string(),
      source: z.string(),
    }),
  );
  simple(
    "get_work_preferences",
    "Work preferences",
    "Check which work preferences have been made public.",
    {
      publishedPreferences: cv.preferences.preferredLocations,
      currentLocation: "Finland",
      ...cv.preferences,
      note: "AI Deployment Strategist and AI Deployment Manager are equal priorities. Also interested in Forward Deployed Engineer roles. Locations are in preference order. Ask Petri directly about availability and work authorization.",
      source: publicCV.url,
    },
    z.object({
      publishedPreferences: z.array(z.string()),
      currentLocation: z.string(),
      internationalRelocation: z.boolean(),
      preferredLocations: z.array(z.string()),
      interests: z.array(z.string()),
      otherRoles: z.array(z.string()),
      primaryRoles: z.array(z.string()),
      workplaceTypes: z.array(z.string()),
      note: z.string(),
      source: z.string(),
    }),
  );
  server.registerTool(
    "search_projects",
    {
      title: "Search projects",
      description:
        "List all published projects or filter by keywords such as AI, Python or CIO. Omit query to list every project. When a query is given, the matches are the same as search_evidence. Follow up with get_case_study using a returned ID. get_experience returns the same unfiltered cards as a history list.",
      inputSchema: z.strictObject({
        query: query
          .optional()
          .describe(
            "Optional topic or keywords. Omit to list all published projects.",
          ),
      }),
      outputSchema: searchResultSchema,
      annotations,
    },
    async ({ query }) => reply(query ? search(query) : { results: cards }),
  );
  server.registerTool(
    "search_evidence",
    {
      title: "Search case-study evidence",
      description:
        "Search public case studies by topic or keywords. A query is required. Results match search_projects with the same query. Follow up with get_case_study using a returned ID.",
      inputSchema: z.strictObject({ query }),
      outputSchema: searchResultSchema,
      annotations,
    },
    async ({ query }) => reply(search(query)),
  );
  server.registerTool(
    "get_case_study",
    {
      title: "Read a case study",
      description:
        "Read the published account, role, outcome and source for an ID returned by search_projects, search_evidence or get_experience.",
      inputSchema: z.strictObject({ id: projectId }),
      outputSchema: cardSchema.extend({ story: z.string() }),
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
      title: "Find role evidence",
      description:
        "Map up to ten short skill topics to candidate sources. Extract topics locally. Never send a job description, names or private data. This does not score fit. Each result echoes the topic. Follow up with get_case_study using a returned ID.",
      inputSchema: z.strictObject({
        topics: z
          .array(query.max(70))
          .min(1)
          .max(10)
          .describe(
            "One to ten short public skill topics, each up to 70 characters.",
          ),
      }),
      outputSchema: z.object({
        byTopic: z.array(
          searchResultSchema.extend({
            index: z.number(),
            topic: z.string(),
          }),
        ),
      }),
      annotations,
    },
    async ({ topics }) =>
      reply({
        byTopic: topics.map((topic, index) => ({
          index,
          topic,
          ...search(topic),
        })),
      }),
  );
  server.registerTool(
    "get_cv",
    {
      title: "Read CV",
      description:
        "Read Petri Johansson’s public CV as Markdown with evidence links. The same Markdown is available from fetch with ID cv.",
      inputSchema: empty,
      outputSchema: documentSchema,
      annotations,
    },
    async () => ({
      structuredContent: publicCV,
      content: [{ type: "text" as const, text: publicCV.text }],
    }),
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
      title: "Search documents",
      description:
        "Search the public CV and case studies by topic or keywords. Follow up with fetch using a returned ID. Do not send private information.",
      inputSchema: z.strictObject({ query }),
      outputSchema: z.object({
        results: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            url: z.string(),
          }),
        ),
        suggestions: suggestionsSchema.optional(),
      }),
      annotations,
    },
    async ({ query }) => {
      const hits = search(query);
      const ranked = hits.results
        .map((row) => documents.find((d) => d.id === row.id)!)
        .filter(Boolean);
      const results = [...(cvMatches(query) ? [publicCV] : []), ...ranked].map(
        ({ id, title, url }) => ({ id, title, url }),
      );
      return reply(
        results.length
          ? { results }
          : {
              results,
              suggestions: {
                hint: "Call search_projects with no query to list all published projects, try get_cv, or use one of the example topics.",
                listAllProjects: true,
                exampleTopics: EXAMPLE_TOPICS,
              },
            },
      );
    },
  );
  server.registerTool(
    "fetch",
    {
      title: "Fetch document",
      description:
        "Fetch a full public document by search result ID, including its citation URL. Use cv for the public CV.",
      inputSchema: z.strictObject({ id: documentId }),
      outputSchema: documentSchema,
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
