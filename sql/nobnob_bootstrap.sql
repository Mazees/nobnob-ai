-- NobNob: bootstrap lengkap untuk PROJECT SUPABASE BARU.
-- Versi skema: 22 November 2026, sampai penyimpanan percakapan AI Studio.
-- Jalankan SELURUH file satu kali di SQL Editor sebagai pemilik project.
-- Jangan jalankan pada project lama yang tabel NobNob-nya sudah tersedia.
-- Tidak menghapus data; berhenti jika salah satu tabel NobNob sudah ada.
-- Tidak membuat/memindahkan akun Auth atau mengatur Google/TikTok OAuth.
-- Tidak ada whitelist, role admin aplikasi, seed user/config, atau service_role.
-- Satu akun Auth = satu pengguna = satu profil usaha; koneksi TikTok maksimal satu.
-- Sumber: migrasi akses publik 20261120000100, sesi 20261122000100,
-- dan penyimpanan pesan 20261122000200. Tidak perlu menjalankan migrasi lama
-- sesudah bootstrap ini. Untuk project yang sudah ada, gunakan migrasi bertahap.

begin;

-- 1. Prasyarat dan perlindungan project yang sudah terisi.
do $$
begin
    if to_regclass('auth.users') is null
       or to_regprocedure('auth.uid()') is null
       or to_regprocedure('auth.jwt()') is null then
        raise exception 'Jalankan pada project Supabase dengan Auth yang sudah tersedia.';
    end if;
    if exists (
        select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname in ('users', 'config', 'accounts', 'posts', 'ai_conversations', 'ai_messages')
    ) then
        raise exception 'Tabel NobNob sudah ada. Bootstrap hanya untuk project baru; gunakan migrasi bertahap pada project lama.';
    end if;
end;
$$;

create schema if not exists nobnob_private;
revoke all on schema nobnob_private from public, anon, authenticated;

-- 2. Enam tabel aplikasi. Data pengguna dibuat oleh login/onboarding.
create table public.users (
    id uuid primary key default auth.uid(),
    email text not null unique,
    constraint users_normalized_email check (
        email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    ),
    constraint users_auth_user_fk foreign key (id) references auth.users(id) on delete restrict
);

create table public.config (
    user_id uuid primary key default auth.uid() references public.users(id) on delete restrict,
    name text not null check (name is null or btrim(name) <> ''),
    description text not null default '',
    preference text not null default '',
    ai_base_url text,
    ai_model text,
    ai_key_secret_id uuid
);

create table public.accounts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null unique references public.users(id) on delete restrict,
    open_id text not null unique check (btrim(open_id) <> ''),
    display_name text,
    avatar_url text,
    status text not null default 'connected'
        check (status in ('connected', 'disconnected', 'reconnect_required')),
    token_secret_id uuid,
    expires_at timestamptz,
    last_sync_at timestamptz,
    sync_state jsonb not null default '{}'::jsonb check (jsonb_typeof(sync_state) = 'object')
);

create table public.posts (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.users(id) on delete restrict,
    title text not null check (btrim(title) <> ''),
    content text not null default '',
    duration_seconds integer check (duration_seconds > 0),
    caption text not null default '',
    hashtags text[] not null default '{}',
    scheduled_at timestamptz,
    status text not null default 'draft',
    video_url text check (
        video_url ~ '^https://www[.]tiktok[.]com/@[^/[:space:]?#]+/video/[0-9]+$'
    ),
    prediction jsonb check (prediction is null or jsonb_typeof(prediction) = 'object'),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint posts_title_length check (char_length(title) <= 160),
    constraint posts_status_requirements check (
        (status = 'draft' and scheduled_at is null and video_url is null)
        or (status = 'scheduled' and scheduled_at is not null and video_url is null)
        or (status = 'uploaded' and video_url is not null)
    )
);

create table public.ai_conversations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.users(id) on delete restrict,
    title text not null check (title = btrim(title) and char_length(title) between 1 and 160),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (id, user_id)
);

create table public.ai_messages (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null,
    user_id uuid not null default auth.uid() references public.users(id) on delete restrict,
    role text not null default 'user' check (role in ('user', 'assistant')),
    content text not null default '',
    created_at timestamptz not null default now(),
    request_key uuid unique,
    response_state jsonb check (response_state is null or jsonb_typeof(response_state) = 'object'),
    post_proposal jsonb check (post_proposal is null or jsonb_typeof(post_proposal) = 'object'),
    constraint ai_messages_assistant_fields check (
        role = 'assistant' or (request_key is null and response_state is null and post_proposal is null)
    ),
    constraint ai_messages_conversation_owner_fk foreign key (conversation_id, user_id)
        references public.ai_conversations (id, user_id) on delete restrict
);


