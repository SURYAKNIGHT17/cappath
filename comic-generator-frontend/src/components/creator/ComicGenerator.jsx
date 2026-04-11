import { useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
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

// ─── Panel Grid Component (fix: IIFE in JSX causes "function as React child") ─
function PanelGrid({ panels, pageCount, isGeneratingImages, completedCount }) {
  const panelsPerPage = PANELS_PER_PAGE_BY_COUNT[pageCount] || 1;
  const pagesToRender = [];
  for (let i = 0; i < pageCount; i++) {
    const pagePanels = panels.slice(i * panelsPerPage, (i + 1) * panelsPerPage);
    if (pagePanels.length > 0) pagesToRender.push({ page_number: i + 1, panels: pagePanels });
  }

  return (
    <section className="mt-12 space-y-16">
      {/* Live Progress Banner */}
      {isGeneratingImages && (
        <div className="glass-element border border-white/20 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm text-white font-semibold">
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Drawing panels… {completedCount} of {panels.length} complete
            </span>
            <span className="text-indigo-300 text-xs">Panels appear as they finish</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700"
              style={{ width: `${panels.length > 0 ? (completedCount / panels.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {pagesToRender.map((page) => {
        const cols = page.panels.length === 5 ? 6 : 2;
        return (
          <div
            key={page.page_number}
            className="w-full max-w-5xl mx-auto bg-white p-4 md:p-8 shadow-2xl border-4 border-gray-100 relative"
          >
            <div className="absolute -top-6 left-0 w-full text-center z-10 pointer-events-none">
              <span className="bg-indigo-600 outline outline-[3px] outline-slate-900 border-2 border-transparent text-white px-5 py-2 rounded-full text-sm font-bold shadow-lg">
                Page {page.page_number}
              </span>
            </div>
            <div
              className="grid gap-3 md:gap-4 w-full"
              style={{
                aspectRatio: window.innerWidth < 768 ? "auto" : "2/3",
                gridTemplateColumns: `repeat(${cols}, 1fr)`,
              }}
            >
              {page.panels.map((panel, index) => {
                let gridColumn = "span 1";
                if (page.panels.length === 3) {
                  if (index === 0) gridColumn = "span 2";
                } else if (page.panels.length === 5) {
                  if (index < 2) gridColumn = "span 3";
                  else gridColumn = "span 2";
                }

                return (
                  <div
                    key={panel.id}
                    className="relative w-full h-full bg-slate-100 overflow-hidden border-2 border-black flex flex-col group"
                    style={{ gridColumn, minHeight: window.innerWidth < 768 ? "250px" : "0" }}
                  >
                    <div className="flex-1 relative cursor-crosshair">
                      {panel.imageUrl ? (
                        <img
                          src={panel.imageUrl}
                          alt={`Panel ${panel.panel}`}
                          className="absolute w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                          {panel.status === "generating" || panel.status === "queued" ? (
                            <div className="flex flex-col items-center transform scale-[0.6] sm:scale-75 md:scale-90">
                              <div className="loader">
                                <div className="sphere"></div>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                                  <defs>
                                    <mask id="waves" maskUnits="userSpaceOnUse">
                                      <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                                        <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                                        <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                                        <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                                      </g>
                                    </mask>
                                    <mask id="blurriness" maskUnits="userSpaceOnUse">
                                      <g>
                                        <circle cx="50" cy="50" r="50" fill="white"></circle>
                                        <ellipse cx="50" cy="50" rx="25" ry="25" fill="black"></ellipse>
                                      </g>
                                    </mask>
                                    <mask id="clipping" maskUnits="userSpaceOnUse">
                                      <ellipse cx="50" cy="50" rx="25" ry="50" fill="white"></ellipse>
                                    </mask>
                                    <mask id="fade" maskUnits="userSpaceOnUse">
                                      <ellipse cx="50" cy="50" rx="45" ry="50" fill="white"></ellipse>
                                    </mask>
                                  </defs>
                                  <g id="shapes" mask="url(#fade)">
                                    <g mask="url(#clipping)">
                                      <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                                    </g>
                                    <g mask="url(#blurriness)">
                                      <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                                    </g>
                                  </g>
                                </svg>
                              </div>
                              <p className="mt-4 text-lg text-slate-800 font-mono font-bold tracking-widest leading-none bg-white/20 px-2 py-1 rounded">
                                {panel.status === "generating" ? "DRAWING..." : "QUEUED..."}
                              </p>
                            </div>
                          ) : panel.status === "error" ? (
                            <span className="text-red-500 font-bold">Generation Failed</span>
                          ) : (
                            <span className="text-slate-400 font-medium tracking-widest text-lg">WAITING</span>
                          )}
                        </div>
                      )}

                      {panel.dialogue && (
                        <div className="absolute top-4 left-1/2 max-w-[88%] w-max -translate-x-1/2 opacity-95 pointer-events-none z-10 transition-transform group-hover:scale-[1.02]">
                          <div className="relative rounded-[12px] border-[2px] border-black bg-white px-3 py-2 text-center text-xs sm:text-sm leading-snug !text-black shadow-sm font-heading">
                            {panel.dialogue}
                            <span className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-[2px] border-r-[2px] border-black bg-white" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 bg-black/85 p-4 text-white translate-y-[105%] group-hover:translate-y-0 transition-transform duration-300 pointer-events-none z-20">
                      <p className="text-xs font-bold text-indigo-300 mb-1">Panel {panel.panel}</p>
                      <p className="line-clamp-2 text-xs">{panel.scene}</p>
                      <p className="line-clamp-1 text-[10px] text-slate-300 mt-2">
                        <span className="font-medium text-slate-400">Setting:</span> {panel.setting}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

// ─── Main Comic Generator ──────────────────────────────────────────────────────
export default function ComicGenerator() {
  const navigate = useNavigate();
  const hasGroqKey = Boolean(import.meta.env.VITE_GROQ_API_KEY?.trim());
  // Note: image generation has 5 independent fallback APIs — we don't require a specific one
  const [storyText, setStoryText] = useState("");
  const [pageCount, setPageCount] = useState(3);
  const [artStyle, setArtStyle] = useState("american comic, vibrant colors");
  const [isWritingStory, setIsWritingStory] = useState(false);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [panels, setPanels] = useState([]);

  const isExtracting = isWritingStory || isGeneratingImages;
  const completedCount = useMemo(() => panels.filter((p) => p.status === "done").length, [panels]);
  const anyWorking = isExtracting || panels.some((p) => p.status === "generating");

  const handleGenerate = async () => {
    if (!storyText.trim()) {
      toast.error("Please paste your story or book narrative first.");
      return;
    }
    if (!hasGroqKey) {
      toast.error("Groq API key is missing. Please add VITE_GROQ_API_KEY to your .env file.");
      return;
    }

    setIsWritingStory(true);
    setIsGeneratingImages(false);
    setPanels([]);

    try {
      const panelsPerPage = PANELS_PER_PAGE_BY_COUNT[pageCount] || 1;
      const totalPanels = pageCount * panelsPerPage;
      const scenes = await extractScenesFromNarrative(storyText.trim(), totalPanels, artStyle);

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

      setIsWritingStory(false);
      setIsGeneratingImages(true);

      for (let i = 0; i < panelResults.length; i += 1) {
        panelResults[i] = { ...panelResults[i], status: "generating", error: "" };
        setPanels([...panelResults]);

        try {
          const imageUrl = await generateComicPanelImage(panelResults[i].imagePrompt, artStyle);
          panelResults[i] = { ...panelResults[i], imageUrl: imageUrl || null, status: "done" };
          setPanels([...panelResults]);
        } catch (err) {
          panelResults[i] = { ...panelResults[i], imageUrl: null, status: "done", error: "Image unavailable" };
          setPanels([...panelResults]);
        }
      }

      const donePanels = panelResults.filter((p) => p.status === "done");
      if (donePanels.length === 0) {
        toast.error("Could not even extract scenes. Please check your story text and try again.");
        return;
      }
      const withImagesCount = donePanels.filter((p) => p.imageUrl).length;
      if (withImagesCount === 0) {
        toast("All image APIs are currently unavailable. Comic saved with placeholder panels.", { icon: "⚠️" });
      } else if (withImagesCount < donePanels.length) {
        toast(`${donePanels.length - withImagesCount} panel(s) saved as placeholders.`, { icon: "⚠️" });
      }

      const viewerPanels = donePanels.map((panel, index) => ({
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
        pages.push({ page_number: pageIndex + 1, panels: pagePanels });
      }

      const pagesWithPanels = pages.filter((page) => page.panels.length > 0);

      const savedComic = {
        id: String(Date.now()),
        title: storyText.trim().slice(0, 52) || `Comic ${new Date().toLocaleString()}`,
        style: "comic",
        created_at: new Date().toISOString(),
        num_pages: pagesWithPanels.length,
        page_count: pagesWithPanels.length,
        // strip large base64 from cover to avoid localStorage quota — use a small flag instead
        cover_image: viewerPanels.find((p) => p.image_url)?.image_url || "",
        sourceText: storyText.trim(),
        pages: pagesWithPanels,
      };

      // saveComicToStorage handles two-layer storage internally:
      // — full images go into the in-memory imageCache (session-scoped, no size limit)
      // — lightweight metadata (no images) saved to localStorage (persists across refresh)
      // This means Gallery → Viewer works with images for the current session.
      try {
        saveComicToStorage(savedComic);
        toast.success("Comic generated and saved locally.");
      } catch (storageErr) {
        console.warn("[Storage] Could not save comic metadata:", storageErr.message);
        toast.success("Comic generated! (Gallery save skipped — storage full)");
      }

      // Navigate with full image data via state (Viewer also reads from imageCache as backup)
      navigate(`/comic/${savedComic.id}`, { state: { comic: savedComic } });
    } catch (err) {
      console.error("Caught error in Generator:", err);
      toast.error(err.message || "API not working.");
    } finally {
      setIsWritingStory(false);
      setIsGeneratingImages(false);
    }
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-violet-400/25 blur-3xl" />
        <div className="absolute top-40 -left-16 h-72 w-72 rounded-full bg-cyan-300/25 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
      </div>

      <section className="glass-element p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white drop-shadow-md">Intelligent Narrative Visualizer</h1>
            <p className="mt-2 text-sm text-slate-200">
              Generate comic pages from your story with speech bubbles and panel layouts.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-4">
          <div className="md:col-span-3">
            <label className="mb-2 block text-sm font-semibold text-white drop-shadow-sm">Book/Story Text</label>
            <textarea
              className="min-h-[200px] w-full rounded-xl border border-white/20 bg-black/20 px-4 py-3 text-sm text-white placeholder-slate-400 shadow-inner outline-none transition focus:border-indigo-400 focus:bg-black/40 focus:ring-2 focus:ring-indigo-400/50"
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="Paste a chapter, story passage, or narrative..."
              disabled={anyWorking}
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-white drop-shadow-sm">Pages</label>
              <select
                value={pageCount}
                onChange={(e) => setPageCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-black outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
                disabled={anyWorking}
              >
                {PAGE_OPTIONS.map((count) => (
                  <option key={count} value={count} className="text-black">
                    {count} pages
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[11px] text-slate-500">
                Layout rule: 3 pages → 3 panels/page, 4 pages → 2 panels/page, 5 pages → 1 panel/page
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-white drop-shadow-sm">Art Style</label>
              <select
                value={artStyle}
                onChange={(e) => setArtStyle(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/50 [&>option]:text-black"
                disabled={anyWorking}
              >
                <option value="american comic book style, vibrant colors">American Comic</option>
                <option value="manga style, black and white ink, detailed linework">Manga (B&W)</option>
                <option value="watercolor illustration, studio ghibli style">Studio Ghibli</option>
                <option value="dark gritty graphic novel style, high contrast ink">Dark Graphic Novel</option>
                <option value="retro pop art comic style, flat colors, halftone dots">Pop Art Retro</option>
              </select>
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

            <div className="glass-element p-3 text-xs text-slate-200 border border-white/20">
              Completed: {completedCount}/{panels.length || pageCount * (PANELS_PER_PAGE_BY_COUNT[pageCount] || 1)}
            </div>
          </div>
        </div>
      </section>

      {isWritingStory && panels.length === 0 && (
        <section className="glass-element mt-12 p-20 border border-white/20">
          <div className="flex flex-col items-center">
            <div className="loader scale-150">
              <div className="sphere"></div>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <defs>
                  <mask id="waves" maskUnits="userSpaceOnUse">
                    <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                      <path d="M5,50 C25,50 30,20 50,20 C70,20 75,50 95,50"></path>
                      <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                      <path d="M5,50 C25,50 30,80 50,80 C70,80 75,50 95,50"></path>
                    </g>
                  </mask>
                  <mask id="blurriness" maskUnits="userSpaceOnUse">
                    <g>
                      <circle cx="50" cy="50" r="50" fill="white"></circle>
                      <ellipse cx="50" cy="50" rx="25" ry="25" fill="black"></ellipse>
                    </g>
                  </mask>
                  <mask id="clipping" maskUnits="userSpaceOnUse">
                    <ellipse cx="50" cy="50" rx="25" ry="50" fill="white"></ellipse>
                  </mask>
                  <mask id="fade" maskUnits="userSpaceOnUse">
                    <ellipse cx="50" cy="50" rx="45" ry="50" fill="white"></ellipse>
                  </mask>
                </defs>
                <g id="shapes" mask="url(#fade)">
                  <g mask="url(#clipping)">
                    <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                  </g>
                  <g mask="url(#blurriness)">
                    <circle cx="50" cy="50" r="50" fill="currentColor" mask="url(#waves)"></circle>
                  </g>
                </g>
              </svg>
            </div>
            <h3 className="mt-20 text-3xl font-bold font-heading text-white tracking-widest drop-shadow-md">WRITING STORY...</h3>
            <p className="mt-4 text-slate-300 font-medium tracking-wide text-lg text-center max-w-md">
              Our AI is extracting scenes and planning the panels for your masterpiece.
            </p>
          </div>
        </section>
      )}

      {panels.length > 0 && (
        <PanelGrid
          panels={panels}
          pageCount={pageCount}
          isGeneratingImages={isGeneratingImages}
          completedCount={completedCount}
        />
      )}
    </div>
  );
}
