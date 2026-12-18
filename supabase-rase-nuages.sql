-- Rase-Nuages : table des scores + fonction d'enregistrement (même principe que Turbulences).
create table if not exists public.scores_rn (
  id text primary key, name text not null,
  best integer not null default 0, plays integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.scores_rn enable row level security;
grant select on public.scores_rn to anon, authenticated;
drop policy if exists "lecture publique" on public.scores_rn;
create policy "lecture publique" on public.scores_rn for select using (true);

create or replace function public.submit_score_rn(p_name text, p_score integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(btrim(p_name), 20);
  v_id   text := lower(regexp_replace(v_name, '\s+', ' ', 'g'));
  v_best integer;
begin
  if v_name = '' or p_score is null or p_score < 0 or p_score > 10000 then
    raise exception 'score invalide';
  end if;
  insert into scores_rn as s (id, name, best, plays, updated_at)
  values (v_id, v_name, p_score, 1, now())
  on conflict (id) do update
    set best = greatest(s.best, excluded.best), plays = s.plays + 1,
        name = excluded.name, updated_at = now()
  returning best into v_best;
  return v_best;
end;
$$;
revoke all on function public.submit_score_rn(text, integer) from public;
grant execute on function public.submit_score_rn(text, integer) to anon, authenticated;
