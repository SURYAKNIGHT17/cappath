const STORAGE_KEY = "kapow_local_comics";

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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(comics));
}

export function getStoredComics() {
  return readAll();
}

export function getStoredComicById(id) {
  return readAll().find((comic) => String(comic.id) === String(id)) || null;
}

export function saveComicToStorage(comic) {
  const comics = readAll();
  const updated = [comic, ...comics.filter((item) => String(item.id) !== String(comic.id))];
  writeAll(updated);
  return comic;
}

export function deleteStoredComic(id) {
  const comics = readAll().filter((comic) => String(comic.id) !== String(id));
  writeAll(comics);
}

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

