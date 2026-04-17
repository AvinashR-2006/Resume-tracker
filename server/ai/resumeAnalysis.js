const { parseJsonCompletion } = require("./groqClient");

async function analyzeResume(rawText) {
  return parseJsonCompletion([
    {
      role: "system",
      content:
        "You are a placement preparation expert for Indian engineering students. Analyse the resume and return ONLY a valid JSON object with no extra text."
    },
    {
      role: "user",
      content: `Analyse this resume for a CSE student targeting on-campus placements.
Return JSON with this exact structure:
{
  "overall_score": <number 0-100>,
  "level": <"Beginner"|"Developing"|"Competitive"|"Strong"|"Placement Ready">,
  "sections": {
    "dsa": { "score": <0-100>, "feedback": "<1 sentence>" },
    "projects": { "score": <0-100>, "feedback": "<1 sentence>" },
    "ai_knowledge": { "score": <0-100>, "feedback": "<1 sentence>" },
    "internships": { "score": <0-100>, "feedback": "<1 sentence>" },
    "communication": { "score": <0-100>, "feedback": "<1 sentence>" }
  },
  "missing": ["<thing missing 1>", "<thing missing 2>", ...],
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "top_action_items": [
    { "task": "<specific action>", "priority": "high"|"medium"|"low",
      "category": "dsa"|"projects"|"ai"|"company"|"general" }
  ]
}
Resume text: ${rawText}`
    }
  ]);
}

module.exports = {
  analyzeResume
};
