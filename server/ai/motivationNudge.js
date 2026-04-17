const { parseJsonCompletion } = require("./groqClient");

async function getMotivationNudge(weakArea) {
  const result = await parseJsonCompletion([
    {
      role: "system",
      content: "Return JSON only in the form {\"message\":\"...\"}."
    },
    {
      role: "user",
      content: `Generate a single motivational sentence (max 20 words) for a CSE student who hasn't done their placement tasks today. Their weakest area is ${weakArea}. Be direct and energising, not generic.`
    }
  ]);

  return result.message || "Your weakest area gets stronger the moment you start today's first task.";
}

module.exports = {
  getMotivationNudge
};
