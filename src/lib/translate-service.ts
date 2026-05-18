import OpenAI from "openai";
import { isOpenAIConfigured } from "@/lib/openai";

const MYMEMORY_WARNING = /MYMEMORY WARNING|QUOTA|USAGE LIMIT/i;

export function sanitizeTranslation(
  raw: string | undefined,
  word: string,
): string | null {
  if (!raw) return null;

  let text = raw.trim();
  if (!text || MYMEMORY_WARNING.test(text)) return null;

  text = text.replace(/\s*\([A-Z]{2}(-[A-Z]{2})?\)\s*$/i, "");
  text = text.split("|")[0]?.trim() ?? "";
  text = text.replace(/^["""']|["""']$/g, "");

  if (!text) return null;
  if (text.toLowerCase() === word.toLowerCase()) return null;

  return text;
}

async function translateGoogle(text: string): Promise<string | null> {
  const url = new URL(
    "https://translate.googleapis.com/translate_a/single",
  );
  url.searchParams.set("client", "gtx");
  url.searchParams.set("sl", "en");
  url.searchParams.set("tl", "pt");
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", text);

  const response = await fetch(url.toString(), {
    headers: { "User-Agent": "Mozilla/5.0" },
    cache: "no-store",
  });

  if (!response.ok) return null;

  const data = (await response.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

  const parts = data[0] as [string, string, unknown, unknown, number][];
  return parts.map((chunk) => chunk[0]).join("").trim() || null;
}

async function translateMyMemory(text: string): Promise<string | null> {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", "en|pt-BR");

  const response = await fetch(url.toString(), { cache: "no-store" });
  if (!response.ok) return null;

  const data = (await response.json()) as {
    responseData?: { translatedText?: string };
  };

  return data.responseData?.translatedText?.trim() ?? null;
}

const COMMON: Record<string, string> = {
  the: "o / a",
  a: "um / uma",
  an: "um / uma",
  and: "e",
  or: "ou",
  but: "mas",
  not: "não",
  of: "de",
  to: "para",
  in: "em",
  on: "em / sobre",
  at: "em",
  by: "por",
  for: "para",
  with: "com",
  from: "de",
  is: "é",
  are: "são",
  was: "era / foi",
  were: "eram / foram",
  be: "ser",
  been: "sido",
  have: "ter",
  has: "tem",
  had: "tinha / teve",
  do: "fazer",
  does: "faz",
  did: "fez",
  will: "vai",
  would: "iria",
  can: "pode",
  could: "poderia",
  should: "deveria",
  may: "pode",
  might: "poderia",
  must: "deve",
  i: "eu",
  you: "você",
  he: "ele",
  she: "ela",
  it: "isso",
  we: "nós",
  they: "eles / elas",
  my: "meu / minha",
  your: "seu / sua",
  his: "dele",
  her: "dela",
  their: "deles",
  this: "isto",
  that: "aquilo",
  these: "estes",
  those: "aqueles",
  what: "o que",
  when: "quando",
  where: "onde",
  who: "quem",
  why: "por que",
  how: "como",
};

async function translateOpenAI(word: string, context?: string): Promise<string | null> {
  if (!isOpenAIConfigured()) return null;

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const prompt = context
    ? `Translate the English word "${word}" to Brazilian Portuguese. Context sentence: "${context}". Reply with ONLY the translation, no explanation.`
    : `Translate the English word "${word}" to Brazilian Portuguese. Reply with ONLY the translation.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 60,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = completion.choices[0]?.message?.content?.trim();
    return sanitizeTranslation(raw, word);
  } catch {
    return null;
  }
}

async function translateDirect(word: string, context?: string): Promise<string | null> {
  const lower = word.toLowerCase();

  if (COMMON[lower]) return COMMON[lower];

  const providers = [
    () => translateGoogle(word),
    () => translateMyMemory(word),
    () => translateOpenAI(word, context),
  ];

  for (const provider of providers) {
    const raw = await provider();
    const clean = sanitizeTranslation(raw ?? undefined, word);
    if (clean) return clean;
  }

  return null;
}

/** Traduz palavra; contexto só ajuda desambiguação (não retorna frase inteira por padrão). */
export async function translateWord(
  word: string,
  context?: string,
  options?: { includeSentence?: boolean },
): Promise<{
  translation: string;
  contextTranslation?: string;
}> {
  const translation = await translateDirect(word, context);
  if (!translation) {
    throw new Error("Tradução não encontrada");
  }

  if (!options?.includeSentence) {
    return { translation };
  }

  const trimmedContext = context?.trim();
  if (!trimmedContext || trimmedContext.length <= word.length + 2) {
    return { translation };
  }

  const contextRaw =
    (await translateGoogle(trimmedContext)) ??
    (await translateMyMemory(trimmedContext));

  const contextTranslation = contextRaw?.trim() || undefined;

  return { translation, contextTranslation };
}
