"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ClickableText,
  type WordClickInfo,
  type WordSelection,
} from "./ClickableText";
import {
  TranslationPopup,
  type WordTranslation,
} from "./TranslationPopup";
import { useDatabase } from "@/components/SupabaseProvider";
import { fetchSavedWords, saveWord as saveWordToDb } from "@/lib/data/words";
import {
  getWordsInSentence,
  isProperNounInSentence,
} from "@/lib/text";
import { splitStoryPages } from "@/lib/story-format";
import type { Story } from "@/lib/types";

interface StoryReaderProps {
  story: Story;
}

interface TranslateResponse {
  translation?: string;
  error?: string;
}

export function StoryReader({ story }: StoryReaderProps) {
  const { ready } = useDatabase();
  const [savedSet, setSavedSet] = useState<Set<string>>(new Set());
  const [selection, setSelection] = useState<WordSelection | null>(null);
  const [translations, setTranslations] = useState<WordTranslation[]>([]);
  const [loading, setLoading] = useState(false);
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 });
  const [popupOpen, setPopupOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [activeSentence, setActiveSentence] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const translateRequestRef = useRef(0);

  const pages = useMemo(() => splitStoryPages(story.content), [story.content]);
  const pageContent = pages[currentPage] ?? story.content;
  const totalPages = pages.length;

  useEffect(() => {
    setCurrentPage(0);
    setSelection(null);
    setPopupOpen(false);
    setTranslations([]);
  }, [story.id]);

  useEffect(() => {
    if (!ready) return;
    void fetchSavedWords().then((words) => {
      setSavedSet(new Set(words.map((w) => w.word.toLowerCase())));
    });
  }, [ready]);

  const goToPage = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(index, totalPages - 1));
      setCurrentPage(next);
      setSelection(null);
      setPopupOpen(false);
      setTranslations([]);
    },
    [totalPages],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPopupOpen(false);
        setSelection(null);
        setTranslations([]);
        return;
      }
      if (popupOpen) return;
      if (e.key === "ArrowLeft" && currentPage > 0) {
        goToPage(currentPage - 1);
      }
      if (e.key === "ArrowRight" && currentPage < totalPages - 1) {
        goToPage(currentPage + 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popupOpen, currentPage, totalPages, goToPage]);

  const sourceLabel = useMemo(() => {
    if (story.source === "pdf") return "PDF";
    if (story.source === "generated") return "Gerada";
    return "História";
  }, [story.source]);

  const closePopup = useCallback(() => {
    setPopupOpen(false);
    setSelection(null);
    setTranslations([]);
    setLoading(false);
  }, []);

  const fetchTranslation = useCallback(
    async (word: string, sentence: string): Promise<string> => {
      const params = new URLSearchParams({ word });
      if (sentence) params.set("context", sentence);

      const res = await fetch(`/api/translate?${params.toString()}`);

      let data: TranslateResponse & { error?: string };
      try {
        data = (await res.json()) as TranslateResponse & { error?: string };
      } catch {
        throw new Error("Resposta inválida do servidor");
      }

      if (!res.ok) {
        throw new Error(data.error ?? `Erro ${res.status}`);
      }

      if (!data.translation) {
        throw new Error("Tradução vazia");
      }

      return data.translation;
    },
    [],
  );

  const handleWordClick = useCallback(
    async ({
      word,
      sentence,
      paragraphIndex,
      sentenceIndex,
      wordIndexInSentence,
      isProperNoun: proper,
      event,
    }: WordClickInfo) => {
      event.stopPropagation();

      const requestId = ++translateRequestRef.current;

      setSelection((prev) => {
        const samePhrase =
          prev &&
          prev.paragraphIndex === paragraphIndex &&
          prev.sentenceIndex === sentenceIndex;

        if (samePhrase) {
          return {
            paragraphIndex,
            sentenceIndex,
            startWordIndex: Math.min(prev.startWordIndex, wordIndexInSentence),
            endWordIndex: Math.max(prev.endWordIndex, wordIndexInSentence),
          };
        }

        return {
          paragraphIndex,
          sentenceIndex,
          startWordIndex: wordIndexInSentence,
          endWordIndex: wordIndexInSentence,
        };
      });

      const sentenceWords = getWordsInSentence(sentence);
      const samePhrase =
        selection &&
        selection.paragraphIndex === paragraphIndex &&
        selection.sentenceIndex === sentenceIndex;

      const range: WordSelection = samePhrase
        ? {
            paragraphIndex,
            sentenceIndex,
            startWordIndex: Math.min(
              selection.startWordIndex,
              wordIndexInSentence,
            ),
            endWordIndex: Math.max(selection.endWordIndex, wordIndexInSentence),
          }
        : {
            paragraphIndex,
            sentenceIndex,
            startWordIndex: wordIndexInSentence,
            endWordIndex: wordIndexInSentence,
          };

      const selectedWords = sentenceWords.slice(
        range.startWordIndex,
        range.endWordIndex + 1,
      );
      const wordsToTranslate =
        selectedWords.length > 0 ? selectedWords : [word];

      setActiveSentence(sentence);
      setPopupOpen(true);
      setPopupPos({ x: event.clientX, y: event.clientY });
      setSaveNotice(null);
      setLoading(true);
      setTranslations(
        wordsToTranslate.map((w) => ({
          word: w,
          translation: null,
          isProperNoun:
            w.toLowerCase() === word.toLowerCase()
              ? proper
              : isProperNounInSentence(
                  sentence,
                  sentenceWords.indexOf(w),
                  w,
                ),
        })),
      );

      const results: WordTranslation[] = [];

      for (const w of wordsToTranslate) {
        if (translateRequestRef.current !== requestId) return;

        const idx = sentenceWords.indexOf(w);
        const isProper =
          w.toLowerCase() === word.toLowerCase()
            ? proper
            : isProperNounInSentence(sentence, idx >= 0 ? idx : 0, w);

        try {
          const translation = await fetchTranslation(w, sentence);
          const entry: WordTranslation = {
            word: w,
            translation: isProper && translation.toLowerCase() === w.toLowerCase()
              ? w
              : translation,
            isProperNoun: isProper,
          };
          results.push(entry);

          if (translateRequestRef.current === requestId) {
            setTranslations((prev) => {
              const next = [...prev];
              const i = next.findIndex(
                (t) => t.word.toLowerCase() === w.toLowerCase(),
              );
              if (i >= 0) next[i] = entry;
              return next;
            });
          }
        } catch (err) {
          const entry: WordTranslation = {
            word: w,
            translation: null,
            isProperNoun: isProper,
            error:
              err instanceof Error ? err.message : "Erro ao traduzir",
          };
          results.push(entry);

          if (translateRequestRef.current === requestId) {
            setTranslations((prev) => {
              const next = [...prev];
              const i = next.findIndex(
                (t) => t.word.toLowerCase() === w.toLowerCase(),
              );
              if (i >= 0) next[i] = entry;
              return next;
            });
          }
        }
      }

      if (translateRequestRef.current === requestId) {
        setLoading(false);
      }
    },
    [fetchTranslation, selection],
  );

  const handleSave = useCallback(
    async (word: string) => {
      const item = translations.find(
        (t) => t.word.toLowerCase() === word.toLowerCase(),
      );
      if (!item) return;

      let translationText = item.translation;

      if (!translationText && !item.isProperNoun) {
        try {
          translationText = await fetchTranslation(word, activeSentence);
        } catch {
          translationText = word;
        }
      }

      const label = item.isProperNoun
        ? `Nome próprio${translationText && translationText !== word ? `: ${translationText}` : ""}`
        : translationText || word;

      try {
        await saveWordToDb({
          word,
          translation: label,
          storyId: story.id,
          storyTitle: story.title,
          savedAt: new Date().toISOString(),
          isProperNoun: item.isProperNoun,
        });
        setSavedSet((prev) => new Set(prev).add(word.toLowerCase()));
        setSaveNotice(`"${word}" salva!`);
        setTimeout(() => setSaveNotice(null), 2500);
      } catch (err) {
        setSaveNotice(
          err instanceof Error ? err.message : "Erro ao salvar palavra",
        );
      }
    },
    [translations, story.id, story.title, fetchTranslation, activeSentence],
  );

  return (
    <>
      <header className="mb-8 border-b border-[var(--border)] pb-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-white"
        >
          ← Voltar
        </Link>
        <span className="mb-2 inline-block rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[#93c5fd]">
          {sourceLabel}
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
          {story.title}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Toque em qualquer palavra em inglês para ver a tradução em português.
        </p>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 rounded-sm bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]" />
            Trecho selecionado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-4 border-b-2 border-dotted border-[var(--proper)]" />
            Nome próprio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-4 border-b-2 border-[var(--success)]" />
            Palavra salva
          </span>
        </div>
        {saveNotice && (
          <p className="mt-2 text-sm text-[var(--success)]">{saveNotice}</p>
        )}
      </header>

      {totalPages > 1 && (
        <nav
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          aria-label="Navegação de páginas"
        >
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-white transition hover:bg-[var(--surface-hover)] disabled:opacity-40"
          >
            ← Anterior
          </button>
          <span className="text-sm font-medium text-white">
            Página {currentPage + 1} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-white transition hover:bg-[var(--surface-hover)] disabled:opacity-40"
          >
            Próxima →
          </button>
        </nav>
      )}

      <ClickableText
        content={pageContent}
        savedWords={savedSet}
        selection={selection}
        onWordClick={handleWordClick}
      />

      {popupOpen && translations.length > 0 && (
        <TranslationPopup
          items={translations}
          loading={loading}
          position={popupPos}
          isSaved={(w) => savedSet.has(w.toLowerCase())}
          onSave={handleSave}
          onClose={closePopup}
        />
      )}
    </>
  );
}
