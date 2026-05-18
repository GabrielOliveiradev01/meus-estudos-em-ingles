"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  DatabaseStatus,
  useDatabase,
} from "@/components/SupabaseProvider";
import { PdfUploader } from "@/components/PdfUploader";
import { StoryGeneratorForm } from "@/components/StoryGeneratorForm";
import { VocabularyList } from "@/components/VocabularyList";
import { BUILTIN_STORIES } from "@/lib/builtin-stories";
import { fetchUserStories } from "@/lib/data/stories";
import type { Story } from "@/lib/types";

export default function HomePage() {
  const { ready } = useDatabase();
  const [stories, setStories] = useState<Story[]>([]);
  const [tab, setTab] = useState<"stories" | "words">("stories");
  const [loading, setLoading] = useState(true);

  const loadStories = useCallback(async () => {
    setLoading(true);
    try {
      const userStories = await fetchUserStories();
      setStories([...userStories, ...BUILTIN_STORIES]);
    } catch (err) {
      console.error(err);
      setStories(BUILTIN_STORIES);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void loadStories();
  }, [ready, loadStories]);

  return (
    <main>
      <header className="mb-10">
        <h1 className="bg-gradient-to-r from-white to-[#93c5fd] bg-clip-text text-3xl font-bold tracking-tight text-transparent md:text-4xl">
          English Stories
        </h1>
        <p className="mt-2 max-w-lg text-[var(--muted)]">
          Leia histórias em inglês, importe PDFs e toque em qualquer palavra
          para traduzir só aquela palavra.
        </p>
        <DatabaseStatus />
      </header>

      <section className="mb-8 space-y-4">
        <PdfUploader onUploaded={loadStories} />

        <StoryGeneratorForm disabled={!ready} />
      </section>

      <div className="mb-4 flex gap-2 border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setTab("stories")}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === "stories"
              ? "border-b-2 border-[var(--accent)] text-white"
              : "text-[var(--muted)] hover:text-white"
          }`}
        >
          Histórias
        </button>
        <button
          type="button"
          onClick={() => setTab("words")}
          className={`px-4 py-2 text-sm font-medium transition ${
            tab === "words"
              ? "border-b-2 border-[var(--accent)] text-white"
              : "text-[var(--muted)] hover:text-white"
          }`}
        >
          Minhas palavras
        </button>
      </div>

      {tab === "stories" ? (
        loading ? (
          <p className="text-sm text-[var(--muted)]">Carregando histórias...</p>
        ) : (
          <ul className="space-y-3">
            {stories.map((story) => (
              <li key={story.id}>
                <Link
                  href={`/read/${story.id}`}
                  className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-white">{story.title}</span>
                    <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs text-[#93c5fd]">
                      {story.source === "pdf"
                        ? "PDF"
                        : story.source === "generated"
                          ? "Gerada"
                          : "História"}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
                    {story.content.slice(0, 120)}...
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <VocabularyList />
      )}
    </main>
  );
}
