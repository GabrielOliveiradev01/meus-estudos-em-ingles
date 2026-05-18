# English Stories

App para aprender inglês lendo histórias e PDFs. Toque em qualquer palavra para ver a tradução em português.

## Como usar

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

### Funcionalidades

- **Histórias em inglês** — exemplos prontos e gerador de histórias curtas
- **Importar PDF** — extrai o texto e abre para leitura
- **Toque na palavra** — traduz apenas a palavra clicada (EN → PT-BR)
- **Minhas palavras** — salva vocabulário que você não conhecia

### PDFs com imagem

PDFs escaneados (só imagem) não têm texto extraível. Use PDFs com texto selecionável.

## Tecnologias

- Next.js 15 + React 19
- pdf.js para leitura de PDF
- MyMemory API para tradução gratuita
