"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/components/SupabaseProvider";
import { createStory } from "@/lib/data/stories";
import { fetchReviewWordList } from "@/lib/data/words";
import { STORY_PAGE_COUNT } from "@/lib/story-format";

interface StoryGeneratorFormProps {
  disabled?: boolean;
}

export function StoryGeneratorForm({ disabled }: StoryGeneratorFormProps) {
  const router = useRouter();
  const { ready } = useDatabase();
  const [summary, setSummary] = useState("");
  const [reviewWords, setReviewWords] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    void fetchReviewWordList().then(setReviewWords);
  }, [ready]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = summary.trim();

    if (trimmed.length < 10) {
      setError("Escreva um resumo com pelo menos 10 caracteres.");
      return;
    }

    setError(null);
    setGenerating(true);

    const words = await fetchReviewWordList();

    try {
      const res = await fetch("/api/stories/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary: trimmed, reviewWords: words }),
      });

      const data = (await res.json()) as {
        title?: string;
        content?: string;
        error?: string;
        warning?: string;
      };

      if (!res.ok || !data.title || !data.content) {
        throw new Error(data.error ?? "Falha ao gerar história");
      }

      const story = await createStory({
        title: data.title,
        content: data.content,
        source: "generated",
      });

      if (data.warning) console.warn(data.warning);
      router.push(`/read/${story.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível gerar ou salvar a história.",
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <label htmlFor="story-summary" className="block font-medium text-white">
        ✨ Gerar história com IA
      </label>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Descreva o tema. A história terá {STORY_PAGE_COUNT} páginas
        {reviewWords.length > 0
          ? ` e incluirá suas ${reviewWords.length} palavras salvas para revisar.`
          : " (primeira história em inglês simples)."}
      </p>

      {reviewWords.length > 0 && (
        <p className="mt-2 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs text-[#93c5fd]">
          Palavras que entrarão na história:{" "}
          <span className="font-medium">{reviewWords.slice(0, 12).join(", ")}</span>
          {reviewWords.length > 12 ? ` +${reviewWords.length - 12}` : ""}
        </p>
      )}

      <textarea
        id="story-summary"
        value={summary}
        onChange={(e) => {
          setSummary(e.target.value);
          setError(null);
        }}
        disabled={disabled || generating}
        placeholder="Ex.: Um estudante brasileiro na primeira viagem a Londres..."
        rows={4}
        maxLength={800}
        className="mt-3 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm text-white placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
      />

      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[var(--muted)]">
        <span>{summary.trim().length}/800</span>
        <span>{STORY_PAGE_COUNT} páginas</span>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || generating || summary.trim().length < 10}
        className="mt-4 w-full rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {generating
          ? `Gerando ${STORY_PAGE_COUNT} páginas...`
          : `Gerar história (${STORY_PAGE_COUNT} páginas)`}
      </button>
    </form>
  );
}
