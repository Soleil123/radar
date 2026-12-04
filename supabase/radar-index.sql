-- Index sémantique uniquement : Airtable reste la base métier des fiches.
-- Exécuter dans le SQL Editor Supabase avant de publier les workflows n8n.
-- text-embedding-3-small produit 1536 dimensions.
create extension if not exists vector with schema extensions;

create table if not exists public.radar_index (
  airtable_record_id text primary key,
  id_metier text,
  titre text not null,
  embedding extensions.vector(1536) not null,
  indexe_le timestamptz not null default now()
);

-- Aucun accès public : les requêtes du workflow passent avec une clé serveur
-- (service_role) stockée dans les credentials n8n.
alter table public.radar_index enable row level security;

create or replace function public.match_radar(
  query_embedding extensions.vector(1536),
  seuil double precision,
  nb integer,
  exclude_record_id text
)
returns table (
  airtable_record_id text,
  id_metier text,
  titre text,
  score_similarite double precision
)
language sql stable
as $$
  select r.airtable_record_id, r.id_metier, r.titre,
         (1 - (r.embedding <=> query_embedding))::double precision
  from public.radar_index r
  where r.airtable_record_id <> exclude_record_id
    and 1 - (r.embedding <=> query_embedding) >= seuil
  order by r.embedding <=> query_embedding
  limit least(greatest(nb, 1), 20);
$$;

-- Garder les accès à cette table côté serveur n8n. Ne jamais exposer
-- la clé service_role Supabase dans l’application ou un navigateur.
