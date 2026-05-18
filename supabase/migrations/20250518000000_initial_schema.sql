-- Histórias do usuário (PDFs e geradas)
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  content text not null,
  source text not null check (source in ('generated', 'pdf')),
  created_at timestamptz not null default now()
);

-- Vocabulário salvo
create table public.saved_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  word text not null,
  translation text not null,
  story_id text not null,
  story_title text not null,
  is_proper_noun boolean not null default false,
  saved_at timestamptz not null default now(),
  unique (user_id, word)
);

create index stories_user_id_idx on public.stories (user_id);
create index stories_created_at_idx on public.stories (created_at desc);
create index saved_words_user_id_idx on public.saved_words (user_id);
create index saved_words_saved_at_idx on public.saved_words (saved_at desc);

alter table public.stories enable row level security;
alter table public.saved_words enable row level security;

create policy "stories_select_own"
  on public.stories for select
  using (auth.uid() = user_id);

create policy "stories_insert_own"
  on public.stories for insert
  with check (auth.uid() = user_id);

create policy "stories_update_own"
  on public.stories for update
  using (auth.uid() = user_id);

create policy "stories_delete_own"
  on public.stories for delete
  using (auth.uid() = user_id);

create policy "words_select_own"
  on public.saved_words for select
  using (auth.uid() = user_id);

create policy "words_insert_own"
  on public.saved_words for insert
  with check (auth.uid() = user_id);

create policy "words_update_own"
  on public.saved_words for update
  using (auth.uid() = user_id);

create policy "words_delete_own"
  on public.saved_words for delete
  using (auth.uid() = user_id);
