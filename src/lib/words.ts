// Palabras vacías comunes en español (no se muestran en la nube).
const STOPWORDS = new Set(
  "a al algo con de del el ella ellos en es esa ese eso esta este esto la las le lo los me mi muy no o para pero por que se si sin su sus te tu un una uno unos unas y ya yo".split(" "),
);

export function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Clave de agrupación: ignora acentos para que "fotosíntesis" == "fotosintesis". */
export function wordKey(w: string): string {
  return normalizeWord(w).normalize("NFD").replace(/\p{M}/gu, "");
}

export interface WordCount {
  text: string;
  count: number;
}

export function countWords(lists: string[][], { dropStopwords = true } = {}): WordCount[] {
  const map = new Map<string, { display: Map<string, number>; count: number }>();
  for (const list of lists) {
    const seen = new Set<string>();
    for (const raw of list) {
      const norm = normalizeWord(raw);
      if (!norm) continue;
      if (dropStopwords && STOPWORDS.has(norm)) continue;
      const key = wordKey(norm);
      if (seen.has(key)) continue; // la misma persona no infla una palabra
      seen.add(key);
      const entry = map.get(key) ?? { display: new Map(), count: 0 };
      entry.count += 1;
      entry.display.set(norm, (entry.display.get(norm) ?? 0) + 1);
      map.set(key, entry);
    }
  }
  return [...map.values()]
    .map(({ display, count }) => ({
      text: [...display.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0],
      count,
    }))
    .sort((a, b) => b.count - a.count || a.text.localeCompare(b.text, "es"));
}
