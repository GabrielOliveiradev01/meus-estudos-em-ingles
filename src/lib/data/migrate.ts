import type { SupabaseClient } from "@supabase/supabase-js";
import * as local from "@/lib/storage";

const MIGRATED_KEY = "english-app-migrated-to-supabase";

export function hasMigrated(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(MIGRATED_KEY) === "1";
}

export function markMigrated(): void {
  localStorage.setItem(MIGRATED_KEY, "1");
}

export async function migrateLocalToSupabase(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  if (hasMigrated()) return;

  const localStories = local.getStories().filter(
    (s) => s.source !== "builtin",
  );
  const localWords = local.getSavedWords();

  for (const story of localStories) {
    const { error } = await supabase.from("stories").insert({
      user_id: userId,
      title: story.title,
      content: story.content,
      source: story.source === "pdf" ? "pdf" : "generated",
    });
    if (error) console.warn("Migração história:", error.message);
  }

  for (const word of localWords) {
    const { error } = await supabase.from("saved_words").upsert(
      {
        user_id: userId,
        word: word.word,
        translation: word.translation,
        story_id: word.storyId,
        story_title: word.storyTitle,
        is_proper_noun: word.isProperNoun ?? false,
        saved_at: word.savedAt,
      },
      { onConflict: "user_id,word" },
    );
    if (error) console.warn("Migração palavra:", error.message);
  }

  markMigrated();
}
