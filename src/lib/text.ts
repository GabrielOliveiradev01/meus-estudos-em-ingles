export function normalizeContent(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
}

export function splitIntoParagraphs(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const byBreak = normalized.split(/\n\s*\n/).filter(Boolean);
  if (byBreak.length > 1) return byBreak;

  const sentences = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
  if (!sentences || sentences.length < 4) return [normalized];

  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) {
    paragraphs.push(sentences.slice(i, i + 3).join(" ").trim());
  }
  return paragraphs;
}

export function cleanWord(raw: string): string {
  return raw.replace(/^[^a-zA-Z'-]+|[^a-zA-Z'-]+$/g, "");
}

export function isTranslatableWord(word: string): boolean {
  return /^[a-zA-Z][a-zA-Z'-]*$/.test(word);
}

export function isSentenceStart(textBefore: string): boolean {
  const trimmed = textBefore.trimEnd();
  if (trimmed === "") return true;
  return /[.!?]["')\]]*\s*$/.test(trimmed);
}

/** Nome próprio: maiúscula no meio da frase (não no início). */
export function isProperNoun(word: string, textBefore: string): boolean {
  const cleaned = cleanWord(word);
  if (!cleaned || !/^[A-Z]/.test(cleaned)) return false;
  if (cleaned === "I") return false;
  if (isSentenceStart(textBefore)) return false;
  return true;
}

/** Frase que contém a posição indicada por textBefore. */
export function getSentenceAt(
  paragraph: string,
  textBefore: string,
): string {
  const pos = textBefore.length;
  const sentences =
    paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [paragraph];

  let offset = 0;
  for (const sentence of sentences) {
    const end = offset + sentence.length;
    if (pos <= end) return sentence.trim();
    offset = end;
  }

  return paragraph.trim();
}

export interface SentenceWordSpan {
  sentenceIndex: number;
  wordIndexInSentence: number;
}

/** Localiza frase e índice da palavra dentro dela (para seleção em trecho). */
export function getSentenceWordSpan(
  paragraph: string,
  textBefore: string,
): SentenceWordSpan {
  const pos = textBefore.length;
  const sentences =
    paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [paragraph];

  let offset = 0;
  for (let s = 0; s < sentences.length; s++) {
    const sentence = sentences[s]!;
    const end = offset + sentence.length;
    if (pos <= end) {
      const beforeInSentence = textBefore.slice(offset);
      const wordIndexInSentence = (
        beforeInSentence.match(/[a-zA-Z][a-zA-Z'-]*/g) ?? []
      ).length;
      return { sentenceIndex: s, wordIndexInSentence };
    }
    offset = end;
  }

  const wordIndexInSentence = (
    textBefore.match(/[a-zA-Z][a-zA-Z'-]*/g) ?? []
  ).length;

  return {
    sentenceIndex: Math.max(0, sentences.length - 1),
    wordIndexInSentence,
  };
}

export function getWordsInSentence(sentence: string): string[] {
  return sentence.match(/[a-zA-Z][a-zA-Z'-]*/g) ?? [];
}

export function isProperNounInSentence(
  sentence: string,
  wordIndex: number,
  word: string,
): boolean {
  const words = getWordsInSentence(sentence);
  let textBefore = "";
  for (let i = 0; i < wordIndex; i++) {
    textBefore += words[i] ?? "";
    textBefore += " ";
  }
  return isProperNoun(word, textBefore);
}
