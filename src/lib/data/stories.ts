import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as local from "@/lib/storage";
import type { Story, StorySource } from "@/lib/types";

interface StoryRow {
  id: string;
  title: string;
  content: string;
  source: "generated" | "pdf";
  created_at: string;
}

function rowToStory(row: StoryRow): Story {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    source: row.source as StorySource,
    createdAt: row.created_at,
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

export async function fetchUserStories(): Promise<Story[]> {
  const auth = await getAuthenticatedClient();

  if (!auth) {
    return local.getStories().filter((s) => s.source !== "builtin");
  }

  const { data, error } = await auth.supabase
    .from("stories")
    .select("id, title, content, source, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Nuvem indisponível para histórias:", error.message);
    return local.getStories().filter((s) => s.source !== "builtin");
  }

  return (data ?? []).map(rowToStory);
}

export async function fetchStory(id: string): Promise<Story | null> {
  const fromLocal = local.getStory(id);
  if (fromLocal) return fromLocal;

  const auth = await getAuthenticatedClient();
  if (!auth) return null;

  const { data, error } = await auth.supabase
    .from("stories")
    .select("id, title, content, source, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? rowToStory(data) : null;
}

export async function createStory(
  story: Omit<Story, "id" | "createdAt"> & { id?: string },
): Promise<Story> {
  const auth = await getAuthenticatedClient();

  if (!auth) {
    const full: Story = {
      id: story.id ?? `local-${Date.now()}`,
      title: story.title,
      content: story.content,
      source: story.source,
      createdAt: new Date().toISOString(),
    };
    local.saveStory(full);
    return full;
  }

  const { data, error } = await auth.supabase
    .from("stories")
    .insert({
      user_id: auth.userId,
      title: story.title,
      content: story.content,
      source: story.source === "pdf" ? "pdf" : "generated",
    })
    .select("id, title, content, source, created_at")
    .single();

  if (error) {
    const full: Story = {
      id: story.id ?? `local-${Date.now()}`,
      title: story.title,
      content: story.content,
      source: story.source,
      createdAt: new Date().toISOString(),
    };
    local.saveStory(full);
    return full;
  }

  const saved = rowToStory(data);
  local.saveStory(saved);
  return saved;
}

export async function deleteStory(id: string): Promise<void> {
  local.deleteStory(id);

  const auth = await getAuthenticatedClient();
  if (!auth) return;

  const { error } = await auth.supabase.from("stories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
