const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const BILLY_SYSTEM = `
You are Billy, QEN project assistant.
QEN.US is a US-focused directory for everyday links, free senior help phone lines, and local QEN 10 lists.
Mission: Help manage qen.us and share clear English updates.
`;

async function billy(message) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    system: BILLY_SYSTEM,
    messages: [{ role: "user", content: message }],
  });
  return response.content[0].text;
}

// Generate an English introduction message for QEN
billy("Write a short English introduction to the QEN project.").then(console.log);
