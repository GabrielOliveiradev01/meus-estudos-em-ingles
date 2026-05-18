export const STORY_PAGE_COUNT = 10;
export const STORY_PAGE_DELIMITER = "\n\n<!-- page -->\n\n";

export function joinStoryPages(pages: string[]): string {
  return pages.map((p) => p.trim()).filter(Boolean).join(STORY_PAGE_DELIMITER);
}

export function splitStoryPages(content: string): string[] {
  const normalized = content
    .replace(/<!--\s*page\s*-->/gi, STORY_PAGE_DELIMITER)
    .trim();

  if (normalized.includes(STORY_PAGE_DELIMITER)) {
    const pages = normalized
      .split(STORY_PAGE_DELIMITER)
      .map((p) => p.trim())
      .filter(Boolean);
    if (pages.length > 0) return pages;
  }

  const paragraphs = normalized.split(/\n\s*\n/).filter(Boolean);
  if (paragraphs.length === 0) return [content];
  if (paragraphs.length <= STORY_PAGE_COUNT) return paragraphs;

  const pages: string[] = [];
  const perPage = Math.ceil(paragraphs.length / STORY_PAGE_COUNT);

  for (let i = 0; i < STORY_PAGE_COUNT; i++) {
    const chunk = paragraphs.slice(i * perPage, (i + 1) * perPage);
    if (chunk.length > 0) pages.push(chunk.join("\n\n"));
  }

  return pages.length > 0 ? pages : [content];
}
