-- Lornet Games schema: announcements, polls, votes, favorites.
-- Admin is identified by email so it works with Supabase Auth out of the box.

create extension if not exists pgcrypto;

create table if not exists public.games_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  tag text not null default 'Info' check (tag in ('Info', 'Update', 'Event')),
  link text,
  active boolean not null default true,
  pinned boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.games_polls (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  status text not null default 'active' check (status in ('active', 'closed')),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.games_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.games_polls(id) on delete cascade,
  label text not null,
  genre text not null default '',
  notes text not null default '',
  added boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.games_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.games_polls(id) on delete cascade,
  option_id uuid not null references public.games_poll_options(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, user_id)
);

create table if not exists public.games_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  game_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, game_slug)
);

create or replace function public.games_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'lolfaw99@gmail.com';
$$;

grant execute on function public.games_is_admin() to anon, authenticated;

-- Vote tallies are public, but individual votes are private.
create or replace view public.games_poll_tallies
with (security_invoker = false) as
select poll_id, option_id, count(*)::integer as votes
from public.games_poll_votes
group by poll_id, option_id;

alter table public.games_announcements enable row level security;
alter table public.games_polls enable row level security;
alter table public.games_poll_options enable row level security;
alter table public.games_poll_votes enable row level security;
alter table public.games_favorites enable row level security;

grant select on public.games_announcements, public.games_polls, public.games_poll_options to anon, authenticated;
grant select on public.games_poll_tallies to anon, authenticated;
grant select, insert, update, delete on public.games_announcements, public.games_polls, public.games_poll_options to authenticated;
grant select, insert, update, delete on public.games_poll_votes, public.games_favorites to authenticated;

-- Announcements: everyone can read; only the admin can change them.
drop policy if exists "announcements are public" on public.games_announcements;
create policy "announcements are public" on public.games_announcements for select using (true);
drop policy if exists "admins manage announcements" on public.games_announcements;
create policy "admins manage announcements" on public.games_announcements for all to authenticated using (public.games_is_admin()) with check (public.games_is_admin());

-- Polls and options: everyone can read; only the admin can change them.
drop policy if exists "polls are public" on public.games_polls;
create policy "polls are public" on public.games_polls for select using (true);
drop policy if exists "admins manage polls" on public.games_polls;
create policy "admins manage polls" on public.games_polls for all to authenticated using (public.games_is_admin()) with check (public.games_is_admin());

drop policy if exists "poll options are public" on public.games_poll_options;
create policy "poll options are public" on public.games_poll_options for select using (true);
drop policy if exists "admins manage poll options" on public.games_poll_options;
create policy "admins manage poll options" on public.games_poll_options for all to authenticated using (public.games_is_admin()) with check (public.games_is_admin());

-- Votes: signed-in users see and change only their own vote.
drop policy if exists "users read own vote" on public.games_poll_votes;
create policy "users read own vote" on public.games_poll_votes for select to authenticated using (auth.uid() = user_id);
drop policy if exists "users cast own vote" on public.games_poll_votes;
create policy "users cast own vote" on public.games_poll_votes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "users update own vote" on public.games_poll_votes;
create policy "users update own vote" on public.games_poll_votes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "users delete own vote" on public.games_poll_votes;
create policy "users delete own vote" on public.games_poll_votes for delete to authenticated using (auth.uid() = user_id);

-- Favorites: private to each user.
drop policy if exists "users read own favorites" on public.games_favorites;
create policy "users read own favorites" on public.games_favorites for select to authenticated using (auth.uid() = user_id);
drop policy if exists "users add own favorites" on public.games_favorites;
create policy "users add own favorites" on public.games_favorites for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "users remove own favorites" on public.games_favorites;
create policy "users remove own favorites" on public.games_favorites for delete to authenticated using (auth.uid() = user_id);

-- Seed one announcement and one poll (only when the tables are empty).
insert into public.games_announcements (title, body, tag, active, pinned)
select 'Welcome to Lornet Games', 'Instant-play games, zero downloads. Try a random pick, save your favourites, and vote for what we build next.', 'Update', true, true
where not exists (select 1 from public.games_announcements);

do $$
declare
  v_poll_id uuid;
begin
  if not exists (select 1 from public.games_polls) then
    insert into public.games_polls (question, status) values ('Which game should we add next?', 'active') returning id into v_poll_id;
    insert into public.games_poll_options (poll_id, label, genre, notes, position) values
      (v_poll_id, 'Laser Maze', 'Puzzle', 'Dodge shifting laser beams and reach the exit.', 0),
      (v_poll_id, 'Mini Golf Madness', 'Sports', 'Wacky courses with portals and moving walls.', 1),
      (v_poll_id, 'Ninja Reflex', 'Action', 'Quick-time dodging and slicing in one tap.', 2),
      (v_poll_id, 'Drift Kart 2D', 'Racing', 'Slide around corners to charge boosts.', 3);
  end if;
end
$$;
