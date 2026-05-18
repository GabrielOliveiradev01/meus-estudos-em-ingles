"use client";

import { useCallback, useMemo } from "react";
import {
  cleanWord,
  getSentenceAt,
  getSentenceWordSpan,
  isProperNoun,
  isTranslatableWord,
  splitIntoParagraphs,
} from "@/lib/text";

export interface WordSelection {
  paragraphIndex: number;
  sentenceIndex: number;
  startWordIndex: number;
  endWordIndex: number;
}

export interface WordClickInfo {
  word: string;
  sentence: string;
  isProperNoun: boolean;
  paragraphIndex: number;
  sentenceIndex: number;
  wordIndexInSentence: number;
  event: React.MouseEvent;
}

interface ClickableTextProps {
  content: string;
  savedWords: Set<string>;
  selection: WordSelection | null;
  onWordClick: (info: WordClickInfo) => void;
}

function tokenize(text: string): string[] {
  return text.split(/(\s+)/);
}

function isInSelection(
  selection: WordSelection | null,
  paragraphIndex: number,
  sentenceIndex: number,
  wordIndexInSentence: number,
): boolean {
  if (!selection) return false;
  if (selection.paragraphIndex !== paragraphIndex) return false;
  if (selection.sentenceIndex !== sentenceIndex) return false;
  return (
    wordIndexInSentence >= selection.startWordIndex &&
    wordIndexInSentence <= selection.endWordIndex
  );
}

export function ClickableText({
  content,
  savedWords,
  selection,
  onWordClick,
}: ClickableTextProps) {
  const paragraphs = useMemo(() => splitIntoParagraphs(content), [content]);

  const handleClick = useCallback(
    (
      raw: string,
      paragraph: string,
      textBefore: string,
      paragraphIndex: number,
      event: React.MouseEvent,
    ) => {
      const word = cleanWord(raw);
      if (!isTranslatableWord(word)) return;

      const { sentenceIndex, wordIndexInSentence } = getSentenceWordSpan(
        paragraph,
        textBefore,
      );

      onWordClick({
        word,
        sentence: getSentenceAt(paragraph, textBefore),
        isProperNoun: isProperNoun(word, textBefore),
        paragraphIndex,
        sentenceIndex,
        wordIndexInSentence,
        event,
      });
    },
    [onWordClick],
  );

  return (
    <article className="reader-content">
      {paragraphs.map((paragraph, pIndex) => {
        const tokens = tokenize(paragraph);
        let textBefore = "";

        return (
          <p key={pIndex}>
            {tokens.map((token, tIndex) => {
              const word = cleanWord(token);
              const isWord = isTranslatableWord(word);

              const { sentenceIndex, wordIndexInSentence } = isWord
                ? getSentenceWordSpan(paragraph, textBefore)
                : { sentenceIndex: 0, wordIndexInSentence: 0 };

              const proper = isWord && isProperNoun(word, textBefore);
              const isSaved = isWord && savedWords.has(word.toLowerCase());
              const inRange =
                isWord &&
                isInSelection(
                  selection,
                  pIndex,
                  sentenceIndex,
                  wordIndexInSentence,
                );
              const isRangeStart =
                inRange &&
                selection?.startWordIndex === wordIndexInSentence;
              const isRangeEnd =
                inRange && selection?.endWordIndex === wordIndexInSentence;

              const element = !isWord ? (
                <span key={`${pIndex}-${tIndex}`}>{token}</span>
              ) : (
                <span
                  key={`${pIndex}-${tIndex}`}
                  role="button"
                  tabIndex={0}
                  title={proper ? "Nome próprio" : undefined}
                  className={[
                    "word",
                    proper ? "word--proper" : "",
                    isSaved ? "word--saved" : "",
                    inRange ? "word--range" : "",
                    isRangeStart ? "word--range-start" : "",
                    isRangeEnd ? "word--range-end" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClick(token, paragraph, textBefore, pIndex, e);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleClick(
                        token,
                        paragraph,
                        textBefore,
                        pIndex,
                        e as unknown as React.MouseEvent,
                      );
                    }
                  }}
                >
                  {token}
                </span>
              );

              textBefore += token;
              return element;
            })}
          </p>
        );
      })}
    </article>
  );
}
