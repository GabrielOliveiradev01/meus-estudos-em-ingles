"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { StoryReader } from "@/components/StoryReader";
import { useDatabase } from "@/components/SupabaseProvider";
import { BUILTIN_STORIES } from "@/lib/builtin-stories";
import { fetchStory } from "@/lib/data/stories";
import type { Story } from "@/lib/types";

export default function ReadPage() {
  const params = useParams();
  const id = params.id as string;
  const { ready } = useDatabase();
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;

    async function load() {
      setLoading(true);
      const builtin = BUILTIN_STORIES.find((s) => s.id === id);
      if (builtin) {
        setStory(builtin);
        setLoading(false);
        return;
      }

      try {
        const fromDb = await fetchStory(id);
        setStory(fromDb);
      } catch (err) {
        console.error(err);
        setStory(null);
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [id, ready]);

  if (!ready || loading) {
    return <p className="text-[var(--muted)]">Carregando...</p>;
  }

  if (!story) {
    return (
      <div className="text-center">
        <p className="mb-4 text-[var(--muted)]">História não encontrada.</p>
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Voltar ao início
        </Link>
      </div>
    );
  }

  return <StoryReader story={story} />;
}
