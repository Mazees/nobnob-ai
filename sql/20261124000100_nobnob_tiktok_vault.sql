-- S1-10: penyimpanan token OAuth TikTok dalam Vault.
-- Jalankan sekali sebagai postgres melalui SQL Editor, setelah migrasi akses publik.
-- Tidak mengubah Auth, Post, statistik, ataupun konfigurasi OAuth TikTok.
-- Role backend awalnya NOLOGIN; aktifkan kredensial secara terpisah (lihat README).
begin;

create extension if not exists supabase_vault;

do $$
begin
    if to_regclass('public.accounts') is null or to_regclass('public.config') is null
       or not exists (select 1 from information_schema.columns
                      where table_schema = 'public' and table_name = 'accounts' and column_name = 'user_id') then
        raise exception 'Terapkan skema akses publik NobNob dahulu.';
    end if;
    if to_regclass('vault.secrets') is null or to_regclass('vault.decrypted_secrets') is null then
        raise exception 'Supabase Vault belum tersedia.';
    end if;
end;
$$;

-- Jangan berikan membership role ini kepada authenticator, anon, atau authenticated.
create role nobnob_tiktok_backend nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create schema nobnob_tiktok;
revoke all on schema nobnob_tiktok from public, anon, authenticated;
grant usage on schema nobnob_tiktok to nobnob_tiktok_backend;
do $$ begin
    execute format('grant connect on database %I to nobnob_tiktok_backend', current_database());
end $$;

-- Defense in depth: browser tidak mendapat reference/token melalui tabel atau Vault.
-- Grant kolom aman accounts yang sudah tersedia tetap dipertahankan.
revoke all on public.accounts from nobnob_tiktok_backend;
revoke select (token_secret_id), insert (token_secret_id), update (token_secret_id)
    on public.accounts from public, anon, authenticated;
-- Vault dikelola Supabase. Jangan REVOKE ALL FUNCTIONS/TABLES pada schema
-- extension: postgres bukan pemilik fungsi kriptografi internal supabase_admin.
-- Pertahankan ACL bawaan; hentikan migrasi bila sudah ada akses langsung yang luas.
do $$
declare
    checked_role text;
begin
    foreach checked_role in array array['anon', 'authenticated', 'nobnob_tiktok_backend'] loop
        if has_schema_privilege(checked_role, 'vault', 'USAGE') and (
            has_table_privilege(checked_role, 'vault.decrypted_secrets', 'SELECT')
            or has_table_privilege(checked_role, 'vault.secrets', 'SELECT')
        ) then
            raise exception 'Akses Vault langsung untuk role % harus diperiksa sebelum migrasi.', checked_role;
        end if;
    end loop;
end;
$$;

