-- =====================================================================
-- Espacio · esquema de base de datos para Supabase
-- Pegalo entero en Supabase → SQL Editor → New query → Run.
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Miembros del equipo: solo estos emails pueden ver y editar el espacio
-- ---------------------------------------------------------------------
create table if not exists public.allowed_emails (
  email text primary key
);

-- ⚠️ Cambiá estos emails por los del equipo (en minúscula)
insert into public.allowed_emails (email) values
  ('gonza@tudominio.com'),
  ('companero1@tudominio.com'),
  ('companero2@tudominio.com')
on conflict do nothing;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.allowed_emails
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------
-- Perfiles (nombre visible de cada persona)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default ''
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    initcap(split_part(new.email, '@', 1)),
    lower(new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Páginas (árbol: cada página puede tener una página padre)
-- ---------------------------------------------------------------------
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.pages (id) on delete cascade,
  title text not null default '',
  icon text,
  position double precision not null default 0,
  content jsonb,
  content_text text not null default '',
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pages_parent_idx on public.pages (parent_id, position);
create index if not exists pages_title_trgm on public.pages using gin (title gin_trgm_ops);
create index if not exists pages_text_trgm on public.pages using gin (content_text gin_trgm_ops);

create or replace function public.touch_page()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

drop trigger if exists pages_touch on public.pages;
create trigger pages_touch
  before insert or update on public.pages
  for each row execute function public.touch_page();

-- ---------------------------------------------------------------------
-- Favoritos (cada persona tiene los suyos)
-- ---------------------------------------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  page_id uuid not null references public.pages (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, page_id)
);

-- ---------------------------------------------------------------------
-- Tareas
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  assignee_id uuid references public.profiles (id) on delete set null,
  due_date date,
  page_id uuid references public.pages (id) on delete set null,
  position double precision not null default 0,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists tasks_status_idx on public.tasks (status, position);
create index if not exists tasks_page_idx on public.tasks (page_id);

-- ---------------------------------------------------------------------
-- Seguridad (RLS): solo miembros del equipo
-- ---------------------------------------------------------------------
alter table public.allowed_emails enable row level security;
alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.favorites enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "miembros ven perfiles" on public.profiles;
create policy "miembros ven perfiles" on public.profiles
  for select using (public.is_member());

drop policy if exists "cada uno edita su perfil" on public.profiles;
create policy "cada uno edita su perfil" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "miembros usan páginas" on public.pages;
create policy "miembros usan páginas" on public.pages
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists "miembros usan tareas" on public.tasks;
create policy "miembros usan tareas" on public.tasks
  for all using (public.is_member()) with check (public.is_member());

drop policy if exists "favoritos propios" on public.favorites;
create policy "favoritos propios" on public.favorites
  for all using (user_id = auth.uid() and public.is_member())
  with check (user_id = auth.uid() and public.is_member());

-- allowed_emails no tiene políticas: nadie la lee desde la app.
-- Se administra solo desde el panel de Supabase.

grant execute on function public.is_member() to authenticated;

-- ---------------------------------------------------------------------
-- Tiempo real: que los cambios de uno aparezcan en la pantalla de los otros
-- ---------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.pages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.tasks;
  exception when duplicate_object then null;
  end;
end $$;
