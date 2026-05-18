"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/components/SupabaseProvider";
import { createStory } from "@/lib/data/stories";
import { extractTextFromPdf } from "@/lib/pdf";
import { normalizeContent } from "@/lib/text";

interface PdfUploaderProps {
  onUploaded?: () => void;
}

export function PdfUploader({ onUploaded }: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { ready } = useDatabase();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Envie um arquivo PDF.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const raw = await extractTextFromPdf(file);
      const content = normalizeContent(raw);

      if (!content || content.length < 20) {
        setError(
          "Não foi possível extrair texto deste PDF. Tente um PDF com texto selecionável (não só imagem).",
        );
        return;
      }

      const title = file.name.replace(/\.pdf$/i, "") || "Meu PDF";
      const story = await createStory({ title, content, source: "pdf" });

      onUploaded?.();
      router.push(`/read/${story.id}`);
    } catch (err) {
      console.error(err);
      setError("Erro ao ler ou salvar o PDF. Tente novamente.");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        disabled={!ready || loading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      <div className="text-center">
        <p className="mb-1 text-lg font-medium text-white">Importar PDF</p>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Abra o texto completo e toque nas palavras para traduzir
        </p>

        <button
          type="button"
          disabled={loading || !ready}
          onClick={() => inputRef.current?.click()}
          className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Lendo PDF..." : "Escolher PDF"}
        </button>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}

