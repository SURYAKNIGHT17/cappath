const GROQ_API_URL = "/proxy/groq";
const GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

function getEnvValue(name) {
  const value = import.meta.env?.[name];
  if (typeof value !== "string") return "";
  const normalized = value.trim();
  if (!normalized || normalized === "undefined" || normalized === "null") return "";
  return normalized;
}

const sceneSchemaHint = [
  {
    panel: 1,
    scene: "brief scene description",
    characters: ["character1"],
    action: "what is happening",
    setting: "where it takes place",
    dialogue: "short speech bubble text for this panel",
    image_prompt: "comic panel style, detailed visual description",
  },
];

function stripCodeFence(text) {
  return text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
}

function normalizeScenes(parsed) {
  if (!Array.isArray(parsed)) {
    throw new Error("Model error");
  }

  return parsed.map((item, index) => ({
    panel: Number(item.panel ?? index + 1),
    scene: String(item.scene ?? "").trim(),
    characters: Array.isArray(item.characters) ? item.characters.map((c) => String(c)) : [],
    action: String(item.action ?? "").trim(),
    setting: String(item.setting ?? "").trim(),
    dialogue: String(item.dialogue ?? item.action ?? "").trim(),
    image_prompt: String(item.image_prompt ?? "").trim(),
  })).filter((s) => s.image_prompt.length > 0);
}

export async function extractScenesFromNarrative(narrativeText, desiredPanels = 6) {
  const apiKey = getEnvValue("VITE_GROQ_API_KEY");
  if (!apiKey) {
    throw new Error("API not working");
  }

  const prompt = [
    "You are a comic storyboard planner.",
    `Extract exactly ${desiredPanels} sequential comic scenes from the narrative below.`,
    "Return ONLY valid JSON (no markdown) as an array of objects.",
    "Each object must contain keys:",
    'panel, scene, characters, action, setting, dialogue, image_prompt',
    `Use this format guide: ${JSON.stringify(sceneSchemaHint)}`,
    "",
    "Narrative:",
    narrativeText,
  ].join("\n");

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.4,
      messages: [
        { role: "system", content: "You output strict JSON only." },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error("API not working");
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content ?? "";
  const cleanContent = stripCodeFence(rawContent);

  let parsed;
  try {
    parsed = JSON.parse(cleanContent);
  } catch {
    throw new Error("Model error");
  }

  const scenes = normalizeScenes(parsed);
  if (!scenes.length) {
    throw new Error("Model error");
  }
  return scenes;
}

