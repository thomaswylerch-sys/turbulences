-- Turbulences : table des scores + fonction d'enregistrement.
-- À coller une seule fois dans Supabase > SQL Editor > New query > Run.

create table if not exists public.scores (
  id         text primary key,             -- prénom normalisé (minuscules, sans accents)
  name       text not null,
  best       integer not null default 0,
  plays      integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.scores enable row level security;

-- Tout le monde peut lire le classement.
-- Les nouveaux projets n'accordent plus ce droit par défaut.
grant select on public.scores to anon, authenticated;

drop policy if exists "lecture publique" on public.scores;
create policy "lecture publique" on public.scores for select using (true);

-- Aucune écriture directe : on passe uniquement par la fonction ci-dessous,
-- qui garde le meilleur score et refuse les valeurs absurdes.
create or replace function public.submit_score(p_name text, p_score integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := left(btrim(p_name), 20);
  v_id   text := lower(regexp_replace(v_name, '\s+', ' ', 'g'));
  v_best integer;
begin
  if v_name = '' or p_score is null or p_score < 0 or p_score > 200000 then
    raise exception 'score invalide';
  end if;
  insert into scores as s (id, name, best, plays, updated_at)
  values (v_id, v_name, p_score, 1, now())
  on conflict (id) do update
    set best = greatest(s.best, excluded.best),
        plays = s.plays + 1,
        name = excluded.name,
        updated_at = now()
  returning best into v_best;
  return v_best;
end;
$$;

revoke all on function public.submit_score(text, integer) from public;
grant execute on function public.submit_score(text, integer) to anon, authenticated;
