const { parseJsonCompletion } = require("./groqClient");

async function generateWeeklyTasks({ weakCategories, resumeScore }) {
  return parseJsonCompletion([
    {
      role: "system",
      content:
        "You are a placement prep coach for Indian CSE students. Generate tasks based on current hiring trends. Return ONLY valid JSON."
    },
    {
      role: "user",
      content: `Generate 7 tasks for a CSE student for the upcoming week based on current tech hiring trends in India (2025). The student's weak areas are: ${weakCategories.join(", ")}.
Their current resume score is ${resumeScore}/100.

Return JSON array:
[
  {
    "task_name": "<specific actionable task>",
    "description": "<what exactly to do, in 1 sentence>",
    "category": "dsa"|"project"|"ai"|"company"|"softskill",
    "points": <10|15|20|25|30>,
    "difficulty": "easy"|"medium"|"hard",
    "estimated_time": "<e.g. 45 mins>",
    "why": "<1 sentence: why this matters for placements right now>"
  }
]
Make tasks specific — not generic. Example of BAD task: 'Learn DSA'.
Example of GOOD task: 'Solve 2 sliding window problems on LeetCode (76, 438)'.
Reference actual topics trending in Amazon, Google, Flipkart hiring in 2025.`
    }
  ]);
}

module.exports = {
  generateWeeklyTasks
};
