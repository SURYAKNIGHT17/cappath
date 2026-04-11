// ============================================================
// LOCAL COMIC STORE
// Two-layer storage strategy to handle large base64 images:
//
//  1. localStorage  — Lightweight metadata (title, pages count, dialogues, NO images)
//                     Persists across browser refreshes. ~<10 KB per comic.
//
//  2. imageCache    — In-memory Map keyed by comic ID, holds full image data.
//                     Lives for the current browser session (lost on refresh).
//                     No size limit — kept in JS heap.
//
// When the viewer loads a comic:
//   - Gets metadata from localStorage
//   - Merges images from imageCache (if available)
//   - If imageCache is empty (e.g. after refresh), panels show "Image unavailable"
// ============================================================

const STORAGE_KEY = "kapow_local_comics";

// In-memory image cache: { [comicId]: { cover_image, pages: [{panels: [{image_url}]}] } }
const imageCache = new Map();

// ─── Private helpers ────────────────────────────────────────

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(comics) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(comics));
  } catch (e) {
    if (e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22)) {
      // Storage full — evict the oldest comic and retry once
      const trimmed = [...comics].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      trimmed.shift();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        console.warn("[localComicStore] Storage full even after eviction — skipping save.");
      }
    } else {
      throw e;
    }
  }
}

/** Strip image data from a comic object for lightweight localStorage storage */
function stripImages(comic) {
  return {
    ...comic,
    cover_image: "", // Never store base64 in localStorage
    pages: (comic.pages || []).map((page) => ({
      ...page,
      panels: (page.panels || []).map((panel) => ({
        ...panel,
        image_url: "", // Restored from imageCache when reading
      })),
    })),
  };
}

/** Merge metadata from localStorage with images from the in-memory cache */
function mergeWithImages(comic) {
  const cached = imageCache.get(String(comic.id));
  if (!cached) return comic; // No cached images — return as-is (images will show as unavailable)

  return {
    ...comic,
    cover_image: cached.cover_image || comic.cover_image,
    pages: (comic.pages || []).map((page, pageIdx) => ({
      ...page,
      panels: (page.panels || []).map((panel, panelIdx) => ({
        ...panel,
        image_url: cached.pages?.[pageIdx]?.panels?.[panelIdx]?.image_url || panel.image_url,
      })),
    })),
  };
}

// ─── Public API ──────────────────────────────────────────────

/**
 * Save a comic. Stores metadata in localStorage and full images in memory.
 * Call this with the FULL comic (including image_url data).
 */
export function saveComicToStorage(comic) {
  // 1. Cache full image data in memory (survives navigation within this session)
  imageCache.set(String(comic.id), {
    cover_image: comic.cover_image || "",
    pages: (comic.pages || []).map((page) => ({
      panels: (page.panels || []).map((panel) => ({
        image_url: panel.image_url || "",
      })),
    })),
  });

  // 2. Save lightweight metadata to localStorage (no images = no quota issues)
  const light = stripImages(comic);
  const existing = readAll();
  const updated = [light, ...existing.filter((item) => String(item.id) !== String(comic.id))];
  writeAll(updated);

  return comic;
}

/** Get all comics (metadata only — no images). Used by Gallery list view. */
export function getStoredComics() {
  return readAll();
}

/**
 * Get a single comic by ID with images merged in from the in-memory cache.
 * Used by the Viewer page.
 */
export function getStoredComicById(id) {
  const comic = readAll().find((c) => String(c.id) === String(id)) || null;
  if (!comic) return null;
  return mergeWithImages(comic);
}

/** Delete a comic from both storage layers */
export function deleteStoredComic(id) {
  imageCache.delete(String(id));
  const comics = readAll().filter((comic) => String(comic.id) !== String(id));
  writeAll(comics);
}

/** Search and sort comics (metadata only — gallery doesn't need image data) */
export function queryStoredComics({ search = "", sort = "newest" } = {}) {
  const term = search.trim().toLowerCase();
  let items = readAll();

  if (term) {
    items = items.filter((comic) =>
      [comic.title, comic.sourceText]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }

  if (sort === "oldest") {
    items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  } else {
    items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  return items;
}

/** Check if a comic has cached images available (useful for conditional UI) */
export function hasImageCache(id) {
  return imageCache.has(String(id));
}
