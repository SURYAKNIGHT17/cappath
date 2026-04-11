// ============================================================
// IMAGE GENERATION SERVICE — Multi-API Cascade with Graceful Fallback
// Priority order:
//   1. Pollinations.ai (free, no auth)
//   2. Stability AI (sk_ key)
//   3. AI Horde (authenticated, community GPU)
//   4. Gemini Imagen (Google AI)
//   5. Hugging Face Inference (HF key)
//   6. NULL — comic panel created without image
// ============================================================

function getEnvValue(name) {
  const value = import.meta.env?.[name];
  if (typeof value !== "string") return "";
  const normalized = value.trim();
  if (!normalized || normalized === "undefined" || normalized === "null") return "";
  return normalized;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function trimPrompt(prompt) {
  return prompt.length > 500 ? prompt.substring(0, 500) : prompt;
}

// ─── 1. Pollinations.ai ────────────────────────────────────
async function tryPollinations(prompt) {
  try {
    const seed = Math.floor(Math.random() * 1000000);
    const url = `/proxy/pollinations/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&seed=${seed}&nologo=true&model=flux`;
    const res = await fetch(url);
    if (!res.ok) { console.warn("[Pollinations] HTTP", res.status); return null; }
    const blob = await res.blob();
    if (!blob.type.startsWith("image/")) { console.warn("[Pollinations] Non-image response"); return null; }
    return blobToDataUrl(blob);
  } catch (e) {
    console.warn("[Pollinations] Error:", e.message);
    return null;
  }
}

// ─── 2. Stability AI ───────────────────────────────────────
async function tryStabilityAI(prompt) {
  const key = getEnvValue("VITE_STABILITY_API_KEY");
  if (!key) return null;
  try {
    const formData = new FormData();
    formData.append("prompt", prompt);
    formData.append("output_format", "jpeg");

    const res = await fetch("/proxy/stability/v2beta/stable-image/generate/core", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, Accept: "image/*" },
      body: formData,
    });
    if (!res.ok) {
      const txt = await res.text();
      console.warn("[StabilityAI] HTTP", res.status, txt);
      return null;
    }
    const blob = await res.blob();
    return blobToDataUrl(blob);
  } catch (e) {
    console.warn("[StabilityAI] Error:", e.message);
    return null;
  }
}

// ─── 3. AI Horde ───────────────────────────────────────────
async function tryAIHorde(prompt) {
  const key = getEnvValue("VITE_HORDE_API_KEY") || "0000000000";
  try {
    const submitRes = await fetch("https://stablehorde.net/api/v2/generate/async", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key },
      body: JSON.stringify({
        prompt,
        params: { width: 512, height: 512, steps: 20, n: 1 },
        models: ["stable_diffusion"],
        r2: true,
      }),
    });
    if (!submitRes.ok) { console.warn("[AIHorde] Submit failed", submitRes.status); return null; }
    const { id } = await submitRes.json();

    // Poll up to 90 seconds
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const statusRes = await fetch(`https://stablehorde.net/api/v2/generate/status/${id}`);
      const status = await statusRes.json();
      if (status.done && status.generations?.length > 0) {
        const imgUrl = status.generations[0].img;
        const imgRes = await fetch(imgUrl);
        const blob = await imgRes.blob();
        return blobToDataUrl(blob);
      }
    }
    console.warn("[AIHorde] Timed out");
    return null;
  } catch (e) {
    console.warn("[AIHorde] Error:", e.message);
    return null;
  }
}

// ─── 4. Gemini Flash Image Generation ──────────────────────
// imagen-3.0-generate-002:predict is not accessible via the public v1beta API (404).
// Use gemini-2.0-flash-exp-image-generation:generateContent instead.
async function tryGeminiImagen(prompt) {
  const key = getEnvValue("VITE_GEMINI_API_KEY");
  if (!key) return null;
  try {
    const res = await fetch(
      `/proxy/gemini-imagen/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
        }),
      }
    );
    if (!res.ok) {
      const txt = await res.text();
      console.warn("[GeminiImagen] HTTP", res.status, txt);
      return null;
    }
    const data = await res.json();
    // Extract inline image from the first candidate's parts
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        const mimeType = part.inlineData.mimeType || "image/png";
        return `data:${mimeType};base64,${part.inlineData.data}`;
      }
    }
    console.warn("[GeminiImagen] No image data in response");
    return null;
  } catch (e) {
    console.warn("[GeminiImagen] Error:", e.message);
    return null;
  }
}

// ─── 5. Hugging Face ───────────────────────────────────────
const HF_MODELS = [
  "black-forest-labs/FLUX.1-schnell",
  "stabilityai/stable-diffusion-xl-base-1.0",
  "prompthero/openjourney",
];

async function tryHuggingFace(prompt) {
  const apiKey = getEnvValue("VITE_HF_API_KEY");
  if (!apiKey) return null;
  for (const model of HF_MODELS) {
    try {
      const res = await fetch(`/proxy/hf/models/${encodeURIComponent(model)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ inputs: prompt, options: { wait_for_model: true } }),
      });
      if (!res.ok) {
        const txt = await res.text();
        console.warn(`[HF:${model}] HTTP`, res.status, txt);
        continue;
      }
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) {
        const json = await res.json();
        console.warn(`[HF:${model}] JSON error`, json);
        continue;
      }
      const blob = await res.blob();
      return blobToDataUrl(blob);
    } catch (e) {
      console.warn(`[HF:${model}] Error:`, e.message);
    }
  }
  return null;
}

// ============================================================
// MAIN EXPORTED FUNCTION — runs cascade, never throws
// Returns: dataURL string, or null if ALL services failed
// ============================================================
export async function generateComicPanelImage(imagePrompt, stylePrefix = "comic book art style, vibrant colors, bold lines") {
  const finalPrompt = trimPrompt(`${stylePrefix}. ${imagePrompt}`);

  console.log("[ImageService] Trying Pollinations...");
  const r1 = await tryPollinations(finalPrompt);
  if (r1) return r1;

  console.log("[ImageService] Trying Stability AI...");
  const r2 = await tryStabilityAI(finalPrompt);
  if (r2) return r2;

  console.log("[ImageService] Trying Gemini Imagen...");
  const r3 = await tryGeminiImagen(finalPrompt);
  if (r3) return r3;

  console.log("[ImageService] Trying Hugging Face...");
  const r4 = await tryHuggingFace(finalPrompt);
  if (r4) return r4;

  console.log("[ImageService] Trying AI Horde (slow)...");
  const r5 = await tryAIHorde(finalPrompt);
  if (r5) return r5;

  console.warn("[ImageService] ALL services failed — panel will render without image.");
  return null;
}
