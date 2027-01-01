import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const script = (await readFile("scripts/docs-analytics.js", "utf8")).replace(
  /^import .*?;/,
  "",
);
const base = "https://mcp.petrijohansson.com";
function visit(url) {
  const calls = [];
  let config;
  runInNewContext(script, {
    location: new URL(url),
    PUBLIC_POSTHOG_PROJECT_TOKEN: "phc_test",
    posthog: {
      init(_, options) {
        config = options;
      },
      capture(event) {
        calls.push(event);
      },
    },
  });
  return { calls, config };
}
test("only production docs send one cookieless page view", () => {
  const { calls, config } = visit(base + "/docs?q=private#example");
  assert.deepEqual(calls, ["$pageview"]);
  assert.equal(config.cookieless_mode, "always");
  assert.equal(config.person_profiles, "never");
  assert.equal(config.capture_pageview, false);
  assert.equal(config.autocapture, false);
  assert.equal(config.disable_session_recording, true);
  assert.equal(config.before_send({ event: "other" }), null);
  const event = config.before_send({
    event: "$pageview",
    properties: {
      $raw_user_agent: "browser",
      $referrer: "private",
      $current_url: "private",
      extra: "private",
    },
  });
  assert.equal(event.properties.$current_url, base + "/docs");
  assert.equal(event.properties.$raw_user_agent, "browser");
  assert.doesNotMatch(JSON.stringify(event), /private/);
  for (const url of [
    "http://localhost:8787/docs",
    base + "/mcp",
    base + "/playground",
    base + "/status",
    base + "/changelog",
    base + "/",
  ])
    assert.equal(visit(url).config, undefined);
});
