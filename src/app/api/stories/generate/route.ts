import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { generateStory } from "@/lib/story-generator";
import { isOpenAIConfigured } from "@/lib/openai";
import {
  STORY_PAGE_COUNT,
  joinStoryPages,
} from "@/lib/story-format";

function buildSystemPrompt(reviewWords: string[]): string {
  const reviewBlock =
    reviewWords.length > 0
      ? `
VOCABULARY REVIEW (mandatory):
The learner saved these English words because they do NOT know them yet.
You MUST use EVERY word below naturally across the full story (spread over all ${STORY_PAGE_COUNT} pages, at least once each):
${reviewWords.map((w) => `- ${w}`).join("\n")}
Do not list them; weave them into dialogue and narration. Page 1 stays simpler (A2) but still includes several review words.`
      : `
VOCABULARY: No saved words yet — page 1 must be very simple (A1–A2), short sentences, common words only.`;

  return `You write English stories for Brazilian Portuguese speakers learning English.
Rules:
- Clear, natural English (A2–B1 level unless the user asks otherwise)
- Exactly ${STORY_PAGE_COUNT} pages; each page is one chapter with 2–4 short paragraphs
- About 120–180 words per page
- Past or present tense, consistent throughout
- Engaging narrative based on the user's summary
- No bullet lists in the story body
${reviewBlock}

Respond ONLY with valid JSON:
{"title":"English title here","pages":["full text of page 1...","page 2...", ...]}
Exactly ${STORY_PAGE_COUNT} strings in the "pages" array. Use \\n\\n between paragraphs inside each page.`;
}

function parseGeneratedStory(raw: string): { title: string; content: string } {
  const parsed = JSON.parse(raw) as {
    title?: string;
    content?: string;
    pages?: string[];
  };

  const title = parsed.title?.trim();
  let pages = parsed.pages?.map((p) => p.trim().replace(/\\n/g, "\n")).filter(Boolean);

  if ((!pages || pages.length === 0) && parsed.content?.trim()) {
    pages = [parsed.content.trim().replace(/\\n/g, "\n")];
  }

  if (!title || !pages || pages.length === 0) {
    throw new Error("História inválida");
  }

  while (pages.length < STORY_PAGE_COUNT) {
    pages.push(
      `The story continues. The characters reflect on what happened and prepare for what comes next.`,
    );
  }

  if (pages.length > STORY_PAGE_COUNT) {
    pages = pages.slice(0, STORY_PAGE_COUNT);
  }

  const content = joinStoryPages(pages);
  if (content.length < 400) {
    throw new Error("História muito curta");
  }

  return { title, content };
}

export async function POST(request: NextRequest) {
  let summary = "";
  let reviewWords: string[] = [];

  try {
    const body = (await request.json()) as {
      summary?: string;
      reviewWords?: string[];
    };
    summary = body.summary?.trim() ?? "";
    reviewWords = Array.isArray(body.reviewWords)
      ? [...new Set(body.reviewWords.map((w) => w.trim()).filter(Boolean))].slice(
          0,
          40,
        )
      : [];
  } catch {
    summary = "";
  }

  if (summary.length < 10) {
    return NextResponse.json(
      {
        error:
          "Descreva em poucas linhas o que você quer na história (mínimo 10 caracteres).",
      },
      { status: 400 },
    );
  }

  if (summary.length > 800) {
    return NextResponse.json(
      { error: "Resumo muito longo. Use no máximo 800 caracteres." },
      { status: 400 },
    );
  }

  if (!isOpenAIConfigured()) {
    const fallback = generateStory(summary, reviewWords);
    return NextResponse.json({ ...fallback, source: "template" });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const systemPrompt = buildSystemPrompt(reviewWords);

  const userParts = [
    `Write a ${STORY_PAGE_COUNT}-page English story based on this idea:`,
    summary,
  ];
  if (reviewWords.length > 0) {
    userParts.push(
      "",
      `Remember: include ALL these words: ${reviewWords.join(", ")}`,
    );
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.85,
      max_tokens: 12000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userParts.join("\n") },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("Resposta vazia da OpenAI");

    const story = parseGeneratedStory(raw);
    return NextResponse.json({
      ...story,
      source: "openai",
      reviewWordsUsed: reviewWords,
    });
  } catch (err) {
    console.error("OpenAI generate:", err);
    const fallback = generateStory(summary, reviewWords);
    return NextResponse.json({
      ...fallback,
      source: "template",
      warning: "OpenAI indisponível; história modelo usada.",
    });
  }
}
