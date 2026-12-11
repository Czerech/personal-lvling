// Wyszukiwanie danych z darmowych API (bez klucza): Google Books, Open Library, TVMaze.

export interface BookHit {
  title: string;
  author: string;
  pages: number;
  year: string;
  isbn: string;
}

const cleanIsbn = (s: string) => s.replace(/[^0-9Xx]/g, "");

export async function findBooks(query: string): Promise<BookHit[]> {
  const q = query.trim();
  if (!q) return [];
  const isbn = cleanIsbn(q);
  const isIsbn = isbn.length === 10 || isbn.length === 13;
  const out: BookHit[] = [];
  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?maxResults=8&q=${encodeURIComponent(isIsbn ? "isbn:" + isbn : q)}`);
    if (res.ok) {
      const j = await res.json();
      for (const it of j.items ?? []) {
        const v = it.volumeInfo ?? {};
        const ids: { type: string; identifier: string }[] = v.industryIdentifiers ?? [];
        out.push({
          title: v.title ?? "",
          author: (v.authors ?? []).join(", "),
          pages: Number(v.pageCount) || 0,
          year: String(v.publishedDate ?? "").slice(0, 4),
          isbn: ids.find((i) => i.type === "ISBN_13")?.identifier ?? ids[0]?.identifier ?? (isIsbn ? isbn : ""),
        });
      }
    }
  } catch {
    /* sieć: spróbuj Open Library */
  }
  if (!out.length) {
    try {
      const res = await fetch(
        `https://openlibrary.org/search.json?limit=8&fields=title,author_name,number_of_pages_median,first_publish_year,isbn&${isIsbn ? "isbn=" + isbn : "q=" + encodeURIComponent(q)}`
      );
      if (res.ok) {
        const j = await res.json();
        for (const d of j.docs ?? []) {
          out.push({
            title: d.title ?? "",
            author: (d.author_name ?? []).join(", "),
            pages: Number(d.number_of_pages_median) || 0,
            year: d.first_publish_year ? String(d.first_publish_year) : "",
            isbn: isIsbn ? isbn : d.isbn?.[0] ?? "",
          });
        }
      }
    } catch {
      /* brak wyników */
    }
  }
  return out.filter((b) => b.title);
}

export interface ShowHit {
  id: number;
  title: string;
  year: string;
}

export async function findShows(query: string): Promise<ShowHit[]> {
  const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
  if (!res.ok) return [];
  const j = await res.json();
  return j.slice(0, 8).map((x: { show: { id: number; name: string; premiered?: string } }) => ({
    id: x.show.id,
    title: x.show.name,
    year: (x.show.premiered ?? "").slice(0, 4),
  }));
}

export async function episodeCount(showId: number): Promise<number> {
  const res = await fetch(`https://api.tvmaze.com/shows/${showId}/episodes`);
  if (!res.ok) return 0;
  const j = await res.json();
  return Array.isArray(j) ? j.length : 0;
}

// Skaner kodów kreskowych: BarcodeDetector (Chrome/Android, Safari 17+ częściowo).
export const canScan = () => typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;
