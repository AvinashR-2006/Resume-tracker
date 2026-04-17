const Groq = require("groq-sdk");

const requestWindow = [];

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    const error = new Error("GROQ_API_KEY is missing. Add it in server/.env to use AI features.");
    error.status = 503;
    throw error;
  }

  return new Groq({
    apiKey: process.env.GROQ_API_KEY
  });
}

function assertRateLimit() {
  const now = Date.now();
  while (requestWindow.length && now - requestWindow[0] > 60_000) {
    requestWindow.shift();
  }
  if (requestWindow.length >= 25) {
    const error = new Error("Groq rate limit reached. Try again in a minute.");
    error.status = 429;
    throw error;
  }
  requestWindow.push(now);
}

function extractJsonString(raw) {
  const text = String(raw || "").trim();
  if (!text) {
    throw new Error("AI response was empty.");
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = text.indexOf("{");
  const firstBracket = text.indexOf("[");
  let start = -1;
  let end = -1;

  if (firstBrace === -1 && firstBracket === -1) {
    return text;
  }

  if (firstBrace === -1) {
    start = firstBracket;
    end = text.lastIndexOf("]");
  } else if (firstBracket === -1) {
    start = firstBrace;
    end = text.lastIndexOf("}");
  } else if (firstBrace < firstBracket) {
    start = firstBrace;
    end = text.lastIndexOf("}");
  } else {
    start = firstBracket;
    end = text.lastIndexOf("]");
  }

  if (start >= 0 && end > start) {
    return text.slice(start, end + 1).trim();
  }

  return text;
}

function parseJsonContent(raw) {
  const candidate = extractJsonString(raw);
  return JSON.parse(candidate);
}

async function parseJsonCompletion(messages) {
  assertRateLimit();
  const groq = getGroqClient();
  const request = {
    model: "llama-3.3-70b-versatile",
    messages,
    stream: false,
    temperature: 0.4
  };

  async function attempt() {
    const result = await groq.chat.completions.create(request);
    const content = result.choices?.[0]?.message?.content || "{}";
    return parseJsonContent(content);
  }

  try {
    return await attempt();
  } catch (error) {
    return attempt();
  }
}

module.exports = {
  getGroqClient,
  parseJsonCompletion
};
