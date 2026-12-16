// Real LLM client. Tests inject a mock instead.
module.exports = function makeLLM() {
  const Anthropic = require("@anthropic-ai/sdk");
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  const client = new Anthropic();
  // Haiku 5.5: cheapest current model. It thinks by default, and thinking counts toward max_tokens,
  // so leave room for the JSON answer after the thinking.
  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
  return async (system, user) => {
    const r = await client.messages.create({ model, max_tokens: 16000, system, messages: [{ role: "user", content: user }] });
    return r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  };
};
