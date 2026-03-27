import { useMemo, useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { extractScenesFromNarrative } from "../../services/groqService";
import { generateComicPanelImage } from "../../services/imageService";
import { saveComicToStorage } from "../../services/localComicStore";

const PAGE_OPTIONS = [3, 4, 5];
const PANELS_PER_PAGE_BY_COUNT = {
  3: 3,
  4: 2,
  5: 1,
};

export default function ComicGenerator() {
  const navigate = useNavigate();
  const hasGroqKey = Boolean(import.meta.env.VITE_GROQ_API_KEY?.trim());
  const hasHfKey = Boolean(import.meta.env.VITE_HF_API_KEY?.trim());
  const [storyText, setStoryText] = useState("");
  const [pageCount, setPageCount] = useState(3);
  const [isExtracting, setIsExtracting] = useState(false);
  const [panels, setPanels] = useState([]);

  const completedCount = useMemo(() => panels.filter((p) => p.status === "done").length, [panels]);
  const anyWorking = isExtracting || panels.some((p) => p.status === "generating");

  const handleGenerate = async () => {
    if (!storyText.trim()) {
      toast.error("Please paste your story or book narrative first.");
      return;
    }
    if (!hasGroqKey || !hasHfKey) {
      toast.error("API not working.");
      return;
    }

    setIsExtracting(true);
    setPanels([]);

    try {
      const panelsPerPage = PANELS_PER_PAGE_BY_COUNT[pageCount] || 1;
      const totalPanels = pageCount * panelsPerPage;
      const scenes = await extractScenesFromNarrative(storyText.trim(), totalPanels);

      const panelResults = scenes.map((scene, index) => ({
        id: `${scene.panel}-${index}`,
        panel: scene.panel || index + 1,
        scene: scene.scene,
        setting: scene.setting,
        dialogue: scene.dialogue || scene.action || "",
        imagePrompt: scene.image_prompt,
        imageUrl: "",
        status: "queued",
        error: "",
      }));

      setPanels([...panelResults]);
      toast.success(`Extracted ${panelResults.length} scenes. Rendering comic panels...`);

      for (let i = 0; i < panelResults.length; i += 1) {
        panelResults[i] = { ...panelResults[i], status: "generating", error: "" };
        setPanels([...panelResults]);

        try {
          const imageUrl = await generateComicPanelImage(panelResults[i].imagePrompt);
          panelResults[i] = { ...panelResults[i], imageUrl, status: "done" };
          setPanels([...panelResults]);
        } catch (err) {
          panelResults[i] = {
            ...panelResults[i],
            status: "error",
            error: "Model error",
          };
          setPanels([...panelResults]);
        }
      }

      const successfulPanels = panelResults.filter((panel) => panel.imageUrl);
      if (successfulPanels.length === 0) {
        toast.error("No panels could be generated. Try a shorter prompt or retry.");
        return;
      }

      const viewerPanels = successfulPanels.map((panel, index) => ({
        panel_number: index + 1,
        image_url: panel.imageUrl || "",
        dialogue: panel.dialogue || "",
        emotion: "dramatic",
        camera_angle: "",
      }));

      const pages = [];
      for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
        const start = pageIndex * panelsPerPage;
        const end = start + panelsPerPage;
        const pagePanels = viewerPanels.slice(start, end).map((panel, idx) => ({
          ...panel,
          panel_number: idx + 1,
        }));
        pages.push({
          page_number: pageIndex + 1,
          panels: pagePanels,
        });
      }

      const pagesWithPanels = pages.filter((page) => page.panels.length > 0);

      const savedComic = {
        id: String(Date.now()),
        title: storyText.trim().slice(0, 52) || `Comic ${new Date().toLocaleString()}`,
        style: "comic",
        created_at: new Date().toISOString(),
        num_pages: pagesWithPanels.length,
        page_count: pagesWithPanels.length,
        cover_image: viewerPanels.find((p) => p.image_url)?.image_url || "",
        sourceText: storyText.trim(),
        pages: pagesWithPanels,
      };

      saveComicToStorage(savedComic);
      toast.success("Comic generated and saved locally.");
      navigate(`/comic/${savedComic.id}`);
    } catch (err) {
      toast.error("API not working.");
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-violet-400/25 blur-3xl" />
        <div className="absolute top-40 -left-16 h-72 w-72 rounded-full bg-cyan-300/25 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
      </div>

      <section className="rounded-2xl border border-white/40 bg-white/70 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Intelligent Narrative Visualizer</h1>
            <p className="mt-2 text-sm text-slate-600">
              Generate comic pages from your story with speech bubbles and panel layouts.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <Wand2 className="h-3.5 w-3.5" /> Capstone Mode
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-4">
          <div className="md:col-span-3">
            <label className="mb-2 block text-sm font-medium text-slate-700">Book/Story Text</label>
            <textarea
              className="min-h-[200px] w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="Paste a chapter, story passage, or narrative..."
              disabled={anyWorking}
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Pages</label>
              <select
                value={pageCount}
                onChange={(e) => setPageCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
                disabled={anyWorking}
              >
                {PAGE_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count} pages
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[11px] text-slate-500">
                Layout rule: 3 pages -&gt; 3 panels/page, 4 pages -&gt; 2 panels/page, 5 pages -&gt; 1 panel/page
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={anyWorking}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {anyWorking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Comic
                </>
              )}
            </button>

            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
              Completed: {completedCount}/{panels.length || (pageCount * (PANELS_PER_PAGE_BY_COUNT[pageCount] || 1))}
            </div>
          </div>
        </div>
      </section>

      {panels.length > 0 && (
        <section className="mt-8 rounded-2xl border border-white/40 bg-white/75 p-6 shadow-xl backdrop-blur-xl">
          <h2 className="mb-4 text-xl font-semibold text-slate-900">Comic Page Layout</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {panels.map((panel) => (
              <article key={panel.id} className="overflow-hidden rounded-md border-2 border-black bg-neutral-100 shadow">
                <div className="group relative aspect-square bg-slate-200">
                  {panel.imageUrl ? (
                    <img src={panel.imageUrl} alt={`Panel ${panel.panel}`} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center px-3 text-center text-sm text-slate-500">
                      {panel.status === "error" ? "Image failed" : "Waiting for image..."}
                    </div>
                  )}

                  {panel.dialogue && (
                    <div className="absolute left-1/2 top-3 max-w-[88%] -translate-x-1/2 opacity-95 transition-transform group-hover:scale-[1.02]">
                      <div className="relative rounded-2xl border-2 border-black bg-white px-3 py-2 text-center text-xs leading-snug text-slate-800">
                        {panel.dialogue}
                        <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-black bg-white" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1 border-t-2 border-black bg-white p-3">
                  <p className="text-xs font-bold text-slate-800">Panel {panel.panel}</p>
                  <p className="line-clamp-2 text-xs text-slate-600">{panel.scene}</p>
                  <p className="line-clamp-2 text-[11px] text-slate-500">
                    <span className="font-medium">Setting:</span> {panel.setting}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-slate-500">
                    <span className="font-medium">Status:</span>{" "}
                    {panel.status === "done"
                      ? "Done"
                      : panel.status === "generating"
                      ? "Generating image..."
                      : panel.status === "error"
                      ? panel.error
                      : "Queued"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
