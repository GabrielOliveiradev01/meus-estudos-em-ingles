import { NextRequest, NextResponse } from "next/server";
import { translateWord } from "@/lib/translate-service";

export async function GET(request: NextRequest) {
  const word = request.nextUrl.searchParams.get("word")?.trim();
  const context = request.nextUrl.searchParams.get("context")?.trim();
  const includeSentence =
    request.nextUrl.searchParams.get("includeSentence") === "1";

  if (!word) {
    return NextResponse.json({ error: "Palavra obrigatória" }, { status: 400 });
  }

  try {
    const result = await translateWord(word, context, { includeSentence });

    return NextResponse.json({
      word,
      translation: result.translation,
      ...(includeSentence && result.contextTranslation
        ? { contextTranslation: result.contextTranslation }
        : {}),
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível traduzir esta palavra. Tente novamente." },
      { status: 404 },
    );
  }
}
