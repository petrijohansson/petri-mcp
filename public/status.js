import { rpc } from "./rpc.js";
const refresh = document.querySelector("#refresh");
async function check() {
  refresh.disabled = true;
  const checks = document.querySelector("#checks");
  const feedback = document.querySelector("#feedback");
  checks.replaceChildren();
  feedback.textContent = "Checking…";
  let failed = 0;
  for (const [name, probe] of [
    [
      "Worker health",
      async () => {
        const r = await fetch("/health", {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok || (await r.json()).status !== "ok") throw Error();
        return "Available";
      },
    ],
    [
      "Tool discovery",
      async () => {
        const { data } = await rpc();
        if (!data.length) throw Error();
        return data.length + " tools";
      },
    ],
    [
      "Profile lookup",
      async () => {
        if (!(await rpc("get_profile")).data.name) throw Error();
        return "Available";
      },
    ],
  ]) {
    const row = document.createElement("div");
    row.className = "row";
    const value = document.createElement("span");
    row.append(name, value);
    checks.append(row);
    value.textContent = "Checking…";
    const start = performance.now();
    try {
      const result = await probe();
      value.textContent =
        result + " · " + Math.round(performance.now() - start) + " ms";
      value.className = "pass";
    } catch {
      failed++;
      value.textContent = "Check failed";
      value.className = "fail";
    }
  }
  feedback.textContent =
    (failed ? failed + " of 3 checks failed" : "All checks passed") +
    " · " +
    new Date().toLocaleTimeString();
  refresh.disabled = false;
}
refresh.addEventListener("click", check);
check();