-- 3. Indeks pencarian, urutan, dan keunikan.
create index posts_user_status_schedule_idx on public.posts (user_id, status, scheduled_at);
create index posts_user_updated_order_idx on public.posts (user_id, updated_at desc, id desc);
create unique index posts_user_tiktok_video_unique_idx
    on public.posts (user_id, (substring(video_url from '[0-9]+$')))
    where video_url is not null;
create index ai_messages_user_idx on public.ai_messages (user_id);
create index ai_messages_owner_conversation_order_idx on public.ai_messages (user_id, conversation_id, created_at, id);
create index ai_conversations_owner_activity_idx on public.ai_conversations (user_id, updated_at desc, id desc);

-- 4. Trigger pembaruan waktu. Fungsi internal tidak dibuka sebagai RPC.
create function nobnob_private.touch_post()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create trigger posts_touch_before_update
before update on public.posts
for each row execute function nobnob_private.touch_post();
revoke execute on function nobnob_private.touch_post() from public, anon, authenticated;
create function nobnob_private.touch_ai_conversation()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
    new.updated_at := clock_timestamp();
    return new;
end;
$$;
create trigger ai_conversations_touch_before_update
    before update on public.ai_conversations
    for each row execute function nobnob_private.touch_ai_conversation();

create function nobnob_private.touch_ai_conversation_from_message()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
    update public.ai_conversations set updated_at = clock_timestamp()
    where id = new.conversation_id and user_id = new.user_id;
    return new;
end;
$$;
create trigger ai_messages_touch_conversation_after_insert
    after insert on public.ai_messages
    for each row execute function nobnob_private.touch_ai_conversation_from_message();

revoke execute on function nobnob_private.touch_ai_conversation() from public, anon, authenticated;
revoke execute on function nobnob_private.touch_ai_conversation_from_message() from public, anon, authenticated;

-- 5. Akses eksplisit dan RLS: data dibatasi pemilik, secret tidak dibuka.
revoke all privileges on table public.users, public.config, public.accounts, public.posts, public.ai_messages from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select (id, email), insert (id, email), update (email)
    on public.users to authenticated;
grant select (user_id, name, description, preference, ai_base_url, ai_model),
    insert (user_id, name, description, preference, ai_base_url, ai_model),
    update (name, description, preference, ai_base_url, ai_model)
    on public.config to authenticated;
grant select (id, user_id, open_id, display_name, avatar_url, status,
    expires_at, last_sync_at) on public.accounts to authenticated;
grant select on public.posts to authenticated;
grant insert (user_id, title, content, duration_seconds, caption, hashtags,
    scheduled_at, status, video_url) on public.posts to authenticated;
grant update (title, content, duration_seconds, caption, hashtags,
    scheduled_at, status, video_url, prediction) on public.posts to authenticated;
grant delete on public.posts to authenticated;
grant select (id, conversation_id, user_id, role, content, created_at)
    on public.ai_messages to authenticated;
grant insert (conversation_id, role, content) on public.ai_messages to authenticated;

-- Koneksi/token TikTok, secret AI, serta pesan assistant dipersiapkan lewat operasi
-- server/fungsi terbatasi pada tugas integrasi berikutnya. Tidak diberi broad DML
-- grant kepada authenticated. RLS bukan pengganti verifikasi provider di server.

alter table public.users enable row level security;
alter table public.config enable row level security;
alter table public.accounts enable row level security;
alter table public.posts enable row level security;
alter table public.ai_messages enable row level security;

create policy users_owner_select on public.users for select to authenticated
    using (id = (select auth.uid()));
create policy users_owner_insert on public.users for insert to authenticated
    with check (
        id = (select auth.uid())
        and email = lower(btrim((select auth.jwt()) ->> 'email'))
    );
create policy users_owner_update on public.users for update to authenticated
    using (id = (select auth.uid()))
    with check (
        id = (select auth.uid())
        and email = lower(btrim((select auth.jwt()) ->> 'email'))
    );

create policy config_owner_select on public.config for select to authenticated
    using (user_id = (select auth.uid()));
create policy config_owner_insert on public.config for insert to authenticated
    with check (user_id = (select auth.uid()));
create policy config_owner_update on public.config for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

create policy accounts_owner_select on public.accounts for select to authenticated
    using (user_id = (select auth.uid()));

create policy posts_owner_select on public.posts for select to authenticated
    using (user_id = (select auth.uid()));
create policy posts_owner_insert on public.posts for insert to authenticated
    with check (user_id = (select auth.uid()));
