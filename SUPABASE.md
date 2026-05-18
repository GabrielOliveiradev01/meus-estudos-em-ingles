# Configurar Supabase

## 1. Criar projeto

1. Acesse [supabase.com/dashboard](https://supabase.com/dashboard)
2. **New project** → escolha nome e senha do banco

## 2. Rodar o SQL (criar tabelas)

No painel: **SQL Editor** → **New query** → cole o conteúdo de:

`supabase/migrations/20250518000000_initial_schema.sql`

Clique em **Run**.

## 3. Ativar login anônimo (obrigatório para nuvem simples)

**Authentication** → **Providers** → **Anonymous sign-ins** → **Enable**

Sem isso o app salva no navegador até você ativar. Alternativa: adicionar
`SUPABASE_SERVICE_ROLE_KEY` no `.env.local` (Settings → API → **service_role**).

## 4. Copiar chaves da API

**Settings** → **API**:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **publishable** ou **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 5. Configurar o app

```bash
cp .env.local.example .env.local
```

Edite `.env.local` com suas chaves e reinicie:

```bash
rm -rf .next
npm run dev
```

## O que fica no banco

| Tabela | Conteúdo |
|--------|----------|
| `stories` | PDFs e histórias geradas |
| `saved_words` | Vocabulário salvo |

Histórias embutidas (exemplos) continuam no código. Dados antigos do navegador são migrados automaticamente na primeira conexão.
