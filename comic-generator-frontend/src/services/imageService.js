const HF_MODELS = [
  "stabilityai/stable-diffusion-xl-base-1.0",
  "stabilityai/stable-diffusion-3.5-large",
  "runwayml/stable-diffusion-v1-5",
];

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

export async function generateComicPanelImage(imagePrompt) {
  const apiKey = getEnvValue("VITE_HF_API_KEY");
  if (!apiKey) {
    throw new Error("API not working");
  }

  const payload = {
    inputs: imagePrompt,
    parameters: {
      num_inference_steps: 28,
      guidance_scale: 7.5,
      width: 1024,
      height: 1024,
    },
    options: {
      wait_for_model: true,
    },
  };

  let lastError = "Model error";

  for (const model of HF_MODELS) {
    const endpoint = `/proxy/hf/models/${encodeURIComponent(model)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      lastError = "API not working";
      continue;
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      await response.json();
      lastError = "Model error";
      continue;
    }

    const imageBlob = await response.blob();
    return blobToDataUrl(imageBlob);
  }

  throw new Error(lastError);
}

