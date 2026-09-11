create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.level_for_xp(p_xp integer)
returns integer
language sql
immutable
set search_path = public, pg_temp
as $$
  select greatest(0, floor(coalesce(p_xp, 0) / 150.0))::integer;
$$;

create or replace function public.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$;

create or replace function public.is_teacher()
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'teacher'
  );
end;
$$;

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  return exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = auth.uid()
  );
end;
$$;

create or replace function public.is_group_admin(p_group_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  return exists (
    select 1 from public.group_members
    where group_id = p_group_id
      and user_id = auth.uid()
      and role in ('owner', 'admin')
  );
end;
$$;

create or replace function public.is_group_owner(p_group_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  return exists (
    select 1 from public.group_members
    where group_id = p_group_id
      and user_id = auth.uid()
      and role = 'owner'
  );
end;
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.is_teacher() from public, anon;
grant execute on function public.is_teacher() to authenticated;
revoke all on function public.is_group_admin(uuid) from public, anon;
revoke all on function public.is_group_owner(uuid) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_admin(uuid) to authenticated;
grant execute on function public.is_group_owner(uuid) to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  last_name text,
  full_name text,
  bio text,
  avatar_url text,
  learning_style text
    check (learning_style in ('visual', 'auditory', 'kinesthetic')),
  role text not null default 'user'
    check (role in ('user', 'teacher', 'admin')),
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0 check (streak >= 0),
  highest_streak integer not null default 0 check (highest_streak >= 0),
  last_activity_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null default 'Award',
  color text not null default 'bg-primary',
  category text not null default 'special'
    check (category in ('learning', 'streak', 'level', 'tools', 'special')),
  difficulty text not null default 'easy'
    check (difficulty in ('easy', 'medium', 'hard')),
  criteria jsonb not null default '{}'::jsonb,
  xp_reward integer not null default 0 check (xp_reward >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text,
  content text,
  content_path text,
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  learning_style text
    check (learning_style in ('visual', 'auditory', 'kinesthetic')),
  xp_reward integer not null default 10
    check (xp_reward between 0 and 1000),
  estimated_duration integer not null default 15
    check (estimated_duration between 1 and 600),
  tags text[] not null default '{}',
  is_published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed boolean not null default false,
  progress_percentage integer not null default 0
    check (progress_percentage between 0 and 100),
  time_spent integer not null default 0 check (time_spent >= 0),
  completed_at timestamptz,
  xp_awarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text,
  status text not null default 'todo'
    check (status in ('todo', 'in-progress', 'done')),
  task_priority text not null default 'medium'
    check (task_priority in ('low', 'medium', 'high')),
  due_date timestamptz,
  completed_at timestamptz,
  xp_awarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text,
  deadline timestamptz,
  completed boolean not null default false,
  xp_reward integer not null default 10
    check (xp_reward between 5 and 50 and xp_reward % 5 = 0),
  completed_at timestamptz,
  xp_awarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  content text not null,
  mood integer not null default 3 check (mood between 1 and 5),
  study_method text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_type text not null,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  focus_duration integer not null default 25
    check (focus_duration between 1 and 120),
  short_break_duration integer not null default 5
    check (short_break_duration between 1 and 60),
  long_break_duration integer not null default 15
    check (long_break_duration between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.method_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  method text not null
    check (method in (
      'pomodoro',
      'ambient_sounds',
      'mind_mapping'
    )),
  count integer not null default 0 check (count >= 0),
  last_used timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, method)
);

create table if not exists public.user_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id text not null references public.badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  topics text[] not null default '{}',
  is_private boolean not null default true,
  invite_code text not null unique
    check (invite_code ~ '^[A-Z0-9]{6,12}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.groups add column if not exists topics text[] not null default '{}';

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  likes integer not null default 0 check (likes >= 0),
  comments integer not null default 0 check (comments >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.group_post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.group_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.group_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.group_posts (id) on delete cascade,
  parent_id uuid references public.group_comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists group_comments_set_updated_at on public.group_comments;
create trigger group_comments_set_updated_at
  before update on public.group_comments
  for each row execute function public.set_updated_at();

create table if not exists public.group_activity (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_type text not null
    check (activity_type in ('post_created', 'session_completed', 'task_created', 'member_joined', 'resource_shared')),
  points integer not null default 0 check (points >= 0),
  metadata jsonb null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.group_activity enable row level security;

drop policy if exists group_activity_select on public.group_activity;
create policy group_activity_select on public.group_activity
  for select to authenticated
  using (
    public.is_group_member(group_id)
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.is_private = false
    )
    or public.is_admin()
  );

create index if not exists group_activity_group_created_idx
  on public.group_activity (group_id, created_at desc);

create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'ended', 'cancelled')),
  max_participants integer,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.live_sessions enable row level security;

drop policy if exists live_sessions_select on public.live_sessions;
create policy live_sessions_select on public.live_sessions
  for select to authenticated
  using (
    public.is_group_member(group_id)
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.is_private = false
    )
    or public.is_admin()
  );

drop policy if exists live_sessions_insert on public.live_sessions;
create policy live_sessions_insert on public.live_sessions
  for insert to authenticated
  with check (
    public.is_group_member(group_id)
    or public.is_admin()
  );

drop policy if exists live_sessions_update on public.live_sessions;
create policy live_sessions_update on public.live_sessions
  for update to authenticated
  using (
    created_by = auth.uid()
    or public.is_group_admin(group_id)
    or public.is_admin()
  )
  with check (
    (
      public.is_group_member(group_id)
      or public.is_admin()
    )
    and (
      created_by = auth.uid()
      or public.is_group_admin(group_id)
      or public.is_admin()
    )
  );

create index if not exists live_sessions_group_status_idx
  on public.live_sessions (group_id, status, starts_at desc);

create table if not exists public.live_session_participants (
  id uuid primary key default gen_random_uuid(),
  live_session_id uuid not null references public.live_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  unique (live_session_id, user_id)
);

alter table public.live_session_participants enable row level security;

drop policy if exists live_session_participants_select on public.live_session_participants;
create policy live_session_participants_select on public.live_session_participants
  for select to authenticated
  using (
    exists (
      select 1 from public.live_sessions ls
      where ls.id = live_session_id
        and (
          public.is_group_member(ls.group_id)
          or exists (
            select 1 from public.groups g
            where g.id = ls.group_id and g.is_private = false
          )
          or public.is_admin()
        )
    )
  );

drop policy if exists live_session_participants_insert on public.live_session_participants;
create policy live_session_participants_insert on public.live_session_participants
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.live_sessions ls
      where ls.id = live_session_id
        and (
          public.is_group_member(ls.group_id)
          or exists (
            select 1 from public.groups g
            where g.id = ls.group_id and g.is_private = false
          )
          or public.is_admin()
        )
    )
  );

create index if not exists live_session_participants_session_idx
  on public.live_session_participants (live_session_id);

create or replace function public.record_group_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group_id uuid;
  v_user_id uuid;
  v_activity_type text;
  v_points integer;
  v_metadata jsonb;
begin
  if TG_TABLE_NAME = 'group_posts' then
    v_group_id := NEW.group_id;
    v_user_id := NEW.user_id;
    v_activity_type := 'post_created';
    v_points := 5;
    v_metadata := jsonb_build_object('post_id', NEW.id, 'content', left(NEW.content, 200));
  elsif TG_TABLE_NAME = 'group_members' then
    v_group_id := NEW.group_id;
    v_user_id := NEW.user_id;
    v_activity_type := 'member_joined';
    v_points := 2;
    v_metadata := jsonb_build_object('role', NEW.role, 'joined_at', NEW.joined_at);
  else
    return NEW;
  end if;

  insert into public.group_activity (group_id, user_id, activity_type, points, metadata)
  values (v_group_id, v_user_id, v_activity_type, v_points, v_metadata);

  return NEW;
end;
$$;

revoke all on function public.record_group_activity() from public, anon, authenticated;

drop trigger if exists group_posts_activity_trigger on public.group_posts;
create trigger group_posts_activity_trigger
  after insert on public.group_posts
  for each row execute function public.record_group_activity();

drop trigger if exists group_members_activity_trigger on public.group_members;
create trigger group_members_activity_trigger
  after insert on public.group_members
  for each row execute function public.record_group_activity();

alter table public.group_post_likes enable row level security;
alter table public.group_comments enable row level security;

drop policy if exists group_post_likes_select on public.group_post_likes;
create policy group_post_likes_select on public.group_post_likes
  for select to authenticated
  using (
    public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_post_likes.post_id)
    )
  );

drop policy if exists group_post_likes_insert on public.group_post_likes;
create policy group_post_likes_insert on public.group_post_likes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_post_likes.post_id)
    )
  );

drop policy if exists group_post_likes_delete on public.group_post_likes;
create policy group_post_likes_delete on public.group_post_likes
  for delete to authenticated
  using (
    user_id = auth.uid()
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_post_likes.post_id)
    )
  );

drop policy if exists group_comments_select on public.group_comments;
create policy group_comments_select on public.group_comments
  for select to authenticated
  using (
    public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
  );

