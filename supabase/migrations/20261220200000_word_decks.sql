create table public.word_decks (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 60),
 cards jsonb not null default '[]'::jsonb check (jsonb_typeof(cards)='array' and jsonb_array_length(cards)<=500 and octet_length(cards::text)<=1000000),
 revision integer not null default 1,
 created_at timestamptz not null default now()
);
create unique index word_decks_name on public.word_decks(owner_id,lower(btrim(name)));
alter table public.word_decks enable row level security;
revoke all on public.word_decks from public,anon,authenticated;
grant select,insert,delete,update(name,cards,revision) on public.word_decks to authenticated;
create policy own_word_decks on public.word_decks for all to authenticated
using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
