    -- NobNob: migrasi skema internal satu usaha -> publik satu pengguna satu usaha.
-- Jalankan SELURUH file sebagai migration owner (SQL Editor), setelah review Mada.
-- PRASYARAT: nonaktifkan Before User Created Hook whitelist di Dashboard Supabase.
-- DATA APLIKASI LAMA DIKOSONGKAN, termasuk satu Post percobaan dan whitelist.
-- auth.users, auth.identities, akun Google dan konfigurasi OAuth TIDAK dihapus.
-- Guard/callback aplikasi lama tidak kompatibel setelah commit. Siapkan perubahan
-- auth publik/onboarding sebelum membuka aplikasi kembali. Tidak memakai service_role.
-- Hanya untuk skema legacy di 20261110000100 + posts_member_mutations (opsional).
-- Bukan bootstrap database kosong dan bukan skrip yang boleh dijalankan berulang.

begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

lock table public.users, public.config, public.accounts, public.posts,
    public.ai_messages in access exclusive mode;

-- Jangan diam-diam menghapus data produksi yang muncul setelah perencanaan.
do $$
begin
    if not exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'users'
          and column_name = 'auth_user_id'
    ) or exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'posts'
          and column_name = 'user_id'
    ) then
        raise exception 'Skema bukan legacy yang diharapkan atau migrasi sudah diterapkan.';
    end if;
    if (select count(*) from public.posts) > 1
       or exists (select 1 from public.accounts)
       or exists (select 1 from public.ai_messages)
       or (select count(*) from public.config) > 1
       or exists (select 1 from public.config where ai_key_secret_id is not null) then
        raise exception 'Data aplikasi melampaui kondisi uji yang disepakati. Migrasi dibatalkan; review dan rencanakan pemindahan data bersama Mada.';
    end if;
    if to_regclass('auth.users') is null then
        raise exception 'Tabel Supabase Auth tidak tersedia.';
    end if;
end;
$$;

-- Hapus policy legacy HANYA pada lima tabel NobNob. Tidak memakai DROP CASCADE.
do $$
declare
    item record;
begin
    for item in
        select tablename, policyname from pg_policies
        where schemaname = 'public'
          and tablename in ('users', 'config', 'accounts', 'posts', 'ai_messages')
    loop
        execute format('drop policy %I on public.%I', item.policyname, item.tablename);
    end loop;
end;
$$;

-- Urutan dependensi: wrapper -> implementasi -> helper admin -> helper anggota.
-- Hook dashboard harus sudah dinonaktifkan; SQL tidak mengubah konfigurasi Auth.
drop function if exists public.claim_whitelist_membership();
drop function if exists nobnob_private.claim_whitelist_membership();
drop function if exists public.hook_check_signup_whitelist(jsonb);
drop function if exists nobnob_private.is_admin();
drop function if exists nobnob_private.current_member_id();

-- Hanya data aplikasi legacy; tidak menyentuh schema auth atau Vault.
delete from public.ai_messages;
delete from public.posts;
delete from public.accounts;
delete from public.config;
delete from public.users;

-- ID profil baru langsung memakai UUID Auth. Tidak ada seed admin/whitelist.
alter table public.users
    drop column role,
    drop column auth_user_id,
    drop column revoked_at,
    alter column id set default auth.uid(),
    add constraint users_auth_user_fk foreign key (id)
        references auth.users(id) on delete restrict;

-- Satu config per pengguna. Config dibuat oleh onboarding, bukan baris global.
alter table public.config
    drop column id,
    add column user_id uuid not null references public.users(id) on delete restrict,
    add constraint config_pkey primary key (user_id),
    alter column name set not null;
alter table public.config alter column user_id set default auth.uid();

drop index if exists public.accounts_singleton;
alter table public.accounts
    add column user_id uuid not null references public.users(id) on delete restrict,
    add constraint accounts_user_id_key unique (user_id);
-- open_id UNIQUE tetap dipertahankan: satu TikTok tidak dipakai beberapa pemilik.

alter table public.posts
    add column user_id uuid not null references public.users(id) on delete restrict,
    add constraint posts_title_length check (char_length(title) <= 160);
alter table public.posts alter column user_id set default auth.uid();

drop index if exists public.posts_status_schedule_idx;
drop index if exists public.posts_updated_order_idx;
drop index if exists public.posts_tiktok_video_unique_idx;
create index posts_user_status_schedule_idx on public.posts (user_id, status, scheduled_at);
create index posts_user_updated_order_idx on public.posts (user_id, updated_at desc, id desc);
create unique index posts_user_tiktok_video_unique_idx
    on public.posts (user_id, (substring(video_url from '[0-9]+$')))
    where video_url is not null;
-- Constraint status/URL, duration dan trigger updated_at legacy tetap dipakai.

alter table public.ai_messages
    alter column user_id set default auth.uid(),
    alter column role set default 'user';
drop index if exists public.ai_messages_conversation_order_idx;
create index ai_messages_owner_conversation_order_idx
    on public.ai_messages (user_id, conversation_id, created_at, id);

-- Cabut TABLE dan COLUMN grant lama. REVOKE tabel saja tidak menghapus column grant.
revoke all privileges on table public.users, public.config, public.accounts,
    public.posts, public.ai_messages from public, anon, authenticated;
do $$
declare
    item record;
begin
    for item in
        select c.relname as table_name,
            string_agg(quote_ident(a.attname), ', ' order by a.attnum) as columns
        from pg_class as c
        join pg_namespace as n on n.oid = c.relnamespace
        join pg_attribute as a on a.attrelid = c.oid
        where n.nspname = 'public'
          and c.relname in ('users', 'config', 'accounts', 'posts', 'ai_messages')
          and a.attnum > 0 and not a.attisdropped
        group by c.relname
    loop
        execute format(
            'revoke all privileges (%s) on table public.%I from public, anon, authenticated',
            item.columns, item.table_name
        );
    end loop;
end;
$$;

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

-- Tidak ada fungsi whitelist yang tersisa atau RPC privileged baru pada migrasi ini.
-- touch_post() dipakai trigger; jangan dibuka sebagai RPC browser.
revoke execute on function nobnob_private.touch_post() from public, anon, authenticated;

commit;
