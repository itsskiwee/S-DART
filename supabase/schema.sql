-- Shared public Object Remix submissions. Run only in the Supabase project selected for S-DART.
create extension if not exists vector with schema extensions;

create table if not exists public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  title text not null check (char_length(title) between 1 and 100),
  description text not null check (char_length(description) between 20 and 8000),
  prompt text not null default '' check (char_length(prompt) <= 1000),
  mission_id text not null default 'free-build' check (char_length(mission_id) <= 80),
  creation_intent text not null default 'Useful invention' check (creation_intent in ('Useful invention', 'Art or showcase piece', 'Something unexpected')),
  build_status text not null default 'Proposed design' check (build_status in ('Proposed design', 'Physical build completed')),
  assisted boolean not null default false,
  embedding extensions.vector(384) not null,
  embedding_model text not null default 'Supabase/gte-small',
  score_json jsonb not null default '{}'::jsonb,
  originality_provisional boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists challenge_submissions_embedding_hnsw
  on public.challenge_submissions using hnsw (embedding extensions.vector_cosine_ops);
create index if not exists challenge_submissions_created_at
  on public.challenge_submissions (created_at desc);

alter table public.challenge_submissions enable row level security;
grant select on public.challenge_submissions to anon, authenticated;
grant insert, delete on public.challenge_submissions to authenticated;

create policy "published ideas are visible to everyone"
  on public.challenge_submissions for select to anon, authenticated using (true);
create policy "participants can submit as themselves"
  on public.challenge_submissions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "participants can remove their own ideas"
  on public.challenge_submissions for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.score_submission_rarity()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
declare
  pool_count integer;
  nearest_similarity real;
begin
  select count(*)::integer into pool_count from public.challenge_submissions;
  select (1 - (s.embedding <=> new.embedding))::real
    into nearest_similarity
    from public.challenge_submissions s
    order by s.embedding <=> new.embedding
    limit 1;
  nearest_similarity := coalesce(nearest_similarity, 0);
  new.originality_provisional := pool_count < 3;
  new.score_json := jsonb_build_object(
    'originalityPoints', case when pool_count < 3 then null else greatest(0, least(35, round((1 - nearest_similarity) * 35)::integer)) end,
    'originalityOutOf', 35,
    'nearestSimilarity', nearest_similarity,
    'comparisonCount', pool_count
  );
  return new;
end;
$$;

create trigger challenge_submissions_score_rarity
  before insert on public.challenge_submissions
  for each row execute function public.score_submission_rarity();
revoke all on function public.score_submission_rarity() from public, anon, authenticated;

create or replace function public.find_similar_submissions(
  query_embedding extensions.vector(384),
  result_limit integer default 5
)
returns table (
  id uuid, title text, description text, display_name text,
  creation_intent text, build_status text, similarity real
)
language sql stable security invoker
set search_path = public, extensions
as $$
  select s.id, s.title, s.description, s.display_name, s.creation_intent,
         s.build_status, greatest(0, least(1, (1 - (s.embedding <=> query_embedding))::real)) as similarity
  from public.challenge_submissions s
  order by s.embedding <=> query_embedding
  limit greatest(1, least(result_limit, 10));
$$;
grant execute on function public.find_similar_submissions(extensions.vector, integer) to anon, authenticated;