drop policy if exists group_comments_insert on public.group_comments;
create policy group_comments_insert on public.group_comments
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
  );

drop policy if exists group_comments_update on public.group_comments;
create policy group_comments_update on public.group_comments
  for update to authenticated
  using (
    user_id = auth.uid()
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
  )
  with check (
    user_id = auth.uid()
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
  );

drop policy if exists group_comments_delete on public.group_comments;
create policy group_comments_delete on public.group_comments
  for delete to authenticated
  using (
    user_id = auth.uid()
    or public.is_group_admin(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
    and public.is_group_member(
      (select gp.group_id from public.group_posts gp where gp.id = group_comments.post_id)
    )
  );

revoke all on public.group_post_likes from anon, authenticated;
grant select on public.group_post_likes to authenticated;
grant insert (post_id, user_id) on public.group_post_likes to authenticated;
grant delete on public.group_post_likes to authenticated;

revoke all on public.group_comments from anon, authenticated;
grant select on public.group_comments to authenticated;
grant insert (post_id, parent_id, user_id, content) on public.group_comments to authenticated;
grant update (content) on public.group_comments to authenticated;
grant delete on public.group_comments to authenticated;

create index if not exists group_post_likes_post_idx on public.group_post_likes (post_id);
create index if not exists group_post_likes_user_idx on public.group_post_likes (user_id);
create index if not exists group_comments_post_idx on public.group_comments (post_id, parent_id);
create index if not exists group_comments_parent_idx on public.group_comments (parent_id);
create index if not exists group_comments_user_idx on public.group_comments (user_id);

create or replace function public.toggle_post_like(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group_id uuid;
  v_exists boolean;
  v_likes integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select group_id into v_group_id
  from public.group_posts
  where id = p_post_id;

  if not found then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  if not public.is_group_member(v_group_id) then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.group_post_likes
    where post_id = p_post_id and user_id = v_user
  ) into v_exists;

  if v_exists then
    delete from public.group_post_likes
    where post_id = p_post_id and user_id = v_user;

    update public.group_posts
    set likes = greatest(likes - 1, 0)
    where id = p_post_id
    returning likes into v_likes;

    return jsonb_build_object('ok', true, 'liked', false, 'likes', coalesce(v_likes, 0));
  else
    insert into public.group_post_likes (post_id, user_id)
    values (p_post_id, v_user);

    update public.group_posts
    set likes = likes + 1
    where id = p_post_id
    returning likes into v_likes;

    return jsonb_build_object('ok', true, 'liked', true, 'likes', coalesce(v_likes, 0));
  end if;
end;
$$;

revoke all on function public.toggle_post_like(uuid) from public, anon;
grant execute on function public.toggle_post_like(uuid) to authenticated;

create or replace function public.add_comment(p_post_id uuid, p_parent_id uuid default null, p_content text default '')
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group_id uuid;
  v_content text := nullif(btrim(coalesce(p_content, '')), '');
  v_comment_id uuid;
  v_created_at timestamptz;
  v_comments_count integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select group_id into v_group_id
  from public.group_posts
  where id = p_post_id;

  if not found then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  if not public.is_group_member(v_group_id) then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  if v_content is null or char_length(v_content) < 1 or char_length(v_content) > 2000 then
    raise exception 'comment content must be between 1 and 2000 characters' using errcode = '22023';
  end if;

  if p_parent_id is not null then
    select post_id into v_group_id
    from public.group_comments
    where id = p_parent_id;

    if not found then
      raise exception 'parent comment not found' using errcode = 'P0002';
    end if;

    if v_group_id <> p_post_id then
      raise exception 'parent comment belongs to a different post' using errcode = '42501';
    end if;
  end if;

  insert into public.group_comments (post_id, parent_id, user_id, content)
  values (p_post_id, p_parent_id, v_user, v_content)
  returning id, created_at into v_comment_id, v_created_at;

  update public.group_posts
  set comments = comments + 1
  where id = p_post_id
  returning comments into v_comments_count;

  return jsonb_build_object(
    'ok', true,
    'comment', jsonb_build_object(
      'id', v_comment_id,
      'post_id', p_post_id,
      'parent_id', p_parent_id,
      'user_id', v_user,
      'content', v_content,
      'created_at', v_created_at,
      'updated_at', v_created_at,
      'author', jsonb_build_object(
        'id', v_user,
        'name', coalesce((select full_name from public.profiles where id = v_user), 'Utilizator ' || left(v_user::text, 4)),
        'avatar_url', (select avatar_url from public.profiles where id = v_user)
      )
    )
  );
end;
$$;

revoke all on function public.add_comment(uuid, uuid, text) from public, anon;
grant execute on function public.add_comment(uuid, uuid, text) to authenticated;

create or replace function public.update_comment(p_comment_id uuid, p_content text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_content text := nullif(btrim(coalesce(p_content, '')), '');
  v_post_id uuid;
  v_group_id uuid;
  v_comment_author uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  if v_content is null or char_length(v_content) < 1 or char_length(v_content) > 2000 then
    raise exception 'comment content must be between 1 and 2000 characters' using errcode = '22023';
  end if;

  select post_id, user_id into v_post_id, v_comment_author
  from public.group_comments
  where id = p_comment_id;

  if not found then
    raise exception 'comment not found' using errcode = 'P0002';
  end if;

  select group_id into v_group_id
  from public.group_posts
  where id = v_post_id;

  if v_comment_author <> v_user then
    raise exception 'not authorized to edit this comment' using errcode = '42501';
  end if;

  if not public.is_group_member(v_group_id) then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  update public.group_comments
  set content = v_content, updated_at = now()
  where id = p_comment_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.update_comment(uuid, text) from public, anon;
grant execute on function public.update_comment(uuid, text) to authenticated;

create or replace function public.delete_comment(p_comment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_post_id uuid;
  v_group_id uuid;
  v_is_author boolean;
  v_subtree_count integer := 0;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select post_id, (user_id = v_user) into v_post_id, v_is_author
  from public.group_comments
  where id = p_comment_id;

  if not found then
    raise exception 'comment not found' using errcode = 'P0002';
  end if;

  select group_id into v_group_id
  from public.group_posts
  where id = v_post_id;

  if not v_is_author and not public.is_group_admin(v_group_id) then
    raise exception 'not authorized to delete this comment' using errcode = '42501';
  end if;

  if not public.is_group_member(v_group_id) then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  with recursive subtree as (
    select id from public.group_comments where id = p_comment_id
    union all
    select gc.id
    from public.group_comments gc
    join subtree s on gc.parent_id = s.id
  )
  select count(*)::integer into v_subtree_count from subtree;

  delete from public.group_comments
  where id = p_comment_id;

  if v_subtree_count > 0 then
    update public.group_posts
    set comments = greatest(comments - v_subtree_count, 0)
    where id = v_post_id;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.delete_comment(uuid) from public, anon;
grant execute on function public.delete_comment(uuid) to authenticated;

create or replace function public.get_post_comments(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select group_id into v_group_id
  from public.group_posts
  where id = p_post_id;

  if not found then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  if not public.is_group_member(v_group_id) then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'ok', true,
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', gc.id,
        'post_id', gc.post_id,
        'parent_id', gc.parent_id,
        'user_id', gc.user_id,
        'content', gc.content,
        'created_at', gc.created_at,
        'updated_at', gc.updated_at,
        'author', jsonb_build_object(
          'id', p.id,
          'name', coalesce(p.full_name, 'Utilizator ' || left(p.id::text, 4)),
          'avatar_url', p.avatar_url
        )
      ) order by gc.created_at asc)
      from public.group_comments gc
      join public.profiles p on p.id = gc.user_id
      where gc.post_id = p_post_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_post_comments(uuid) from public, anon;
grant execute on function public.get_post_comments(uuid) to authenticated;

create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  source text not null
    check (source in (
      'opening_balance',
      'lesson',
      'task',
      'goal',
      'badge',
      'tool',
      'admin',
      'adjustment'
    )),
  source_id text,
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table if not exists public.daily_activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_date date not null,
  lessons_completed integer not null default 0 check (lessons_completed >= 0),
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  goals_completed integer not null default 0 check (goals_completed >= 0),
  tools_used integer not null default 0 check (tools_used >= 0),
  xp_earned integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, activity_date)
);

create or replace view public.public_lesson_index
with (security_invoker = true)
as
select
  id,
  title,
  description,
  learning_style,
  difficulty,
  estimated_duration,
  updated_at
from public.lessons
where is_published = true;

revoke all on public.public_lesson_index from public, anon, authenticated;
grant select on public.public_lesson_index to anon, authenticated;

