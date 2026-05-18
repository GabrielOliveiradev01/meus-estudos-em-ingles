"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface WordTranslation {
  word: string;
  translation: string | null;
  isProperNoun: boolean;
  error?: string;
}

interface TranslationPopupProps {
  items: WordTranslation[];
  loading: boolean;
  position: { x: number; y: number };
  isSaved: (word: string) => boolean;
  onSave: (word: string) => void;
  onClose: () => void;
}

export function TranslationPopup({
  items,
  loading,
  position,
  isSaved,
  onSave,
  onClose,
}: TranslationPopupProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ left: 16, top: 80 });

  const multiple = items.length > 1;
  const phrase = items.map((i) => i.word).join(" ");

  useLayoutEffect(() => {
    const el = dialogRef.current;
    const margin = 16;
    const width = el?.offsetWidth ?? 300;
    const height = el?.offsetHeight ?? 200;

    let left = position.x - width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

    let top = position.y + 14;
    if (top + height > window.innerHeight - margin) {
      top = position.y - height - 14;
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));

    setCoords({ left, top });
  }, [position.x, position.y, items, loading]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-label={multiple ? `Traduções: ${phrase}` : `Tradução de ${items[0]?.word}`}
      style={{ left: coords.left, top: coords.top }}
      className="fixed z-[100] w-[min(300px,calc(100vw-2rem))] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
            {multiple ? "Trecho selecionado" : "Tradução"}
          </p>
          <p className="text-lg font-semibold leading-snug text-white">{phrase}</p>
          {multiple && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              Toque em outras palavras da mesma frase para ampliar. Esc para fechar.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-sm text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-white"
        >
          ✕
        </button>
      </div>

      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.word.toLowerCase()}
            className="rounded-lg bg-[var(--bg)] px-3 py-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium text-white">{item.word}</span>
              {item.isProperNoun && (
                <span className="shrink-0 rounded-full bg-[var(--proper-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--proper)]">
                  Nome próprio
                </span>
              )}
            </div>

            {loading && !item.translation && !item.error ? (
              <p className="mt-1 text-sm text-[var(--muted)]">Traduzindo...</p>
            ) : item.error ? (
              <p className="mt-1 text-sm text-red-400">{item.error}</p>
            ) : item.isProperNoun ? (
              <p className="mt-1 text-sm text-[var(--muted)]">
                {item.translation &&
                item.translation.toLowerCase() !== item.word.toLowerCase()
                  ? `Referência: ${item.translation}`
                  : "Geralmente não se traduz."}
              </p>
            ) : (
              <p className="mt-1 text-xl font-medium text-[#93c5fd]">
                {item.translation ?? "—"}
              </p>
            )}

            <button
              type="button"
              onClick={() => onSave(item.word)}
              disabled={isSaved(item.word) || (loading && !item.translation)}
              className="mt-2 w-full rounded-lg border border-[var(--border)] px-2 py-1.5 text-xs font-medium transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
            >
              {isSaved(item.word) ? "✓ Salva" : "Salvar palavra"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
