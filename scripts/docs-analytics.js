import posthog from "posthog-js/dist/module.slim.no-external";

const origin = "https://mcp.petrijohansson.com";
if (
  PUBLIC_POSTHOG_PROJECT_TOKEN &&
  location.origin === origin &&
  location.pathname === "/docs"
) {
  posthog.init(PUBLIC_POSTHOG_PROJECT_TOKEN, {
    api_host: "https://eu.i.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "never",
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    advanced_disable_decide: true,
    advanced_disable_flags: true,
    request_batching: false,
    before_send(event) {
      if (event?.event !== "$pageview") return null;
      const props = event.properties;
      // Do not forward query strings, anchors, referrers or SDK enrichment.
      event.properties = {
        token: props.token,
        distinct_id: props.distinct_id,
        $cookieless_mode: props.$cookieless_mode,
        $process_person_profile: false,
        $lib: props.$lib,
        $lib_version: props.$lib_version,
        $current_url: origin + "/docs",
        $host: "mcp.petrijohansson.com",
        $pathname: "/docs",
        $raw_user_agent: props.$raw_user_agent,
      };
      return event;
    },
  });
  posthog.capture("$pageview");
}