create policy posts_owner_update on public.posts for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));
create policy posts_owner_delete on public.posts for delete to authenticated
    using (user_id = (select auth.uid()));

create policy messages_owner_select on public.ai_messages for select to authenticated
    using (user_id = (select auth.uid()));
create policy messages_owner_insert on public.ai_messages for insert to authenticated
    with check (
        user_id = (select auth.uid()) and role = 'user'
        and request_key is null and response_state is null and post_proposal is null
    );
alter table public.ai_conversations enable row level security;
revoke all on public.ai_conversations from public, anon, authenticated;
grant select on public.ai_conversations to authenticated;
grant insert (id, title) on public.ai_conversations to authenticated;
grant update (title, updated_at) on public.ai_conversations to authenticated;

create policy conversations_owner_select on public.ai_conversations
    for select to authenticated using (user_id = (select auth.uid()));
create policy conversations_owner_insert on public.ai_conversations
    for insert to authenticated with check (user_id = (select auth.uid()));
create policy conversations_owner_update on public.ai_conversations
    for update to authenticated using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

-- 6. RPC penyimpanan pesan atomik dan idempoten. Tidak memakai service_role.
grant insert (id) on public.ai_messages to authenticated;

create function public.save_ai_user_message(
    p_conversation_id uuid,
    p_message_id uuid,
    p_content text,
    p_create boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
    owner_id uuid := auth.uid();
    clean_content text := btrim(p_content, E' \t\r\n');
    inserted_id uuid;
    conversation public.ai_conversations%rowtype;
    message record;
    is_new boolean := false;
begin
    if owner_id is null then
        raise sqlstate 'PT401' using message = 'Sesi diperlukan.';
    end if;
    if p_conversation_id is null or p_message_id is null or p_create is null
       or clean_content is null or char_length(clean_content) = 0
       or char_length(clean_content) > 10000 then
        raise sqlstate 'PT422' using message = 'Pesan wajib diisi, maksimal 10000 karakter.';
    end if;

    if p_create then
        insert into public.ai_conversations (id, title)
        values (p_conversation_id, btrim(left(regexp_replace(clean_content, '[[:space:]]+', ' ', 'g'), 160)))
        on conflict (id) do nothing returning id into inserted_id;
    end if;

    select * into conversation from public.ai_conversations
    where id = p_conversation_id and user_id = owner_id for update;
    if not found then
        raise sqlstate 'PT404' using message = 'Percakapan tidak ditemukan.';
    end if;

    select id, conversation_id, role, content, created_at into message from public.ai_messages
    where id = p_message_id and user_id = owner_id;
    if found then
        if p_create and inserted_id is null and message.id <> (
            select id from public.ai_messages where conversation_id = p_conversation_id
            and user_id = owner_id and role = 'user' order by created_at, id limit 1
        ) then
            raise sqlstate 'PT409' using message = 'Permintaan ini bukan pengulangan pesan pertama.';
        end if;
        if message.conversation_id <> p_conversation_id or message.role <> 'user'
           or message.content <> clean_content then
            raise sqlstate 'PT409' using message = 'ID pesan sudah digunakan untuk isi atau percakapan lain.';
        end if;
    else
        if p_create and inserted_id is null then
            raise sqlstate 'PT409' using message = 'Percakapan sudah dibuat dengan pesan pertama lain.';
        end if;
        begin
            insert into public.ai_messages (id, conversation_id, role, content)
            values (p_message_id, p_conversation_id, 'user', clean_content)
            returning id, conversation_id, role, content, created_at into message;
        exception when unique_violation then
            raise sqlstate 'PT409' using message = 'ID pesan sudah digunakan.';
        end;
        is_new := true;
        select * into conversation from public.ai_conversations
        where id = p_conversation_id and user_id = owner_id;
    end if;

    return jsonb_build_object(
        'conversation', to_jsonb(conversation),
        'message', jsonb_build_object('id', message.id, 'conversation_id', message.conversation_id,
            'role', message.role, 'content', message.content, 'created_at', message.created_at),
        'created', is_new
    );
end;
$$;

revoke execute on function public.save_ai_user_message(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.save_ai_user_message(uuid, uuid, text, boolean) to authenticated;

-- Pengaturan di luar SQL: aktifkan Google provider, atur URL situs/redirect,
-- isi environment aplikasi dengan URL dan publishable key project baru.
-- Koneksi TikTok serta penyimpanan secret provider mengikuti implementasi fiturnya.
-- Akun Auth dan data project lama tidak ikut dipindahkan oleh bootstrap ini.
commit;
