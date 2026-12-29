import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { parse } from "yaml";
import assert from "node:assert/strict";

// Pin the reviewed versions. A new or edited story requires explicit review.
const reviewed = [
  [
    "cloud-first-modernisation",
    "career-story-003",
    "dde57f7ec3104e9362a58c1c093c2c0321a77d11",
  ],
  [
    "information-protection-expansion",
    "career-story-002",
    "70ee9c788073b79cbea34223ab13bc3b5f4142ba",
  ],
];
const dir = process.argv[2];
assert(dir, "Pass the personal site src/content/work directory");
const data = [];
for (const [slug, id, revision] of reviewed) {
  const raw = (await readFile(join(dir, slug + ".md"), "utf8")).replaceAll(
    "\r\n",
    "\n",
  );
  const hash = createHash("sha1")
    .update("blob " + Buffer.byteLength(raw) + "\0")
    .update(raw)
    .digest("hex");
  assert.equal(hash, revision, "Review changed source for " + slug);
  const [, front, body] = raw.split(/^---$/m);
  const m = parse(front);
  assert(
    m.status === "approved" &&
      m.draft === false &&
      m.publicId === id &&
      m.approvedOn &&
      m.lastVerifiedOn &&
      m.disclosureScope,
  );
  data.push({
    id,
    title: m.title,
    role: m.cardRole,
    summary: m.summary,
    result: m.cardResult,
    source: "https://petrijohansson.com/work/" + slug + "/",
    verified: m.lastVerifiedOn,
    story: body.trim(),
  });
}
await writeFile(
  new URL("../src/stories.json", import.meta.url),
  JSON.stringify(data, null, 2) + "\n",
);
