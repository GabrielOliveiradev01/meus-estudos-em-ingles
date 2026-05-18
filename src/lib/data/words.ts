import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as local from "@/lib/storage";
import type { SavedWord } from "@/lib/types";

interface WordRow {
  word: string;
  translation: string;
  story_id: string;
  story_title: string;
  is_proper_noun: boolean;
  saved_at: string;
}

function rowToWord(row: WordRow): SavedWord {
  return {
    word: row.word,
    translation: row.translation,
    storyId: row.story_id,
    storyTitle: row.story_title,
    isProperNoun: row.is_proper_noun,
    savedAt: row.saved_at,
  };
}

async function getAuthenticatedClient() {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, userId: user.id };
}

export async function fetchSavedWords(): Promise<SavedWord[]> {
  const auth = await getAuthenticatedClient();

  if (!auth) {
    return local.getSavedWords();
  }

  const { data, error } = await auth.supabase
    .from("saved_words")
    .select("word, translation, story_id, story_title, is_proper_noun, saved_at")
    .order("saved_at", { ascending: false });

  if (error) {
    console.warn("Nuvem indisponível para palavras, usando local:", error.message);
    return local.getSavedWords();
  }

  const cloud = (data ?? []).map(rowToWord);
  if (cloud.length === 0) return local.getSavedWords();
  return cloud;
}

/** Lista só as palavras em inglês para revisão em novas histórias. */
export async function fetchReviewWordList(): Promise<string[]> {
  const words = await fetchSavedWords();
  const seen = new Set<string>();
  const list: string[] = [];

  for (const entry of words) {
    const key = entry.word.toLowerCase();
    if (seen.has(key) || entry.isProperNoun) continue;
    seen.add(key);
    list.push(entry.word);
  }

  return list;
}

export async function saveWord(entry: SavedWord): Promise<void> {
  local.saveWord(entry);

  const auth = await getAuthenticatedClient();
  if (!auth) return;

  const { error } = await auth.supabase.from("saved_words").upsert(
    {
      user_id: auth.userId,
      word: entry.word,
      translation: entry.translation,
      story_id: entry.storyId,
      story_title: entry.storyTitle,
      is_proper_noun: entry.isProperNoun ?? false,
      saved_at: entry.savedAt || new Date().toISOString(),
    },
    { onConflict: "user_id,word" },
  );

  if (error) throw new Error(error.message);
}

export async function removeWord(word: string): Promise<void> {
  local.removeWord(word);

  const auth = await getAuthenticatedClient();
  if (!auth) return;

  const { error } = await auth.supabase
    .from("saved_words")
    .delete()
    .ilike("word", word);

  if (error) throw new Error(error.message);
}

export async function isWordSaved(word: string): Promise<boolean> {
  if (local.isWordSaved(word)) return true;

  const auth = await getAuthenticatedClient();
  if (!auth) return false;

  const { data, error } = await auth.supabase
    .from("saved_words")
    .select("word")
    .ilike("word", word)
    .maybeSingle();

  if (error) return local.isWordSaved(word);
  return Boolean(data);
}
