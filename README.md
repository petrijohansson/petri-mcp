# Petri Johansson · portfolio MCP

A read-only MCP server for exploring my professional background. Ask for examples of a specific skill, check the outcome and open the original case study. The same calls power the browser playground.

- [Connection guide](https://mcp.petrijohansson.com/docs) · [Playground](https://mcp.petrijohansson.com/playground) · [Status](https://mcp.petrijohansson.com/status)
- Streamable HTTP endpoint · `https://mcp.petrijohansson.com/mcp` · No authentication
- Example query · “Which projects did Petri deliver, and where did he own the technical sales decision? Link each source.”

This Cloudflare Worker runs independently of the main website. The root redirects to the connection guide at /docs. Browser visits to /mcp requesting HTML also redirect there. Protocol probes and event-stream GETs receive 405. POST /mcp serves read-only tools over Streamable HTTP. GET /health reports Worker availability. Redirects use 302 with no caching and drop query strings so the root can become a standalone homepage later.

## Run locally

Use Node 24.24 or newer with npm. Run `npm ci`, then `npm run check` for type checks, MCP client tests and a Wrangler dry run. Run `npm run dev` and open the local address printed by Wrangler. Use a locally running MCP client for a loopback URL. Remote clients need a reachable HTTPS endpoint.

To exercise the local runtime, run `TEST_ENDPOINT=http://127.0.0.1:8787/mcp npm test` from another terminal on POSIX, adjusting the port as needed. Tests accept local endpoints only. The rate-limit rejection test uses a mock binding.

## What the server knows

Six case studies come from the published Work pages, in website order. Four additional examples in src/cases.json link to matching sections in the guide. The portfolio server links to this repository. The legacy ai-coaching ID resolves to career-story-005. To rebuild, run `npm run refresh -- /path/to/apps/personal/src/content/work` from this folder. Changed revisions stop the export. Review publication status, scope and all public fields before updating a revision in scripts/refresh.mjs. Remove any withdrawn story from the snapshot, skills and tests before release. Refresh from the current site before each deployment. Profile and contact are manually curated from the public profile and contact pages.

Search matches curated topic aliases and keywords in each published title, summary and story. Queries are case-insensitive. Broad terms such as AI expand to the related case studies. The project entry uses curated aliases and public fields, and leaves the anecdote about unsuccessful searches out of keyword matching. Each role topic returns source candidates with the original topic echoed back. A match does not establish a qualification. An empty result means no match here and includes suggested topics. The Microsoft story covers a technical decision, not a deployment. The financial value cited in that story applies to the wider portfolio. Work preferences include relocation destinations in preference order. The public CV and work preferences list Finland as the country and omit the city. No private career records, model calls, database, submitted text logging or job description storage are required.

## Guide analytics

Only the production /docs page sends a cookieless PostHog EU page view.
Filter by $host = mcp.petrijohansson.com and $pathname = /docs.
No raw referrer, query, fragment, MCP input, click or session recording is sent.
The guide's CSP allows EU ingestion, with scripts still restricted to self.
Other pages keep the original policy.

Set PUBLIC_POSTHOG_PROJECT_TOKEN to the portfolio's public phc_ project
token in the production build environment before merging. Never use a personal
API key. npm run deploy fails before publishing if the token is missing.
Local checks work without it. The generated browser bundle is ignored by Git.
Use npm run deploy to build the bundle before publishing.

## Deployment

The production configuration targets the independent Worker `petri-mcp` and only the custom domain `mcp.petrijohansson.com`. It disables workers.dev, preview URLs and Worker observability. No API keys or application secrets are required at runtime. The npm package is private to prevent accidental registry publication.

Use Node 24.24 or newer. After `npm ci`, run `npm run deploy` in an authenticated environment with access to the intended zone. Check for an existing hostname or Worker and a conflicting rate limit namespace before the first deployment. Never override an unrelated resource. For Workers Builds use the repository root, `main` only and the same deploy command. Once DNS and TLS are ready, `npm run smoke` checks the production site, tool discovery and a read-only call. Roll back to a known good Worker version or detach the new custom domain for a first-release rollback.

The Worker limits MCP requests to 120 per minute per connecting IP per location. Shared clients can share this allowance. Request bodies are capped at 16 KiB. Server clients may omit Origin. Browser origins are restricted to this host and the main website with no cross-origin read permissions.

## Browser portal · 0.7.2

- `/playground` calls tools/list and search_projects when opened. Visitors can run all twelve tools, follow results to full case studies, inspect JSON-RPC bodies and open the original public sources. The browser sends the entered topics to the same Worker. No LLM, account or third-party analytics are involved.
- `/status` measures Worker health, tool discovery and a sample profile call on demand. These are point-in-time checks from the browser. The app stores no uptime history.
- `/changelog` tracks prototype changes. Keep this page and the server and browser versions in sync.

The small browser client targets the JSON responses of this specific server using the 2026-07-28 protocol. It does not implement subscriptions or arbitrary third-party servers. Test all three pages against the local runtime using the TEST_ENDPOINT command above.

## Discovery

The AI Catalog at /.well-known/ai-catalog.json points to /mcp/server-card. The card shares metadata with server.json. Standard search and fetch cover the public CV and case studies. get_cv and resources/read serve the same Markdown. Refresh src/cv.json only from the public CV export.
