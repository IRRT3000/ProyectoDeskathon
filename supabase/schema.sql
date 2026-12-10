-- Tablas de EVENTO.AI. Pegar completo en Supabase > SQL Editor > Run.
-- Los nombres y valores deben coincidir con lib/schema.ts.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  admin_token text not null unique,
  state text not null default 'borrador' check (state in ('borrador', 'publicado')),
  title text,
  description text,
  date date,
  -- Texto "HH:MM" para que llegue igual que en lib/schema.ts.
  time text check (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  timezone text not null default 'America/Mexico_City',
  place_name text,
  address text,
  bring_items text[] not null default '{}',
  capacity integer check (capacity > 0),
  rsvp_open boolean not null default true,
  design jsonb,
  created_at timestamptz not null default now(),
  -- Un evento publicado siempre está completo.
  check (
    state = 'borrador'
    or (title is not null and date is not null and time is not null
        and address is not null and design is not null)
  )
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  name_key text not null,
  status text not null check (status in ('si', 'no', 'talvez')),
  party_size integer not null default 1 check (party_size between 1 and 20),
  source text not null check (source in ('chat', 'web')),
  rsvp_token text unique,
  created_at timestamptz not null default now()
);
create index guests_event_id_idx on public.guests (event_id);
-- Una persona aparece una sola vez por captura.
create unique index guests_chat_unico on public.guests (event_id, name_key)
  where source = 'chat';

create table public.agent_log (
  id bigint generated always as identity primary key,
  event_id uuid not null references public.events (id) on delete cascade,
  agent text not null check (agent in ('extractor', 'verificador', 'disenador', 'anfitrion')),
  action text not null check (action in ('inicio', 'fin', 'pregunta', 'regreso', 'cambio', 'error')),
  detail text not null,
  created_at timestamptz not null default now()
);
create index agent_log_event_id_idx on public.agent_log (event_id, id);

-- Solo el servidor (llave secreta) lee y escribe. RLS activo y sin políticas:
-- la llave pública no puede ver nada.
alter table public.events enable row level security;
alter table public.guests enable row level security;
alter table public.agent_log enable row level security;

revoke all on public.events, public.guests, public.agent_log from anon, authenticated;
grant select, insert, update, delete
  on public.events, public.guests, public.agent_log to service_role;
