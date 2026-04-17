const { getGroqClient } = require("./groqClient");

const SYSTEM_PROMPT =
  "You are a placement preparation assistant for a 2nd year CSE student in India preparing for on-campus placements. Help with DSA, full-stack dev, AI/ML basics, resume tips, aptitude, and HR questions. Be concise — max 120 words unless the user asks to elaborate. Give examples when possible.";

async function streamChat(messages, res) {
  const groq = getGroqClient();
  const stream = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    stream: true,
    temperature: 0.5
  });

  let collected = "";

  for await (const chunk of stream) {
    const token = chunk.choices?.[0]?.delta?.content || "";
    if (token) {
      collected += token;
      res.write(token);
    }
  }

  return collected;
}

module.exports = {
  SYSTEM_PROMPT,
  streamChat
};