alter view public.public_lesson_index set (security_invoker = true);

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'lessons', 'lesson_progress', 'tasks', 'goals',
    'journal_entries', 'user_settings', 'method_usage', 'groups', 'daily_activity'
  ]
  loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format(
      'create trigger %I_set_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_learning_style_idx on public.profiles (learning_style);
create index if not exists profiles_xp_idx on public.profiles (xp desc);

create index if not exists lessons_published_style_idx
  on public.lessons (is_published, learning_style, created_at desc);
create index if not exists lessons_created_by_idx on public.lessons (created_by);
create index if not exists lessons_tags_gin_idx on public.lessons using gin (tags);

create index if not exists lesson_progress_user_completed_idx
  on public.lesson_progress (user_id, completed);
create index if not exists lesson_progress_lesson_idx
  on public.lesson_progress (lesson_id);

create index if not exists tasks_user_status_idx on public.tasks (user_id, status);
create index if not exists tasks_user_due_idx on public.tasks (user_id, due_date);

create index if not exists goals_user_completed_idx on public.goals (user_id, completed);
create index if not exists goals_deadline_idx on public.goals (deadline);

create index if not exists journal_entries_user_created_idx
  on public.journal_entries (user_id, created_at desc);

create index if not exists activity_log_user_created_idx
  on public.activity_log (user_id, created_at desc);
create index if not exists activity_log_type_idx
  on public.activity_log (activity_type);

create index if not exists method_usage_user_idx on public.method_usage (user_id);

create index if not exists badges_category_sort_idx on public.badges (category, sort_order);
create index if not exists user_badges_badge_idx on public.user_badges (badge_id);

create index if not exists groups_is_private_idx on public.groups (is_private);
create index if not exists groups_created_by_idx on public.groups (created_by);

create index if not exists group_members_group_idx on public.group_members (group_id);
create index if not exists group_members_user_idx on public.group_members (user_id);
create index if not exists group_members_role_idx on public.group_members (role);

create unique index if not exists group_members_one_owner
  on public.group_members (group_id)
  where role = 'owner';

create index if not exists group_posts_group_created_idx
  on public.group_posts (group_id, created_at desc);
create index if not exists group_posts_user_idx on public.group_posts (user_id);

create index if not exists xp_events_user_created_idx
  on public.xp_events (user_id, created_at desc);
create index if not exists xp_events_source_idx
  on public.xp_events (source, source_id);

create index if not exists daily_activity_date_idx
  on public.daily_activity (activity_date);

insert into public.badges (
  id, name, description, icon, color, category, difficulty,
  criteria, xp_reward, sort_order, is_active
) values
  ('first_lesson', 'Prima lecție', 'Ai finalizat prima ta lecție',
   'BookOpen', 'bg-royal-gold-700', 'learning', 'easy',
   '{"type": "lessons_completed", "threshold": 1}'::jsonb, 0, 1, true),
  ('five_lessons', 'Învățăcel', 'Ai finalizat 5 lecții',
   'BookOpen', 'bg-regal-navy-600', 'learning', 'easy',
   '{"type": "lessons_completed", "threshold": 5}'::jsonb, 0, 2, true),
  ('streak_3', 'Consecvență', 'Ai menținut o serie de studiu de 3 zile',
   'Flame', 'bg-tomato-600', 'streak', 'easy',
   '{"type": "streak", "threshold": 3}'::jsonb, 0, 3, true),
  ('sound_explorer', 'Explorator de sunete', 'Ai folosit sunetele ambientale de 3 ori',
   'Music', 'bg-sandy-brown-800', 'tools', 'easy',
   '{"type": "method_usage", "method": "ambient_sounds", "threshold": 3}'::jsonb, 0, 4, true),
  ('ten_lessons', 'Student dedicat', 'Ai finalizat 10 lecții',
   'BookOpen', 'bg-lemon-chiffon-700', 'learning', 'medium',
   '{"type": "lessons_completed", "threshold": 10}'::jsonb, 0, 5, true),
  ('streak_7', 'Săptămâna perfectă', 'Ai menținut o serie de studiu de 7 zile',
   'Calendar', 'bg-sandy-brown-700', 'streak', 'medium',
   '{"type": "streak", "threshold": 7}'::jsonb, 0, 6, true),
  ('level_5', 'Nivel 5', 'Ai atins nivelul 5',
   'Star', 'bg-regal-navy-700', 'level', 'medium',
   '{"type": "level", "threshold": 5}'::jsonb, 0, 7, true),
  ('xp_1000', '1000 XP', 'Ai acumulat 1000 de puncte de experiență',
   'Zap', 'bg-lemon-chiffon-800', 'level', 'medium',
   '{"type": "xp", "threshold": 1000}'::jsonb, 0, 8, true),
  ('pomodoro_master', 'Maestru Pomodoro', 'Ai folosit tehnica Pomodoro de 10 ori',
   'Timer', 'bg-tomato-700', 'tools', 'medium',
   '{"type": "method_usage", "method": "pomodoro", "threshold": 10}'::jsonb, 0, 9, true),
  ('task_master', 'Organizator Eficient', 'Ai finalizat 10 sarcini',
   'CheckCircle', 'bg-sandy-brown-700', 'learning', 'medium',
   '{"type": "tasks_completed", "threshold": 10}'::jsonb, 0, 12, true),
  ('learning_style_master', 'Maestru al stilului de învățare', 'Ai finalizat 5 lecții adaptate stilului tău de învățare',
   'Brain', 'bg-tomato-600', 'learning', 'medium',
   '{"type": "style_specific_lessons", "threshold": 5}'::jsonb, 0, 13, true),
  ('streak_30', 'Maestru al consecvenței', 'Ai menținut o serie de studiu de 30 zile',
   'Trophy', 'bg-royal-gold-800', 'streak', 'hard',
   '{"type": "streak", "threshold": 30}'::jsonb, 0, 14, true),
  ('goal_achiever', 'Realizator de obiective', 'Ți-ai stabilit și atins 3 obiective de învățare',
   'Target', 'bg-royal-gold-800', 'learning', 'hard',
   '{"type": "goals_completed", "threshold": 3}'::jsonb, 0, 16, true),
  ('knowledge_explorer', 'Explorator al cunoașterii', 'Ai finalizat lecții din toate categoriile disponibile',
   'Sparkles', 'bg-regal-navy-700', 'learning', 'hard',
   '{"type": "styles_completed", "threshold": 3}'::jsonb, 0, 17, true)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  color = excluded.color,
  category = excluded.category,
  difficulty = excluded.difficulty,
  criteria = excluded.criteria,
  xp_reward = excluded.xp_reward,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, first_name, last_name, full_name, avatar_url, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when (new.raw_user_meta_data ->> 'user_type') = 'teacher'
      then 'teacher'
      else 'user'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.ensure_my_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  insert into public.profiles (id, role)
  values (v_user, 'user')
  on conflict (id) do nothing;

  select * into v_profile from public.profiles where id = v_user;
  return v_profile;
end;
$$;

revoke all on function public.ensure_my_profile() from public, anon;
grant execute on function public.ensure_my_profile() to authenticated;

create or replace function public._award_xp(
  p_user_id uuid,
  p_amount integer,
  p_source text,
  p_source_id text,
  p_idempotency_key text,
  p_metadata jsonb default '{}'::jsonb
)
returns table (awarded boolean, total_xp integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_inserted boolean := false;
  v_total integer := 0;
begin
  if p_amount = 0 then
    select xp into v_total from public.profiles where id = p_user_id;
    return query select false, coalesce(v_total, 0);
    return;
  end if;

  insert into public.xp_events (
    user_id, amount, source, source_id, idempotency_key, metadata
  ) values (
    p_user_id, p_amount, p_source, p_source_id, p_idempotency_key,
    coalesce(p_metadata, '{}'::jsonb)
  )
  on conflict (user_id, idempotency_key) do nothing;

  if found then
    update public.profiles
    set xp = xp + p_amount,
        last_activity_date = current_date,
        updated_at = now()
    where id = p_user_id
    returning xp into v_total;
    v_inserted := true;
  else
    select xp into v_total from public.profiles where id = p_user_id;
  end if;

  return query select v_inserted, coalesce(v_total, 0);
end;
$$;

revoke all on function public._award_xp(uuid, integer, text, text, text, jsonb)
  from public, anon, authenticated;

create or replace function public._touch_daily_activity(
  p_user_id uuid,
  p_date date,
  p_lessons integer default 0,
  p_tasks integer default 0,
  p_goals integer default 0,
  p_tools integer default 0,
  p_xp integer default 0
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.daily_activity (
    user_id, activity_date, lessons_completed, tasks_completed,
    goals_completed, tools_used, xp_earned, updated_at
  ) values (
    p_user_id, p_date, p_lessons, p_tasks, p_goals, p_tools, p_xp, now()
  )
  on conflict (user_id, activity_date) do update
  set lessons_completed = daily_activity.lessons_completed + excluded.lessons_completed,
      tasks_completed = daily_activity.tasks_completed + excluded.tasks_completed,
      goals_completed = daily_activity.goals_completed + excluded.goals_completed,
      tools_used = daily_activity.tools_used + excluded.tools_used,
      xp_earned = daily_activity.xp_earned + excluded.xp_earned,
      updated_at = now();
$$;

revoke all on function public._touch_daily_activity(uuid, date, integer, integer, integer, integer, integer)
  from public, anon, authenticated;

create or replace function public._refresh_streaks(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_current integer := 0;
  v_highest integer := 0;
  v_run integer := 0;
  v_last date;
  v_day date;
  v_prev date;
begin
  select max(activity_date) into v_last
  from public.daily_activity
  where user_id = p_user_id
    and (lessons_completed + tasks_completed + goals_completed + tools_used) > 0;

  if v_last is not null and v_last >= current_date - 1 then
    v_current := 1;
    v_prev := v_last;
    loop
      select max(activity_date) into v_day
      from public.daily_activity
      where user_id = p_user_id
        and activity_date < v_prev
        and (lessons_completed + tasks_completed + goals_completed + tools_used) > 0;

      exit when v_day is null or v_day <> v_prev - 1;
      v_current := v_current + 1;
      v_prev := v_day;
    end loop;
  end if;

  v_prev := null;
  for v_day in
    select activity_date
    from public.daily_activity
    where user_id = p_user_id
      and (lessons_completed + tasks_completed + goals_completed + tools_used) > 0
    order by activity_date
  loop
    if v_prev is null or v_day = v_prev + 1 then
      v_run := v_run + 1;
    else
      v_run := 1;
    end if;
    v_highest := greatest(v_highest, v_run);
    v_prev := v_day;
  end loop;

  update public.profiles
  set streak = v_current,
      highest_streak = greatest(highest_streak, v_highest),
      updated_at = now()
  where id = p_user_id;
end;
$$;

revoke all on function public._refresh_streaks(uuid)
  from public, anon, authenticated;

create or replace function public.complete_lesson(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_lesson public.lessons;
  v_already boolean := false;
  v_awarded boolean := false;
  v_total integer := 0;
  v_badges jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select * into v_lesson
  from public.lessons
  where id = p_lesson_id;

  if not found then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;

  select completed into v_already
  from public.lesson_progress
  where user_id = v_user and lesson_id = p_lesson_id;

  if coalesce(v_already, false) then
    select xp into v_total from public.profiles where id = v_user;
    return jsonb_build_object(
      'already_completed', true, 'xp_awarded', 0,
      'total_xp', coalesce(v_total, 0), 'new_badges', '[]'::jsonb
    );
  end if;

  insert into public.lesson_progress (
    user_id, lesson_id, completed, progress_percentage, completed_at, xp_awarded_at
  ) values (
    v_user, p_lesson_id, true, 100, now(), now()
  )
  on conflict (user_id, lesson_id) do update
  set completed = true,
      progress_percentage = 100,
      completed_at = coalesce(public.lesson_progress.completed_at, now()),
      xp_awarded_at = coalesce(public.lesson_progress.xp_awarded_at, now()),
      updated_at = now();

  select awarded, total_xp
  into v_awarded, v_total
  from public._award_xp(
    v_user, v_lesson.xp_reward, 'lesson', p_lesson_id::text,
    'lesson:' || p_lesson_id::text,
    jsonb_build_object('lesson_id', p_lesson_id, 'title', v_lesson.title)
  );

  perform public._touch_daily_activity(
    v_user, current_date, 1, 0, 0, 0,
    case when v_awarded then v_lesson.xp_reward else 0 end
  );

  insert into public.activity_log (user_id, activity_type, details, idempotency_key)
  values (
    v_user,
    'lesson_completion',
    jsonb_build_object(
      'lesson_id', p_lesson_id,
      'lesson_title', v_lesson.title,
      'xp_earned', case when v_awarded then v_lesson.xp_reward else 0 end,
      'xp_reward', v_lesson.xp_reward
    ),
    'lesson:' || p_lesson_id::text
  )
  on conflict (user_id, idempotency_key) do nothing;

  perform public._refresh_streaks(v_user);
  v_badges := public._evaluate_badges(v_user);

  return jsonb_build_object(
    'already_completed', false,
    'xp_awarded', case when v_awarded then v_lesson.xp_reward else 0 end,
    'total_xp', coalesce(v_total, 0),
    'new_badges', coalesce(v_badges, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.complete_lesson(uuid) from public, anon;
grant execute on function public.complete_lesson(uuid) to authenticated;

create or replace function public.set_task_status(p_task_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_task public.tasks;
  v_awarded boolean := false;
  v_total integer := 0;
  v_badges jsonb := '[]'::jsonb;
  v_changed boolean := false;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();
  if p_status not in ('todo', 'in-progress', 'done') then
    raise exception 'invalid task status' using errcode = '22023';
  end if;

  select * into v_task
  from public.tasks
  where id = p_task_id and user_id = v_user
  for update;

  if not found then
    raise exception 'task not found' using errcode = 'P0002';
  end if;

  if p_status = 'done' then
    if v_task.status = 'done' then
      select xp into v_total from public.profiles where id = v_user;
      return jsonb_build_object(
        'changed', false, 'xp_awarded', 0,
        'total_xp', coalesce(v_total, 0), 'new_badges', '[]'::jsonb
      );
    end if;

    update public.tasks
    set status = 'done', completed_at = coalesce(completed_at, now()), updated_at = now()
    where id = p_task_id;

    select awarded, total_xp
    into v_awarded, v_total
    from public._award_xp(
      v_user, 5, 'task', p_task_id::text, 'task:' || p_task_id::text,
      jsonb_build_object('task_id', p_task_id, 'title', v_task.title)
    );

    if v_awarded then
      perform public._touch_daily_activity(v_user, current_date, 0, 1, 0, 0, 5);
    end if;

    insert into public.activity_log (user_id, activity_type, details, idempotency_key)
    values (
      v_user,
      'task_completion',
      jsonb_build_object(
        'task_id', p_task_id,
        'task_title', v_task.title,
        'xp_earned', case when v_awarded then 5 else 0 end
      ),
      'task:' || p_task_id::text
    )
    on conflict (user_id, idempotency_key) do nothing;

    perform public._refresh_streaks(v_user);
    v_badges := public._evaluate_badges(v_user);
    v_changed := true;
  else
    update public.tasks
    set status = p_status, completed_at = null, updated_at = now()
    where id = p_task_id;

    select xp into v_total from public.profiles where id = v_user;
    v_changed := true;
  end if;

  return jsonb_build_object(
    'changed', v_changed,
    'xp_awarded', case when v_awarded then 5 else 0 end,
    'total_xp', coalesce(v_total, 0),
    'new_badges', coalesce(v_badges, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.set_task_status(uuid, text) from public, anon;
grant execute on function public.set_task_status(uuid, text) to authenticated;

create or replace function public.set_goal_completed(p_goal_id uuid, p_completed boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_goal public.goals;
  v_awarded boolean := false;
  v_total integer := 0;
  v_badges jsonb := '[]'::jsonb;
  v_changed boolean := false;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select * into v_goal
  from public.goals
  where id = p_goal_id and user_id = v_user
  for update;

  if not found then
    raise exception 'goal not found' using errcode = 'P0002';
  end if;

  if p_completed then
    if v_goal.completed then
      select xp into v_total from public.profiles where id = v_user;
      return jsonb_build_object(
        'changed', false, 'xp_awarded', 0,
        'total_xp', coalesce(v_total, 0), 'new_badges', '[]'::jsonb
      );
    end if;

    update public.goals
    set completed = true, completed_at = coalesce(completed_at, now()), updated_at = now()
    where id = p_goal_id;

    select awarded, total_xp
    into v_awarded, v_total
    from public._award_xp(
      v_user, v_goal.xp_reward, 'goal', p_goal_id::text, 'goal:' || p_goal_id::text,
      jsonb_build_object('goal_id', p_goal_id, 'title', v_goal.title)
    );

    perform public._touch_daily_activity(
      v_user, current_date, 0, 0, 1, 0,
      case when v_awarded then v_goal.xp_reward else 0 end
    );

    insert into public.activity_log (user_id, activity_type, details, idempotency_key)
    values (
      v_user,
      'goal_completion',
      jsonb_build_object(
        'goal_id', p_goal_id,
        'goal_title', v_goal.title,
        'xp_earned', case when v_awarded then v_goal.xp_reward else 0 end,
        'xp_reward', v_goal.xp_reward
      ),
      'goal:' || p_goal_id::text
    )
    on conflict (user_id, idempotency_key) do nothing;

    perform public._refresh_streaks(v_user);
    v_badges := public._evaluate_badges(v_user);
    v_changed := true;
  else
    update public.goals
    set completed = false, completed_at = null, updated_at = now()
    where id = p_goal_id;

    select xp into v_total from public.profiles where id = v_user;
    v_changed := true;
  end if;

  return jsonb_build_object(
    'changed', v_changed,
    'xp_awarded', case when v_awarded then v_goal.xp_reward else 0 end,
    'total_xp', coalesce(v_total, 0),
    'new_badges', coalesce(v_badges, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.set_goal_completed(uuid, boolean) from public, anon;
grant execute on function public.set_goal_completed(uuid, boolean) to authenticated;

create or replace function public.record_tool_use(p_method text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_count integer := 0;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();
  if p_method not in (
    'pomodoro', 'ambient_sounds', 'mind_mapping'
  ) then
    raise exception 'invalid tool method' using errcode = '22023';
  end if;

  insert into public.method_usage (user_id, method, count, last_used, updated_at)
  values (v_user, p_method, 1, now(), now())
  on conflict (user_id, method) do update
  set count = public.method_usage.count + 1,
      last_used = now(),
      updated_at = now()
  returning count into v_count;

  perform public._touch_daily_activity(v_user, current_date, 0, 0, 0, 1, 0);

  insert into public.activity_log (user_id, activity_type, details, idempotency_key)
  values (
    v_user,
    'tool_usage',
    jsonb_build_object('method', p_method),
    'tool:' || gen_random_uuid()::text
  )
  on conflict (user_id, idempotency_key) do nothing;

  perform public._refresh_streaks(v_user);
  perform public._evaluate_badges(v_user);

  return jsonb_build_object('method', p_method, 'count', v_count);
end;
$$;

revoke all on function public.record_tool_use(text) from public, anon;
grant execute on function public.record_tool_use(text) to authenticated;

create or replace function public.create_group(
  p_name text,
  p_description text default null,
  p_is_private boolean default true
)
returns public.groups
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
  v_code text;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();
  if char_length(btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'group name required' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) > 120 then
    raise exception 'group name must be at most 120 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 1000 then
    raise exception 'group description must be at most 1000 characters' using errcode = '22023';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.groups (name, description, is_private, invite_code, created_by)
      values (
        btrim(p_name),
        nullif(btrim(coalesce(p_description, '')), ''),
        p_is_private,
        v_code,
        v_user
      )
      returning * into v_group;
      exit;
    exception when unique_violation then

    end;
  end loop;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, v_user, 'owner')
  on conflict (group_id, user_id) do update set role = 'owner';

  return v_group;
end;
$$;

revoke all on function public.create_group(text, text, boolean) from public, anon;
grant execute on function public.create_group(text, text, boolean) to authenticated;

create or replace function public.create_group(
  p_name text,
  p_description text default null,
  p_is_private boolean default true,
  p_topics text[] default '{}'
)
returns public.groups
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
  v_code text;
  v_topics text[] := coalesce(p_topics, '{}');
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();
  if char_length(btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'group name required' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) > 120 then
    raise exception 'group name must be at most 120 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 1000 then
    raise exception 'group description must be at most 1000 characters' using errcode = '22023';
  end if;
  if coalesce(array_length(v_topics, 1), 0) > 8
     or exists (select 1 from unnest(v_topics) t where char_length(btrim(t)) = 0 or char_length(btrim(t)) > 30) then
    raise exception 'invalid topics' using errcode = '22023';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.groups (name, description, topics, is_private, invite_code, created_by)
      values (
        btrim(p_name),
        nullif(btrim(coalesce(p_description, '')), ''),
        (select coalesce(array_agg(btrim(t)), '{}') from unnest(v_topics) t),
        p_is_private,
        v_code,
        v_user
      )
      returning * into v_group;
      exit;
    exception when unique_violation then

    end;
  end loop;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, v_user, 'owner')
  on conflict (group_id, user_id) do update set role = 'owner';

  return v_group;
end;
$$;

revoke all on function public.create_group(text, text, boolean, text[]) from public, anon;
grant execute on function public.create_group(text, text, boolean, text[]) to authenticated;

create or replace function public.join_group(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
  v_already boolean;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select * into v_group
  from public.groups
  where invite_code = upper(btrim(p_invite_code));

  if not found then
    raise exception 'invalid invite code' using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.group_members
    where group_id = v_group.id and user_id = v_user
  ) into v_already;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, v_user, 'member')
  on conflict (group_id, user_id) do nothing;

  return jsonb_build_object('group_id', v_group.id, 'already_member', v_already);
end;
$$;

revoke all on function public.join_group(text) from public, anon;
grant execute on function public.join_group(text) to authenticated;

create or replace function public.join_public_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
  v_already boolean;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform public.ensure_my_profile();

  select * into v_group from public.groups where id = p_group_id;
  if not found then
    raise exception 'group not found' using errcode = 'P0002';
  end if;
  if v_group.is_private then
    raise exception 'cannot join a private group without an invite' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = v_user
  ) into v_already;

  insert into public.group_members (group_id, user_id, role)
  values (p_group_id, v_user, 'member')
  on conflict (group_id, user_id) do nothing;

  return jsonb_build_object('group_id', p_group_id, 'already_member', v_already);
end;
$$;

revoke all on function public.join_public_group(uuid) from public, anon;
grant execute on function public.join_public_group(uuid) to authenticated;

create or replace function public.leave_group(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
  v_new_owner uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select role into v_role
  from public.group_members
  where group_id = p_group_id and user_id = v_user;

  if v_role is null then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  if v_role = 'owner' then
    select user_id into v_new_owner
    from public.group_members
    where group_id = p_group_id and user_id <> v_user
    order by case role when 'admin' then 0 else 1 end, joined_at
    limit 1;

    if v_new_owner is null then
      delete from public.groups where id = p_group_id;
      return jsonb_build_object('group_deleted', true);
    end if;

    update public.group_members
    set role = 'admin'
    where group_id = p_group_id and user_id = v_user;

    update public.group_members
    set role = 'owner'
    where group_id = p_group_id and user_id = v_new_owner;
  end if;

  delete from public.group_members
  where group_id = p_group_id and user_id = v_user;

  return jsonb_build_object('group_deleted', false);
end;
$$;

revoke all on function public.leave_group(uuid) from public, anon;
grant execute on function public.leave_group(uuid) to authenticated;

create or replace function public.update_group(
  p_group_id uuid,
  p_name text,
  p_description text,
  p_is_private boolean
)
returns public.groups
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
begin
  if not public.is_group_admin(p_group_id) then
    raise exception 'owner or admin required' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'group name required' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) > 120 then
    raise exception 'group name must be at most 120 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 1000 then
    raise exception 'group description must be at most 1000 characters' using errcode = '22023';
  end if;

  update public.groups
  set name = btrim(p_name),
      description = nullif(btrim(coalesce(p_description, '')), ''),
      is_private = p_is_private,
      updated_at = now()
  where id = p_group_id
  returning * into v_group;

  return v_group;
end;
$$;

revoke all on function public.update_group(uuid, text, text, boolean) from public, anon;
grant execute on function public.update_group(uuid, text, text, boolean) to authenticated;

create or replace function public.update_group(
  p_group_id uuid,
  p_name text,
  p_description text,
  p_is_private boolean,
  p_topics text[] default null
)
returns public.groups
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group public.groups;
begin
  if not public.is_group_admin(p_group_id) then
    raise exception 'owner or admin required' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then
    raise exception 'group name required' using errcode = '22023';
  end if;
  if char_length(btrim(p_name)) > 120 then
    raise exception 'group name must be at most 120 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 1000 then
    raise exception 'group description must be at most 1000 characters' using errcode = '22023';
  end if;
  if p_topics is not null
     and (coalesce(array_length(p_topics, 1), 0) > 8
       or exists (select 1 from unnest(p_topics) t where char_length(btrim(t)) = 0 or char_length(btrim(t)) > 30)) then
    raise exception 'invalid topics' using errcode = '22023';
  end if;

  update public.groups
  set name = btrim(p_name),
      description = nullif(btrim(coalesce(p_description, '')), ''),
      is_private = p_is_private,
      topics = case
        when p_topics is null then topics
        else coalesce((select array_agg(btrim(t)) from unnest(p_topics) t), '{}')
      end,
      updated_at = now()
  where id = p_group_id
  returning * into v_group;

  return v_group;
end;
$$;

revoke all on function public.update_group(uuid, text, text, boolean, text[]) from public, anon;
grant execute on function public.update_group(uuid, text, text, boolean, text[]) to authenticated;

create or replace function public.delete_group(p_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_group_owner(p_group_id) then
    raise exception 'owner required' using errcode = '42501';
  end if;
  delete from public.groups where id = p_group_id;
end;
$$;

revoke all on function public.delete_group(uuid) from public, anon;
grant execute on function public.delete_group(uuid) to authenticated;

create or replace function public.update_group_member_role(
  p_group_id uuid,
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_role text;
  v_target_role text;
begin
  if p_role not in ('admin', 'member') then
    raise exception 'role must be admin or member' using errcode = '22023';
  end if;

  select role into v_caller_role
  from public.group_members
  where group_id = p_group_id and user_id = auth.uid();

  select role into v_target_role
  from public.group_members
  where group_id = p_group_id and user_id = p_user_id;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'owner or admin required' using errcode = '42501';
  end if;
  if v_target_role is null then
    raise exception 'target is not a member' using errcode = 'P0002';
  end if;
  if v_target_role = 'owner' then
    raise exception 'the owner role cannot be changed here' using errcode = '42501';
  end if;
  if v_caller_role = 'admin' and (v_target_role = 'admin' or p_role = 'admin') then
    raise exception 'only the owner can manage admins' using errcode = '42501';
  end if;

  update public.group_members
  set role = p_role
  where group_id = p_group_id and user_id = p_user_id;
end;
$$;

revoke all on function public.update_group_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.update_group_member_role(uuid, uuid, text) to authenticated;

create or replace function public.remove_group_member(
  p_group_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_role text;
  v_target_role text;
begin
  if p_user_id = auth.uid() then
    perform public.leave_group(p_group_id);
    return;
  end if;

  select role into v_caller_role
  from public.group_members
  where group_id = p_group_id and user_id = auth.uid();

  select role into v_target_role
  from public.group_members
  where group_id = p_group_id and user_id = p_user_id;

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'owner or admin required' using errcode = '42501';
  end if;
  if v_target_role is null then
    raise exception 'target is not a member' using errcode = 'P0002';
  end if;
  if v_target_role = 'owner' then
    raise exception 'the owner cannot be removed' using errcode = '42501';
  end if;
  if v_caller_role = 'admin' and v_target_role = 'admin' then
    raise exception 'only the owner can remove admins' using errcode = '42501';
  end if;

  delete from public.group_members
  where group_id = p_group_id and user_id = p_user_id;
end;
$$;

revoke all on function public.remove_group_member(uuid, uuid) from public, anon;
grant execute on function public.remove_group_member(uuid, uuid) to authenticated;

create or replace function public.add_group_member(
  p_group_id uuid,
  p_user_id uuid,
  p_role text default 'member'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_role text;
  v_already boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_role not in ('admin', 'member') then
    raise exception 'role must be admin or member' using errcode = '22023';
  end if;
  if not exists (select 1 from public.groups where id = p_group_id) then
    raise exception 'group not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'user not found' using errcode = 'P0002';
  end if;

  select role into v_caller_role
  from public.group_members
  where group_id = p_group_id and user_id = auth.uid();

  if v_caller_role not in ('owner', 'admin') then
    raise exception 'owner or admin required' using errcode = '42501';
  end if;

  if v_caller_role = 'admin' and p_role = 'admin' then
    raise exception 'only the owner can grant the admin role' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_user_id
  ) into v_already;

  insert into public.group_members (group_id, user_id, role)
  values (p_group_id, p_user_id, p_role)
  on conflict (group_id, user_id) do nothing;

  if v_already then
    raise exception 'user is already a group member' using errcode = '23505';
  end if;

  return jsonb_build_object('ok', true, 'group_id', p_group_id, 'user_id', p_user_id, 'role', p_role);
end;
$$;

revoke all on function public.add_group_member(uuid, uuid, text) from public, anon;
grant execute on function public.add_group_member(uuid, uuid, text) to authenticated;

create or replace function public.transfer_group_ownership(
  p_group_id uuid,
  p_new_owner_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_group_owner(p_group_id) then
    raise exception 'owner required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_new_owner_id
  ) then
    raise exception 'new owner must be a member' using errcode = 'P0002';
  end if;

  update public.group_members
  set role = 'admin'
  where group_id = p_group_id and user_id = auth.uid();

  update public.group_members
  set role = 'owner'
  where group_id = p_group_id and user_id = p_new_owner_id;
end;
$$;

revoke all on function public.transfer_group_ownership(uuid, uuid) from public, anon;
grant execute on function public.transfer_group_ownership(uuid, uuid) to authenticated;

create or replace function public.get_my_groups()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_result jsonb;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'description', g.description,
    'topics', g.topics,
    'is_private', g.is_private,
    'invite_code', g.invite_code,
    'created_by', g.created_by,
    'created_at', g.created_at,
    'updated_at', g.updated_at,
    'member_count', (
      select count(*) from public.group_members gm where gm.group_id = g.id
    ),

    'members', coalesce((
      select jsonb_agg(member_row)
      from (
        select jsonb_build_object(
          'user_id', gm.user_id,
          'role', gm.role,
          'joined_at', gm.joined_at,
          'profiles', jsonb_build_object(
            'full_name', p.full_name,
            'avatar_url', p.avatar_url
          )
        ) as member_row
        from public.group_members gm
        join public.profiles p on p.id = gm.user_id
        where gm.group_id = g.id
        order by gm.joined_at
        limit 3
      ) capped
    ), '[]'::jsonb)
  ) order by g.created_at desc), '[]'::jsonb)
  into v_result
  from public.groups g
  where exists (
    select 1 from public.group_members gm
    where gm.group_id = g.id and gm.user_id = v_user
  );

  return v_result;
end;
$$;

revoke all on function public.get_my_groups() from public, anon;
grant execute on function public.get_my_groups() to authenticated;

create or replace function public.get_group_page(p_group_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_group public.groups;
  v_is_member boolean;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_group from public.groups where id = p_group_id;
  if not found then
    raise exception 'group not found' using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = v_user
  ) into v_is_member;

  if v_group.is_private and not v_is_member then
    raise exception 'not a group member' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'group', (to_jsonb(v_group) - 'invite_code') || jsonb_build_object(
      'invite_code', case when v_is_member then v_group.invite_code else null end,
      'members', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', gm.id,
          'user_id', gm.user_id,
          'role', gm.role,
          'joined_at', gm.joined_at,
          'profile', jsonb_build_object(
            'full_name', p.full_name,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'xp', p.xp,
            'streak', p.streak,
            'learning_style', p.learning_style,
            'avatar_url', p.avatar_url
          )
        ) order by gm.joined_at)
        from public.group_members gm
        join public.profiles p on p.id = gm.user_id
        where gm.group_id = p_group_id
      ), '[]'::jsonb)
    ),
    'isMember', v_is_member,
    'leaderboard', coalesce((
      select jsonb_agg(jsonb_build_object(
        'userId', gm.user_id,
        'name', coalesce(p.full_name, 'Utilizator ' || left(gm.user_id::text, 4)),
        'full_name', p.full_name,
        'xp', p.xp,
        'streak', p.streak,
        'lessonsCompleted', (
          select count(*)
          from public.lesson_progress lp
          where lp.user_id = gm.user_id and lp.completed
        )
      ) order by p.xp desc)
      from public.group_members gm
      join public.profiles p on p.id = gm.user_id
      where gm.group_id = p_group_id
    ), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', gp.id,
        'content', gp.content,
        'created_at', gp.created_at,
        'user_id', gp.user_id,
        'likes', gp.likes,
        'user_liked', exists (
          select 1 from public.group_post_likes gpl
          where gpl.post_id = gp.id and gpl.user_id = v_user
        ),

        'comments', gp.comments,
        'author', jsonb_build_object(
          'id', gp.user_id,
          'name', coalesce(p.full_name, 'Utilizator ' || left(gp.user_id::text, 4)),
          'learning_style', p.learning_style
        )
      ) order by gp.created_at desc)
      from (
        select * from public.group_posts
        where group_id = p_group_id
        order by created_at desc
        limit 50
      ) gp
      join public.profiles p on p.id = gp.user_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_group_page(uuid) from public, anon;
grant execute on function public.get_group_page(uuid) to authenticated;

create or replace function public.get_public_groups()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', g.id,
      'name', g.name,
      'description', g.description,
      'topics', g.topics,
      'is_private', g.is_private,
      'created_by', g.created_by,
      'created_at', g.created_at,
      'member_count', (
        select count(*) from public.group_members gm where gm.group_id = g.id
      ),
      'is_member', exists (
        select 1 from public.group_members gm
        where gm.group_id = g.id and gm.user_id = v_user
      )
    ) order by (
      select count(*) from public.group_members gm where gm.group_id = g.id
    ) desc, g.created_at desc)
    from public.groups g
    where g.is_private = false
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.get_public_groups() from public, anon;
grant execute on function public.get_public_groups() to authenticated;

create or replace function public.get_live_sessions()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  return coalesce((
    select jsonb_agg(session_row)
    from (
      select jsonb_build_object(
        'id', ls.id,
        'group_id', ls.group_id,
        'title', ls.title,
        'description', ls.description,
        'starts_at', ls.starts_at,
        'ends_at', ls.ends_at,
        'status', ls.status,
        'max_participants', ls.max_participants,
        'created_by', ls.created_by,
        'created_at', ls.created_at,
        'participant_count', (
          select count(*) from public.live_session_participants lsp
          where lsp.live_session_id = ls.id
            and lsp.left_at is null
        ),
        'is_participant', exists (
          select 1 from public.live_session_participants lsp
          where lsp.live_session_id = ls.id
            and lsp.user_id = v_user
            and lsp.left_at is null
        ),
        'group', jsonb_build_object(
          'id', g.id,
          'name', g.name,
          'is_private', g.is_private
        )
      ) as session_row
      from (
        select *
        from public.live_sessions ls0
        where ls0.status in ('scheduled', 'live')

          and not (
            ls0.status = 'scheduled'
            and ls0.ends_at is not null
            and ls0.ends_at < now()
          )
          and (
            public.is_group_member(ls0.group_id)
            or exists (
              select 1 from public.groups gx
              where gx.id = ls0.group_id and gx.is_private = false
            )
            or public.is_admin()
          )
        order by case when ls0.status = 'live' then 0 else 1 end, ls0.starts_at asc
        limit 50
      ) ls
      join public.groups g on g.id = ls.group_id
    ) ordered
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.get_live_sessions() from public, anon;
grant execute on function public.get_live_sessions() to authenticated;

create or replace function public.join_live_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_session public.live_sessions;
  v_already boolean;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_session from public.live_sessions where id = p_session_id;
  if not found then
    raise exception 'session not found' using errcode = 'P0002';
  end if;

  if not (
    public.is_group_member(v_session.group_id)
    or v_session.group_id in (select id from public.groups where is_private = false)
    or public.is_admin()
  ) then
    raise exception 'not a member of this group' using errcode = '42501';
  end if;

  if v_session.status <> 'live' and v_session.status <> 'scheduled' then
    raise exception 'session is not joinable' using errcode = '42501';
  end if;

  if v_session.status = 'scheduled'
     and v_session.ends_at is not null
     and v_session.ends_at < now() then
    raise exception 'session is not joinable' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.live_session_participants lsp
    where lsp.live_session_id = p_session_id
      and lsp.user_id = v_user
      and lsp.left_at is null
  ) into v_already;

  if v_already then
    return jsonb_build_object('live_session_id', p_session_id, 'already_joined', true);
  end if;

  if v_session.max_participants is not null then
    if (
      select count(*)
      from public.live_session_participants lsp
      where lsp.live_session_id = p_session_id and lsp.left_at is null
    ) >= v_session.max_participants then
      raise exception 'session is full' using errcode = '42501';
    end if;
  end if;

  insert into public.live_session_participants (live_session_id, user_id)
  values (p_session_id, v_user)
  on conflict (live_session_id, user_id) do update set left_at = null;

  return jsonb_build_object('live_session_id', p_session_id, 'already_joined', v_already);
end;
$$;

revoke all on function public.join_live_session(uuid) from public, anon;
grant execute on function public.join_live_session(uuid) to authenticated;

create or replace function public.leave_live_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  update public.live_session_participants lsp
  set left_at = now()
  where lsp.live_session_id = p_session_id
    and lsp.user_id = v_user
    and lsp.left_at is null;

  return jsonb_build_object('live_session_id', p_session_id, 'left', true);
end;
$$;

revoke all on function public.leave_live_session(uuid) from public, anon;
grant execute on function public.leave_live_session(uuid) to authenticated;

create or replace function public.get_badge_progress(p_user_id uuid)
returns table (
  badge_id text,
  name text,
  description text,
  icon text,
  color text,
  category text,
  difficulty text,
  xp_reward integer,
  earned boolean,
  progress integer,
  max_progress integer,
  earned_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with
  p as (
    select * from public.profiles where id = p_user_id
  ),
  lesson_stats as (
    select
      (count(*) filter (where lp.completed))::integer as lessons_completed,
      (count(distinct l.learning_style)
        filter (where lp.completed and l.learning_style is not null))::integer
        as styles_completed,
      (count(*) filter (
        where lp.completed
          and l.learning_style is not null
          and l.learning_style = (select learning_style from p)
      ))::integer as style_specific_completed
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = p_user_id
  ),
  task_stats as (
    select (count(*))::integer as tasks_completed
    from public.tasks
    where user_id = p_user_id and status = 'done'
  ),
  goal_stats as (
    select (count(*))::integer as goals_completed
    from public.goals
    where user_id = p_user_id and completed
  ),
  method_stats as (
    select
      coalesce(max(count) filter (where method = 'pomodoro'), 0)::integer as pomodoro,
      coalesce(max(count) filter (where method = 'ambient_sounds'), 0)::integer as ambient_sounds
    from public.method_usage
    where user_id = p_user_id
  ),
  metrics as (
    select
      p.xp,
      p.highest_streak,
      public.level_for_xp(p.xp) as level,
      ls.lessons_completed,
      ls.styles_completed,
      ls.style_specific_completed,
      ts.tasks_completed,
      gs.goals_completed,
      ms.pomodoro,
      ms.ambient_sounds
    from p
    cross join lesson_stats ls
    cross join task_stats ts
    cross join goal_stats gs
    cross join method_stats ms
  )
  select
    b.id,
    b.name,
    b.description,
    b.icon,
    b.color,
    b.category,
    b.difficulty,
    b.xp_reward,
    (ub.user_id is not null) as earned,
    case b.id
      when 'first_lesson' then least(m.lessons_completed, 1)
      when 'five_lessons' then least(m.lessons_completed, 5)
      when 'ten_lessons' then least(m.lessons_completed, 10)
      when 'streak_3' then least(m.highest_streak, 3)
      when 'streak_7' then least(m.highest_streak, 7)
      when 'streak_30' then least(m.highest_streak, 30)
      when 'level_5' then least(m.level, 5)
      when 'xp_1000' then least(m.xp, 1000)
      when 'pomodoro_master' then least(m.pomodoro, 10)
      when 'sound_explorer' then least(m.ambient_sounds, 3)
      when 'task_master' then least(m.tasks_completed, 10)
      when 'learning_style_master' then least(m.style_specific_completed, 5)
      when 'goal_achiever' then least(m.goals_completed, 3)
      when 'knowledge_explorer' then least(m.styles_completed, 3)
      else 0
    end as progress,
    case b.id
      when 'first_lesson' then 1
      when 'five_lessons' then 5
      when 'ten_lessons' then 10
      when 'streak_3' then 3
      when 'streak_7' then 7
      when 'streak_30' then 30
      when 'level_5' then 5
      when 'xp_1000' then 1000
      when 'pomodoro_master' then 10
      when 'sound_explorer' then 3
      when 'task_master' then 10
      when 'learning_style_master' then 5
      when 'goal_achiever' then 3
      when 'knowledge_explorer' then 3
      else 1
    end as max_progress,
    ub.earned_at
  from public.badges b
  cross join metrics m
  left join public.user_badges ub
    on ub.user_id = p_user_id and ub.badge_id = b.id
  where b.is_active = true
  order by b.sort_order, b.id;
$$;

revoke all on function public.get_badge_progress(uuid) from public, anon, authenticated;

create or replace function public._award_badge(
  p_user_id uuid,
  p_badge_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_badge public.badges;
  v_inserted boolean := false;
begin
  select * into v_badge
  from public.badges
  where id = p_badge_id and is_active = true;

  if not found then
    return false;
  end if;

  insert into public.user_badges (user_id, badge_id)
  values (p_user_id, p_badge_id)
  on conflict (user_id, badge_id) do nothing;

  if found then
    v_inserted := true;

    if v_badge.xp_reward > 0 then
      perform public._award_xp(
        p_user_id,
        v_badge.xp_reward,
        'badge',
        p_badge_id,
        'badge:' || p_badge_id,
        jsonb_build_object('badge_id', p_badge_id)
      );
    end if;
  end if;

  return v_inserted;
end;
$$;

revoke all on function public._award_badge(uuid, text)
  from public, anon, authenticated;

create or replace function public._evaluate_badges(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_badge record;
  v_awarded text[] := '{}';
begin
  for v_badge in
    select badge_id
    from public.get_badge_progress(p_user_id)
    where not earned and progress >= max_progress
  loop
    if public._award_badge(p_user_id, v_badge.badge_id) then
      v_awarded := array_append(v_awarded, v_badge.badge_id);
    end if;
  end loop;
  return to_jsonb(v_awarded);
end;
$$;

revoke all on function public._evaluate_badges(uuid)
  from public, anon, authenticated;

create or replace function public.get_my_badge_progress()
returns table (
  badge_id text,
  name text,
  description text,
  icon text,
  color text,
  category text,
  difficulty text,
  xp_reward integer,
  earned boolean,
  progress integer,
  max_progress integer,
  earned_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  perform public.ensure_my_profile();
  perform public._evaluate_badges(v_user);
  return query select * from public.get_badge_progress(v_user);
end;
$$;

revoke all on function public.get_my_badge_progress() from public, anon;
grant execute on function public.get_my_badge_progress() to authenticated;

create or replace function public.get_streak_summary(p_days integer default 7)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_current integer := 0;
  v_highest integer := 0;
  v_series jsonb;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_days < 1 or p_days > 365 then
    raise exception 'days must be between 1 and 365' using errcode = '22023';
  end if;

  select streak, highest_streak
  into v_current, v_highest
  from public.profiles
  where id = v_user;

  select jsonb_agg(jsonb_build_object(
    'date', d::date,
    'lessons_completed', coalesce(da.lessons_completed, 0),
    'tasks_completed', coalesce(da.tasks_completed, 0),
    'goals_completed', coalesce(da.goals_completed, 0),
    'tools_used', coalesce(da.tools_used, 0),
    'xp_earned', coalesce(da.xp_earned, 0)
  ) order by d)
  into v_series
  from generate_series(
    current_date - (p_days - 1),
    current_date,
    interval '1 day'
  ) d
  left join public.daily_activity da
    on da.user_id = v_user and da.activity_date = d::date;

  return jsonb_build_object(
    'current_streak', coalesce(v_current, 0),
    'highest_streak', coalesce(v_highest, 0),
    'activity', coalesce(v_series, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_streak_summary(integer) from public, anon;
grant execute on function public.get_streak_summary(integer) to authenticated;

create or replace function public.delete_user_completely(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group record;
  v_new_owner uuid;
begin
  for v_group in
    select g.id
    from public.groups g
    join public.group_members gm on gm.group_id = g.id
    where gm.user_id = p_user_id and gm.role = 'owner'
  loop
    select gm.user_id into v_new_owner
    from public.group_members gm
    where gm.group_id = v_group.id and gm.user_id <> p_user_id
    order by case gm.role when 'admin' then 0 else 1 end, gm.joined_at
    limit 1;

    if v_new_owner is null then
      delete from public.groups where id = v_group.id;
    else
      update public.group_members
      set role = 'admin'
      where group_id = v_group.id and user_id = p_user_id;

      update public.group_members
      set role = 'owner'
      where group_id = v_group.id and user_id = v_new_owner;

      delete from public.group_members
      where group_id = v_group.id and user_id = p_user_id;
    end if;
  end loop;

  delete from public.profiles where id = p_user_id;
end;
$$;

revoke all on function public.delete_user_completely(uuid)
  from public, anon, authenticated;
grant execute on function public.delete_user_completely(uuid) to service_role;

create or replace function public.admin_adjust_xp(
  p_user_id uuid,
  p_amount integer,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_awarded boolean := false;
  v_total integer := 0;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_amount = 0 then
    raise exception 'amount cannot be zero' using errcode = '22023';
  end if;

  select awarded, total_xp
  into v_awarded, v_total
  from public._award_xp(
    p_user_id,
    p_amount,
    'admin',
    null,
    'admin:' || gen_random_uuid()::text,
    jsonb_build_object('reason', p_reason, 'actor', auth.uid())
  );

  return jsonb_build_object('awarded', v_awarded, 'total_xp', v_total);
end;
$$;

revoke all on function public.admin_adjust_xp(uuid, integer, text) from public, anon;
grant execute on function public.admin_adjust_xp(uuid, integer, text) to authenticated;

create or replace function public.prevent_goal_reward_change()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if old.completed and new.xp_reward <> old.xp_reward then
    raise exception 'xp_reward cannot be changed after completion'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists goals_prevent_reward_change on public.goals;
create trigger goals_prevent_reward_change
before update on public.goals
for each row execute function public.prevent_goal_reward_change();

alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.tasks enable row level security;
alter table public.goals enable row level security;
alter table public.journal_entries enable row level security;
alter table public.activity_log enable row level security;
alter table public.user_settings enable row level security;
alter table public.method_usage enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_posts enable row level security;
alter table public.xp_events enable row level security;
alter table public.daily_activity enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons
  for select to authenticated
  using (
    is_published = true
    or public.is_admin()
    or (public.is_teacher() and created_by = auth.uid())
  );

drop policy if exists lessons_insert on public.lessons;
create policy lessons_insert on public.lessons
  for insert to authenticated
  with check (
    public.is_admin()
    or (public.is_teacher() and created_by = auth.uid())
  );

drop policy if exists lessons_update on public.lessons;
create policy lessons_update on public.lessons
  for update to authenticated
  using (
    public.is_admin()
    or (public.is_teacher() and created_by = auth.uid())
  )
  with check (
    public.is_admin()
    or (public.is_teacher() and created_by = auth.uid())
  );

drop policy if exists lessons_delete on public.lessons;
create policy lessons_delete on public.lessons
  for delete to authenticated
  using (
    public.is_admin()
    or (public.is_teacher() and created_by = auth.uid())
  );

drop policy if exists lesson_progress_select on public.lesson_progress;
create policy lesson_progress_select on public.lesson_progress
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists tasks_insert on public.tasks;
create policy tasks_insert on public.tasks
  for insert to authenticated
  with check (user_id = auth.uid() and status <> 'done');

drop policy if exists tasks_update on public.tasks;
create policy tasks_update on public.tasks
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists tasks_delete on public.tasks;
create policy tasks_delete on public.tasks
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists goals_select on public.goals;
create policy goals_select on public.goals
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists goals_insert on public.goals;
create policy goals_insert on public.goals
  for insert to authenticated
  with check (user_id = auth.uid() and completed = false);

drop policy if exists goals_update on public.goals;
create policy goals_update on public.goals
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists goals_delete on public.goals;
create policy goals_delete on public.goals
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists journal_all on public.journal_entries;
create policy journal_all on public.journal_entries
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists activity_log_select on public.activity_log;
create policy activity_log_select on public.activity_log
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists user_settings_all on public.user_settings;
create policy user_settings_all on public.user_settings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists badges_select on public.badges;
create policy badges_select on public.badges
  for select to authenticated
  using (true);

drop policy if exists user_badges_select on public.user_badges;
create policy user_badges_select on public.user_badges
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'method_usage' and policyname = 'method_usage_select'
  ) then
    create policy method_usage_select on public.method_usage
      for select to authenticated
      using (user_id = auth.uid() or public.is_admin());
  end if;
end
$$;

drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups
  for select to authenticated
  using (
    is_private = false
    or public.is_group_member(id)
    or public.is_admin()
  );

drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_group_member(group_id)
    or public.is_admin()
  );

drop policy if exists group_posts_select on public.group_posts;
create policy group_posts_select on public.group_posts
  for select to authenticated
  using (
    public.is_group_member(group_id)
    or exists (
      select 1 from public.groups g
      where g.id = group_id and g.is_private = false
    )
    or public.is_admin()
  );

drop policy if exists group_posts_insert on public.group_posts;
create policy group_posts_insert on public.group_posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_group_member(group_id)
  );

drop policy if exists group_posts_update on public.group_posts;
create policy group_posts_update on public.group_posts
  for update to authenticated
  using (user_id = auth.uid() or public.is_group_admin(group_id))
  with check (user_id = auth.uid() or public.is_group_admin(group_id));

drop policy if exists group_posts_delete on public.group_posts;
create policy group_posts_delete on public.group_posts
  for delete to authenticated
  using (user_id = auth.uid() or public.is_group_admin(group_id));

drop policy if exists xp_events_select on public.xp_events;
create policy xp_events_select on public.xp_events
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists daily_activity_select on public.daily_activity;
create policy daily_activity_select on public.daily_activity
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, full_name, bio, learning_style, updated_at)
  on public.profiles to authenticated;

revoke all on public.lessons from anon, authenticated;
grant select on public.lessons to authenticated;
grant insert (
  title, description, content, content_path, difficulty, learning_style,
  xp_reward, estimated_duration, tags, is_published, created_by
) on public.lessons to authenticated;
grant update (
  title, description, content, content_path, difficulty, learning_style,
  xp_reward, estimated_duration, tags, is_published
) on public.lessons to authenticated;
grant delete on public.lessons to authenticated;

revoke all on public.lesson_progress from anon, authenticated;
grant select on public.lesson_progress to authenticated;

revoke all on public.tasks from anon, authenticated;
grant select on public.tasks to authenticated;
grant insert (user_id, title, description, status, task_priority, due_date, created_at)
  on public.tasks to authenticated;
grant update (title, description, task_priority, due_date, updated_at)
  on public.tasks to authenticated;
grant delete on public.tasks to authenticated;

revoke all on public.goals from anon, authenticated;
grant select on public.goals to authenticated;
grant insert (user_id, title, description, deadline, xp_reward, completed, created_at)
  on public.goals to authenticated;
grant update (title, description, deadline, xp_reward, updated_at)
  on public.goals to authenticated;
grant delete on public.goals to authenticated;

revoke all on public.journal_entries from anon, authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;

revoke all on public.user_settings from anon, authenticated;
grant select on public.user_settings to authenticated;
grant insert (user_id, focus_duration, short_break_duration, long_break_duration, created_at, updated_at)
  on public.user_settings to authenticated;
grant update (focus_duration, short_break_duration, long_break_duration, updated_at)
  on public.user_settings to authenticated;
grant delete on public.user_settings to authenticated;

revoke all on public.method_usage from anon, authenticated;
grant select on public.method_usage to authenticated;

revoke all on public.badges from anon, authenticated;
grant select on public.badges to authenticated;

revoke all on public.user_badges from anon, authenticated;
grant select on public.user_badges to authenticated;

revoke all on public.groups from anon, authenticated;
grant select (id, name, is_private)
  on public.groups to authenticated;

revoke all on public.group_members from anon, authenticated;
grant select on public.group_members to authenticated;

revoke all on public.group_activity from anon, authenticated;
grant select on public.group_activity to authenticated;

revoke all on public.live_sessions from anon, authenticated;
grant select, insert, update on public.live_sessions to authenticated;

revoke all on public.group_posts from anon, authenticated;
grant select on public.group_posts to authenticated;
grant insert (group_id, user_id, content, created_at)
  on public.group_posts to authenticated;
grant update (content) on public.group_posts to authenticated;
grant delete on public.group_posts to authenticated;

revoke all on public.xp_events from anon, authenticated;
grant select on public.xp_events to authenticated;

revoke all on public.daily_activity from anon, authenticated;
grant select on public.daily_activity to authenticated;

do $$
declare
  v_table record;
begin
  for v_table in
    select unnest(array[
      'user_badges',
      'group_activity',
      'live_sessions',
      'live_session_participants'
    ]) as tablename
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table.tablename
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_table.tablename);
    end if;
  end loop;
end $$;

update public.profiles p
set role = 'teacher'
from auth.users au
where p.id = au.id
  and (au.raw_user_meta_data ->> 'user_type') = 'teacher'
  and p.role <> 'teacher';
