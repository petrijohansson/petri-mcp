import { rpc } from "./rpc.js";
const $ = (id) => document.getElementById(id);
const select = $("tool"),
  results = $("results"),
  fields = $("fields"),
  feedback = $("feedback");
const fieldset = document.querySelector("fieldset");
let tools = [];
function element(type, text = "") {
  const e = document.createElement(type);
  e.textContent = text;
  return e;
}
function link(text, url) {
  const a = element("a", text);
  const target = new URL(url);
  if (
    ["https://petrijohansson.com", "https://www.linkedin.com"].includes(
      target.origin,
    ) ||
    target.href === "https://github.com/petrijohansson/petri-mcp" ||
    (target.origin === "https://mcp.petrijohansson.com" &&
      target.pathname === "/docs")
  )
    a.href = target.href;
  return a;
}
function clear() {
  results.replaceChildren();
  $("protocol").hidden = true;
  $("protocol").open = false;
  $("request").textContent =
    $("response").textContent =
    feedback.textContent =
      "";
}
function configure() {
  clear();
  const tool = tools.find((t) => t.name === select.value);
  $("description").textContent = tool.description;
  fields.replaceChildren();
  const props = tool.inputSchema.properties;
  if (!props.id && !props.topics && !props.query) return;
  const label = element("label");
  label.htmlFor = "args";
  const input = element(props.id ? "select" : "input");
  input.id = "args";
  fields.append(label, input);
  if (props.id) {
    label.textContent = "Document ID";
    for (const id of props.id.enum) input.add(new Option(id, id));
  } else {
    label.textContent = props.topics
      ? "Topics, separated by commas"
      : select.value === "search_projects"
        ? "Filter by topic (optional)"
        : "Topic or phrase";
    input.maxLength = props.topics ? 709 : 180;
    input.required = select.value !== "search_projects";
    input.value = props.topics
      ? "AI deployment, Python, sales enablement"
      : input.required
        ? "AI deployment"
        : "";
    input.placeholder = "All published projects";
    const hint = element(
      "p",
      props.topics
        ? "Up to 10 topics, 70 characters each. Use public keywords only."
        : "Try “CIO” or “cost savings”. Use public keywords only.",
    );
    hint.className = "small";
    hint.id = "hint";
    input.setAttribute("aria-describedby", hint.id);
    fields.append(hint);
  }
}
function args() {
  const input = $("args");
  if (!input) return {};
  const value = input.value.trim();
  if (["fetch", "get_case_study"].includes(select.value)) return { id: value };
  if (!value && select.value === "search_projects") return {};
  if (select.value === "find_role_evidence") {
    const topics = value.split(",").map((t) => t.trim());
    if (
      topics.length > 10 ||
      topics.some((t) => t.length > 70 || !/[a-z0-9]/i.test(t))
    )
      throw Error("Use 1–10 comma-separated topics of 1–70 characters each.");
    return { topics };
  }
  if (!/[a-z0-9]/i.test(value))
    throw Error("Enter a topic with letters or numbers.");
  return { query: value };
}
function story(item) {
  const card = element("article");
  const tag = element("p", item.id + " · Verified " + item.verified);
  tag.className = "label";
  card.append(
    tag,
    element("h3", item.title),
    element("p", item.summary),
    element("strong", item.result),
  );
  if (item.story) {
    for (const line of item.story.split(/\n\n/)) {
      if (line.startsWith("## ")) card.append(element("h4", line.slice(3)));
      else if (line.startsWith("- ")) {
        const list = element("ul");
        for (const entry of line.slice(2).split(/\n- /))
          list.append(element("li", entry));
        card.append(list);
      } else card.append(element("p", line));
    }
  }
  const actions = element("div");
  actions.className = "actions";
  if (!item.story) {
    const open = element("button", "Read case study");
    open.addEventListener("click", () => {
      select.value = "get_case_study";
      configure();
      $("args").value = item.id;
      select.focus();
      run();
    });
    actions.append(open);
  }
  actions.append(link("Original story ↗", item.source));
  card.append(actions);
  results.append(card);
}
function render(data, params) {
  if (data.text) {
    const article = element("article");
    article.append(element("h2", data.title), link("View source", data.url));
    for (const line of data.text.split("\n\n"))
      article.append(element("p", line));
    results.append(article);
    return;
  }
  if (select.value === "search") {
    for (const row of data.results)
      results.append(link(row.title, row.url), element("br"));
    if (!data.results.length)
      results.append(
        element("p", data.suggestions?.hint || "No published match."),
      );
    return;
  }
  if (data.preferredLocations)
    results.append(
      element("p", data.preferredLocations.join(" → ")),
      element("p", data.interests.join(", ")),
      element("p", data.workplaceTypes.join(", ")),
    );
  if (data.story) return story(data);
  if (data.byTopic) {
    results.append(
      element(
        "p",
        "Topic matches suggest sources to review. A missing match only reflects the published collection.",
      ),
    );
    for (const entry of data.byTopic) {
      results.append(element("h2", entry.topic || params.topics[entry.index]));
      for (const row of entry.results) story(row);
      if (!entry.results.length)
        results.append(
          element("p", entry.suggestions?.hint || "No published match."),
        );
    }
  } else if (data.results || data.experience) {
    for (const row of data.results ?? data.experience) story(row);
    if (data.scope) results.append(element("p", data.scope));
    if (data.suggestions?.hint)
      results.append(element("p", data.suggestions.hint));
  } else if (data.skills) {
    for (const skill of data.skills) {
      const row = element("div");
      row.className = "row";
      row.append(skill.label, link("View evidence ↗", skill.source));
      results.append(row);
    }
  } else {
    const box = element("article");
    for (const text of [
      data.name,
      data.focus,
      data.background,
      data.email,
      data.note,
    ])
      if (text) box.append(element("p", text));
    if (data.linkedin)
      box.append(link("LinkedIn ↗", data.linkedin), element("br"));
    box.append(link("View source ↗", data.source));
    results.append(box);
  }
}
async function run() {
  clear();
  try {
    const params = args();
    fieldset.disabled = true;
    feedback.textContent = "Running " + select.value + "…";
    const { data, payload, json, ms } = await rpc(select.value, params);
    render(data, params);
    feedback.textContent = select.value + " · " + ms + " ms";
    $("request").textContent = JSON.stringify(payload, null, 2);
    $("response").textContent = JSON.stringify(json, null, 2);
    $("protocol").hidden = false;
  } catch (e) {
    feedback.textContent = e.message || "Unable to run this tool. Try again.";
  } finally {
    fieldset.disabled = false;
  }
}
async function discover() {
  $("retry").hidden = true;
  feedback.textContent = "Discovering tools…";
  try {
    tools = (await rpc()).data;
    select.replaceChildren();
    for (const tool of tools)
      select.add(new Option(tool.title || tool.name, tool.name));
    select.value = "search_projects";
    configure();
    await run();
  } catch {
    feedback.textContent =
      "Tool discovery failed. Check the server status and retry.";
    $("retry").hidden = false;
  }
}
$("retry").addEventListener("click", discover);
select.addEventListener("change", configure);
$("panel").addEventListener("submit", (event) => {
  event.preventDefault();
  run();
});
discover();
