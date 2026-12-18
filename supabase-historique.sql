-- Historique des records (pour le graphique d'évolution). À lancer une fois.
create table if not exists public.score_history (
  id    bigint generated always as identity primary key,
  game  text not null check (game in ('t','rn')),
  pid   text not null,
  name  text not null,
  best  integer not null,
  at    timestamptz not null default now()
);
create index if not exists score_history_at on public.score_history (at);
alter table public.score_history enable row level security;
grant select on public.score_history to anon, authenticated;
drop policy if exists "lecture publique" on public.score_history;
create policy "lecture publique" on public.score_history for select using (true);

-- Point de départ : les meilleurs scores actuels (une seule fois).
insert into public.score_history (game, pid, name, best, at)
select 't', id, name, best, updated_at from public.scores
where not exists (select 1 from public.score_history);
insert into public.score_history (game, pid, name, best, at)
select 'rn', id, name, best, updated_at from public.scores_rn
where not exists (select 1 from public.score_history where game = 'rn');

-- Turbulences : enregistre le score et, si c'est un nouveau record, l'ajoute à l'historique.
create or replace function public.submit_score(p_name text, p_score integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(btrim(p_name), 20);
  v_id   text := lower(regexp_replace(v_name, '\s+', ' ', 'g'));
  v_old  integer;
  v_best integer;
begin
  if v_name = '' or p_score is null or p_score < 0 or p_score > 200000 then
    raise exception 'score invalide';
  end if;
  select best into v_old from scores where id = v_id;
  insert into scores as s (id, name, best, plays, updated_at)
  values (v_id, v_name, p_score, 1, now())
  on conflict (id) do update
    set best = greatest(s.best, excluded.best), plays = s.plays + 1,
        name = excluded.name, updated_at = now()
  returning best into v_best;
  if v_old is null or p_score > v_old then
    insert into score_history (game, pid, name, best) values ('t', v_id, v_name, p_score);
  end if;
  return v_best;
end;
$$;
revoke all on function public.submit_score(text, integer) from public;
grant execute on function public.submit_score(text, integer) to anon, authenticated;

-- Rase-Nuages : idem.
create or replace function public.submit_score_rn(p_name text, p_score integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(btrim(p_name), 20);
  v_id   text := lower(regexp_replace(v_name, '\s+', ' ', 'g'));
  v_old  integer;
  v_best integer;
begin
  if v_name = '' or p_score is null or p_score < 0 or p_score > 10000 then
    raise exception 'score invalide';
  end if;
  select best into v_old from scores_rn where id = v_id;
  insert into scores_rn as s (id, name, best, plays, updated_at)
  values (v_id, v_name, p_score, 1, now())
  on conflict (id) do update
    set best = greatest(s.best, excluded.best), plays = s.plays + 1,
        name = excluded.name, updated_at = now()
  returning best into v_best;
  if v_old is null or p_score > v_old then
    insert into score_history (game, pid, name, best) values ('rn', v_id, v_name, p_score);
  end if;
  return v_best;
end;
$$;
revoke all on function public.submit_score_rn(text, integer) from public;
grant execute on function public.submit_score_rn(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