create function nobnob_tiktok.save_tokens(
    p_user_id uuid,
    p_open_id text,
    p_access_token text,
    p_refresh_token text,
    p_expires_at timestamptz,
    p_refresh_expires_at timestamptz,
    p_display_name text default null,
    p_avatar_url text default null,
    p_previous_refresh_token text default null
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    account public.accounts%rowtype;
    secret_id uuid;
    payload text;
    old_payload jsonb;
begin
    -- p_user_id wajib berasal dari guard server, bukan body/query pengguna.
    if p_user_id is null or p_open_id is null or btrim(p_open_id) = ''
       or char_length(p_open_id) > 1024
       or p_access_token is null or btrim(p_access_token) = '' or char_length(p_access_token) > 16384
       or p_refresh_token is null or btrim(p_refresh_token) = '' or char_length(p_refresh_token) > 16384
       or p_expires_at is null or p_expires_at <= now()
       or p_refresh_expires_at is null or p_refresh_expires_at <= now() then
        raise sqlstate 'PT422' using message = 'Data token TikTok tidak valid.';
    end if;
    -- Lock profil juga menangani dua callback pertama yang berjalan bersamaan.
    perform 1 from public.config where user_id = p_user_id for update;
    if not found then
        raise sqlstate 'PT409' using message = 'Profil usaha belum tersedia.';
    end if;
    select * into account from public.accounts where user_id = p_user_id for update;
    if account.id is not null and account.open_id <> p_open_id then
        raise sqlstate 'PT409' using message = 'Pergantian identitas TikTok belum didukung.';
    end if;
    if p_previous_refresh_token is not null then
        if account.status is distinct from 'connected' or account.token_secret_id is null then
            raise sqlstate 'PT409' using message = 'Koneksi TikTok telah berubah; muat ulang koneksi.';
        end if;
        select decrypted_secret::jsonb into old_payload
            from vault.decrypted_secrets where id = account.token_secret_id;
        if old_payload ->> 'refresh_token' is distinct from p_previous_refresh_token then
            raise sqlstate 'PT409' using message = 'Token telah diperbarui; muat ulang koneksi.';
        end if;
    end if;
    payload := jsonb_build_object(
        'access_token', p_access_token,
        'refresh_token', p_refresh_token,
        'refresh_expires_at', p_refresh_expires_at
    )::text;
    secret_id := account.token_secret_id;
    if secret_id is null then
        secret_id := vault.create_secret(payload, null, 'NobNob TikTok OAuth');
    else
        perform 1 from vault.secrets where id = secret_id;
        if not found then
            raise sqlstate 'PT503' using message = 'Penyimpanan token tidak tersedia.';
        end if;
        perform vault.update_secret(secret_id, payload);
    end if;
    insert into public.accounts (user_id, open_id, display_name, avatar_url, status, token_secret_id, expires_at)
    values (p_user_id, p_open_id, p_display_name, p_avatar_url, 'connected', secret_id, p_expires_at)
    on conflict (user_id) do update set
        display_name = excluded.display_name,
        avatar_url = excluded.avatar_url,
        status = 'connected', token_secret_id = excluded.token_secret_id,
        expires_at = excluded.expires_at
    returning * into account;
    return jsonb_build_object('id', account.id, 'status', account.status,
        'display_name', account.display_name, 'avatar_url', account.avatar_url,
        'expires_at', account.expires_at, 'has_token', true);
exception when unique_violation then
    -- Seluruh statement (termasuk perubahan Vault) di-rollback.
    raise sqlstate 'PT409' using message = 'Koneksi TikTok tidak dapat digunakan.';
end;
$$;

create function nobnob_tiktok.read_tokens(p_user_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    account public.accounts%rowtype;
    payload jsonb;
begin
    select * into account from public.accounts where user_id = p_user_id for share;
    if account.id is null or account.status <> 'connected' or account.token_secret_id is null then
        raise sqlstate 'PT409' using message = 'Akun TikTok belum terhubung.';
    end if;
    select decrypted_secret::jsonb into payload from vault.decrypted_secrets where id = account.token_secret_id;
    if payload is null or payload ->> 'access_token' is null or payload ->> 'refresh_token' is null
       or payload ->> 'refresh_expires_at' is null then
        raise sqlstate 'PT503' using message = 'Penyimpanan token tidak tersedia.';
    end if;
    -- HASIL INI HANYA UNTUK SERVER. Jangan serialize ke respons API atau log.
    return payload || jsonb_build_object('open_id', account.open_id, 'expires_at', account.expires_at);
end;
$$;

create function nobnob_tiktok.disconnect(p_user_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    account public.accounts%rowtype;
begin
    perform 1 from public.config where user_id = p_user_id for update;
    if not found then
        raise sqlstate 'PT409' using message = 'Profil usaha belum tersedia.';
    end if;
    select * into account from public.accounts where user_id = p_user_id for update;
    if account.id is not null then
        update public.accounts set status = 'disconnected', token_secret_id = null,
            expires_at = null, sync_state = '{}'::jsonb where id = account.id;
        if account.token_secret_id is not null then
            delete from vault.secrets where id = account.token_secret_id;
        end if;
    end if;
    return jsonb_build_object('status', 'disconnected', 'has_token', false);
end;
$$;

revoke all on all functions in schema nobnob_tiktok from public, anon, authenticated;
grant execute on function nobnob_tiktok.save_tokens(uuid,text,text,text,timestamptz,timestamptz,text,text,text),
    nobnob_tiktok.read_tokens(uuid), nobnob_tiktok.disconnect(uuid)
    to nobnob_tiktok_backend;

-- Jangan expose schema nobnob_tiktok/vault di Data API.
-- Tidak memberi SELECT Vault/accounts, BYPASSRLS, membership postgres, atau service_role ke backend.
commit;
