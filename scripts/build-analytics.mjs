import { build } from "esbuild";

const token = process.env.PUBLIC_POSTHOG_PROJECT_TOKEN;
if (token && !/^phc_[a-zA-Z0-9]+$/.test(token))
  throw new Error("Expected a public PostHog project token.");
if (!token && process.argv.includes("--production"))
  throw new Error("Set PUBLIC_POSTHOG_PROJECT_TOKEN before deployment.");

await build({
  entryPoints: ["scripts/docs-analytics.js"],
  bundle: true,
  minify: true,
  outfile: "public/docs-analytics.js",
  define: { PUBLIC_POSTHOG_PROJECT_TOKEN: JSON.stringify(token || "") },
});
