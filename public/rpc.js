// The portfolio tools return one JSON result per call. No server subscriptions.
const version = "2026-07-28";
let sequence = 0;
export async function rpc(name, args = {}) {
  const method = name ? "tools/call" : "tools/list";
  const id = ++sequence;
  const payload = {
    jsonrpc: "2.0",
    id,
    method,
    params: {
      ...(name ? { name, arguments: args } : {}),
      _meta: {
        "io.modelcontextprotocol/protocolVersion": version,
        "io.modelcontextprotocol/clientInfo": {
          name: "petri-portfolio",
          version: "0.7.1",
        },
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    },
  };
  const start = performance.now();
  const response = await fetch("/mcp", {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "Mcp-Protocol-Version": version,
      "Mcp-Method": method,
      ...(name ? { "Mcp-Name": name } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (response.status === 429)
    throw Error("Too many requests. Try again in a minute.");
  if (!response.ok)
    throw Error("The server returned HTTP " + response.status + ". Try again.");
  const json = await response.json();
  if (json.id !== id || json.error || json.result?.isError || !json.result)
    throw Error("The call failed. Check the inputs and try again.");
  const data = name ? json.result.structuredContent : json.result.tools;
  if (!data) throw Error("The response format has changed. Refresh the page.");
  return { data, payload, json, ms: Math.round(performance.now() - start) };
}
