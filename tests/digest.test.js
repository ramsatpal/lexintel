const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { generateDigest, istNow } = require("../pipeline/digest");

const MD = (n) => `# Daily Research Intelligence Digest — Thursday, 17 December 2026 (Morning)
## Part 1: Investigative News Intelligence
### Lead Story
What Happened: the court ruled ([LiveLaw report](https://www.livelaw.in/top-stories/ruling-123?utm_source=x)).
Invented claim ([Made-up source](https://fake.example/never-returned)).
## Part 2: Academic Research & Publication Intelligence
\`NEW TODAY\` \`HIGH PRIORITY\` Call ([Springer CFP](https://link.springer.com/collections/abc)) edition ${n}
${"Analysis text. ".repeat(150)}`;

function fakeClient(script) {
  const calls = [];
  return {
    calls,
    messages: { stream(req) { calls.push(JSON.parse(JSON.stringify(req))); const m = script[calls.length - 1]; return { finalMessage: async () => { if (m instanceof Error) throw m; return m; } }; } },
  };
}
const searchResult = { type: "web_search_tool_result", tool_use_id: "s1", content: [{ type: "web_search_result", url: "https://www.livelaw.in/top-stories/ruling-123", title: "Ruling" }] };
const codeResult = { type: "bash_code_execution_tool_result", tool_use_id: "c1", content: { stdout: "found https://link.springer.com/collections/abc." } };
const usage = { input_tokens: 1000, output_tokens: 500, server_tool_use: { web_search_requests: 3, web_fetch_requests: 1 } };

test("digest: resumes paused turns, keeps only verified links, drops narration, keeps history", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lexdigest-"));
  const out = path.join(dir, "digest.json");
  const now = new Date("2026-12-16T23:31:00Z"); // 05:01 IST on 17 Dec
  assert.deepStrictEqual(istNow(now).date, "2026-12-17");
  assert.strictEqual(istNow(now).edition, "Morning");

  const c1 = fakeClient([
    { stop_reason: "pause_turn", container: { id: "cont_1" }, usage, content: [{ type: "server_tool_use", id: "s1", name: "web_search", input: { query: "x" } }, searchResult] },
    { stop_reason: "end_turn", usage, content: [codeResult, { type: "text", text: "I'll search now...\n" }, { type: "text", text: MD(1) }] },
  ]);
  const ed = await generateDigest({ client: c1, now, outPath: out, log: () => {} });
  assert.strictEqual(c1.calls.length, 2, "paused turn must be resumed");
  assert.strictEqual(c1.calls[1].container, "cont_1", "container id must be passed on resume");
  assert.strictEqual(c1.calls[1].messages.at(-1).role, "assistant");
  assert.ok(c1.calls[0].system.includes("Thursday, 17 December 2026"));
  assert.ok(c1.calls[0].system.includes("Morning edition"));
  assert.ok(c1.calls[0].system.includes("no previous edition"));
  assert.ok(c1.calls[0].tools.some((t) => t.type === "web_search_20260318" && t.max_uses > 0));
  assert.strictEqual(c1.calls[0].model, "claude-haiku-5-5");
  assert.ok(ed.markdown.startsWith("# Daily Research Intelligence Digest"), "narration before the title is dropped");
  assert.ok(ed.markdown.includes("[LiveLaw report](https://www.livelaw.in/top-stories/ruling-123?utm_source=x)"), "link from search results kept");
  assert.ok(ed.markdown.includes("[Springer CFP](https://link.springer.com/collections/abc)"), "link seen in tool output kept");
  assert.ok(!ed.markdown.includes("fake.example"), "unretrieved link removed");
  assert.ok(ed.markdown.includes("Made-up source *(link not verified)*"));
  assert.deepStrictEqual([ed.links.verified, ed.links.unverified], [2, 1]);
  assert.strictEqual(ed.usage.web_search_requests, 6);

  // Evening edition: previous edition passed for continuity, history kept newest first.
  const c2 = fakeClient([{ stop_reason: "end_turn", usage, content: [searchResult, { type: "text", text: MD(2) }] }]);
  await generateDigest({ client: c2, now: new Date("2026-12-17T11:31:00Z"), outPath: out, log: () => {} });
  assert.ok(c2.calls[0].system.includes("<previous_edition>") && c2.calls[0].system.includes("edition 1"));
  let saved = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.deepStrictEqual(saved.editions.map((e) => e.id), ["2026-12-17-evening", "2026-12-17-morning"]);

  // Failures never overwrite the last good digest.
  const before = fs.readFileSync(out, "utf8");
  for (const bad of [
    [new Error("credit balance too low")],
    [{ stop_reason: "end_turn", usage, content: [{ type: "text", text: "Sorry, I could not do that." }] }],
    [{ stop_reason: "refusal", usage, content: [] }],
    [{ stop_reason: "end_turn", usage, content: [{ type: "text", text: "# Daily Research Intelligence Digest\nshort" }] }],
  ]) {
    await assert.rejects(generateDigest({ client: fakeClient(bad), now, outPath: out, log: () => {} }));
    assert.strictEqual(fs.readFileSync(out, "utf8"), before);
  }
  // History is capped.
  for (let i = 0; i < 8; i++) await generateDigest({ client: fakeClient([{ stop_reason: "end_turn", usage, content: [{ type: "text", text: MD(i) }] }]), now: new Date(Date.UTC(2026, 11, 20 + i, 0, 0)), outPath: out, log: () => {} });
  saved = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.strictEqual(saved.editions.length, 6);
});

test("system prompt reserves half the search budget for Part 2, done first", () => {
  const { systemPrompt } = require("../pipeline/digest");
  const p = systemPrompt("BRIEF", { date: "2026-12-17", edition: "Evening", previous: null, maxSearches: 20 });
  assert.match(p, /you have 20 web searches/);
  assert.match(p, /Part 2 academic research FIRST, using about 10 searches/);
});

test("cost controls: prompt caching on every request, medium effort, 6 fetches, trimmed previous edition", () => {
  const { systemPrompt } = require("../pipeline/digest");
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "pipeline", "digest.js"), "utf8");
  assert.match(src, /cache_control: \{ type: "ephemeral" \}/);
  assert.match(src, /DIGEST_EFFORT \|\| "medium"/);
  assert.match(src, /DIGEST_MAX_FETCHES \|\| 6/);
  const long = "HEAD-SECTION " + "x".repeat(30000) + " TRACKER-AT-END";
  const p = systemPrompt("B", { date: "2026-12-17", edition: "Morning", previous: { edition: "Evening", date_ist: "2026-12-16", markdown: long } });
  assert.ok(p.includes("TRACKER-AT-END"), "keeps the end (tracker, deadlines)");
  assert.ok(!p.includes("HEAD-SECTION"), "drops the start");
  assert.ok(p.length < 16000);
});
