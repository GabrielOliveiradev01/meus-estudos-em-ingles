"use client";

import { useCallback, useEffect, useState } from "react";
import { useDatabase } from "@/components/SupabaseProvider";
import { fetchSavedWords, removeWord } from "@/lib/data/words";
import type { SavedWord } from "@/lib/types";

export function VocabularyList() {
  const { ready } = useDatabase();
  const [words, setWords] = useState<SavedWord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setWords(await fetchSavedWords());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function handleRemove(word: string) {
    try {
      await removeWord(word);
      await load();
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--muted)]">Carregando palavras...</p>;
  }

  if (words.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Nenhuma palavra salva ainda. Toque em palavras ao ler para guardá-las
        aqui.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {words.map((item) => (
        <li
          key={item.word.toLowerCase()}
          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
        >
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <p className="font-medium text-white">{item.word}</p>
              {item.isProperNoun && (
                <span className="rounded-full bg-[var(--proper-soft)] px-2 py-0.5 text-xs text-[var(--proper)]">
                  Nome próprio
                </span>
              )}
            </div>
            <p className="text-sm text-[#93c5fd]">{item.translation}</p>
            <p className="truncate text-xs text-[var(--muted)]">
              {item.storyTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRemove(item.word)}
            className="shrink-0 rounded-md px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-red-400"
            aria-label={`Remover ${item.word}`}
          >
            Remover
          </button>
        </li>
      ))}
    </ul>
  );
}
