import type { SavedWord, Story } from "./types";

const STORIES_KEY = "english-app-stories";
const WORDS_KEY = "english-app-words";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getStories(): Story[] {
  if (typeof window === "undefined") return [];
  return safeParse(localStorage.getItem(STORIES_KEY), []);
}

export function saveStory(story: Story): void {
  const stories = getStories();
  const index = stories.findIndex((s) => s.id === story.id);
  if (index >= 0) {
    stories[index] = story;
  } else {
    stories.unshift(story);
  }
  localStorage.setItem(STORIES_KEY, JSON.stringify(stories));
}

export function getStory(id: string): Story | undefined {
  return getStories().find((s) => s.id === id);
}

export function deleteStory(id: string): void {
  const stories = getStories().filter((s) => s.id !== id);
  localStorage.setItem(STORIES_KEY, JSON.stringify(stories));
}

export function getSavedWords(): SavedWord[] {
  if (typeof window === "undefined") return [];
  return safeParse(localStorage.getItem(WORDS_KEY), []);
}

export function saveWord(entry: SavedWord): void {
  const words = getSavedWords();
  const key = entry.word.toLowerCase();
  const filtered = words.filter((w) => w.word.toLowerCase() !== key);
  filtered.unshift(entry);
  localStorage.setItem(WORDS_KEY, JSON.stringify(filtered));
}

export function removeWord(word: string): void {
  const key = word.toLowerCase();
  const words = getSavedWords().filter((w) => w.word.toLowerCase() !== key);
  localStorage.setItem(WORDS_KEY, JSON.stringify(words));
}

export function isWordSaved(word: string): boolean {
  const key = word.toLowerCase();
  return getSavedWords().some((w) => w.word.toLowerCase() === key);
}
