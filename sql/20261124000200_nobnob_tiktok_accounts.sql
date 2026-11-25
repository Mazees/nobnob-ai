-- Accounts TikTok: ciphertext AES-GCM, OAuth state sekali pakai dan lease refresh.
-- Jalankan sekali setelah 20261124000100_nobnob_tiktok_vault.sql sebagai postgres.
-- Tidak mengubah izin internal Vault; tidak menyimpan statistik/video.
begin;
do $$
begin
  if to_regprocedure('nobnob_tiktok.read_tokens(uuid)') is null then
    raise exception 'Terapkan migrasi Vault TikTok S1-10 terlebih dahulu.';
  end if;
  if exists(select 1 from public.accounts where token_secret_id is not null) then
    raise exception 'Reference token legacy ditemukan. Konversi token dengan backend atau putuskan koneksi secara terkontrol dahulu; migrasi tidak menghapus token.';
  end if;
end;
$$;

create table nobnob_tiktok.oauth_requests (
  user_id uuid primary key references public.users(id) on delete cascade,
  request_id uuid not null unique,
  state_hash text not null,
  binding_hash text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz
);
revoke all on nobnob_tiktok.oauth_requests from public, anon, authenticated, nobnob_tiktok_backend;

create function nobnob_tiktok.validate_envelope(p_envelope jsonb)
returns void language plpgsql set search_path='' as $$
begin
 if p_envelope is null or jsonb_typeof(p_envelope)<>'object'
    or p_envelope->>'v' is distinct from '1'
    or coalesce(p_envelope->>'kid','') !~ '^[a-f0-9]{16}$'
    or coalesce(p_envelope->>'iv','') !~ '^[A-Za-z0-9+/]{16}$'
    or coalesce(p_envelope->>'tag','') !~ '^[A-Za-z0-9+/]{22}==$'
    or coalesce(p_envelope->>'ciphertext','') !~ '^[A-Za-z0-9+/]+={0,2}$'
    or length(p_envelope::text)>100000
    or exists(select 1 from jsonb_object_keys(p_envelope) k where k not in ('v','kid','iv','tag','ciphertext')) then
   raise sqlstate 'PT422' using message='Envelope token tidak valid.';
 end if;
end; $$;

create function nobnob_tiktok.begin_oauth(p_user_id uuid,p_request_id uuid,p_state_hash text,p_binding_hash text)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.config where user_id=p_user_id for update;
 if not found then raise sqlstate 'PT409' using message='Profil usaha belum tersedia.'; end if;
 if p_request_id is null or p_state_hash is null or p_binding_hash is null
   or p_state_hash !~ '^[a-f0-9]{64}$' or p_binding_hash !~ '^[a-f0-9]{64}$' then
   raise sqlstate 'PT422' using message='Permintaan koneksi tidak valid.';
 end if;
 insert into nobnob_tiktok.oauth_requests(user_id,request_id,state_hash,binding_hash,expires_at)
 values(p_user_id,p_request_id,p_state_hash,p_binding_hash,now()+interval '10 minutes')
 on conflict(user_id) do update set request_id=excluded.request_id,state_hash=excluded.state_hash,
 binding_hash=excluded.binding_hash,expires_at=excluded.expires_at,consumed_at=null;
end; $$;

create function nobnob_tiktok.consume_oauth(p_user_id uuid,p_state_hash text,p_binding_hash text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 update nobnob_tiktok.oauth_requests set consumed_at=now()
 where user_id=p_user_id and state_hash=p_state_hash and binding_hash=p_binding_hash
 and consumed_at is null and expires_at>now() returning request_id into result;
 if result is null then raise sqlstate 'PT409' using message='Permintaan koneksi tidak berlaku.'; end if;
 return result;
end; $$;

create function nobnob_tiktok.read_connection(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.accounts%rowtype; envelope jsonb;
begin
 select * into a from public.accounts where user_id=p_user_id for share;
 if not found then return null; end if;
 if a.token_secret_id is not null then
   select decrypted_secret::jsonb into envelope from vault.decrypted_secrets where id=a.token_secret_id;
   if envelope is null then raise sqlstate 'PT503' using message='Penyimpanan koneksi belum tersedia.'; end if;
   perform nobnob_tiktok.validate_envelope(envelope);
 end if;
 return jsonb_build_object('id',a.id,'open_id',a.open_id,'display_name',a.display_name,
   'avatar_url',a.avatar_url,'status',a.status,'expires_at',a.expires_at,'last_sync_at',a.last_sync_at,
   'envelope',envelope,'epoch',a.sync_state->>'epoch','version',a.sync_state->>'version',
   'scopes',coalesce(a.sync_state->'scopes','[]'::jsonb));
end; $$;

create function nobnob_tiktok.save_connection(
 p_user_id uuid,p_request_id uuid,p_open_id text,p_display_name text,p_avatar_url text,
 p_expires_at timestamptz,p_envelope jsonb,p_scopes text[])
returns void language plpgsql security definer set search_path='' as $$
declare a public.accounts%rowtype; secret_id uuid;
begin
 perform nobnob_tiktok.validate_envelope(p_envelope);
 if p_open_id is null or btrim(p_open_id)='' or length(p_open_id)>1024 or
    p_expires_at is null or p_expires_at<=now() or
    not coalesce(p_scopes @> array['user.info.basic','video.list'],false) then
   raise sqlstate 'PT422' using message='Data koneksi TikTok tidak valid.';
 end if;
 perform 1 from public.config where user_id=p_user_id for update;
 if not found then raise sqlstate 'PT409' using message='Profil usaha belum tersedia.'; end if;
 perform 1 from nobnob_tiktok.oauth_requests where user_id=p_user_id and request_id=p_request_id
   and consumed_at is not null and expires_at>now() for update;
 if not found then raise sqlstate 'PT409' using message='Permintaan koneksi telah berubah.'; end if;
 select * into a from public.accounts where user_id=p_user_id for update;
 if a.id is not null and a.open_id<>p_open_id then
   raise sqlstate 'PT409' using message='Hubungkan kembali akun TikTok yang sama.';
 end if;
 secret_id:=a.token_secret_id;
 if secret_id is null then
   secret_id:=vault.create_secret(p_envelope::text,null,'NobNob encrypted TikTok connection');
 else
   perform 1 from vault.secrets where id=secret_id;
   if not found then raise sqlstate 'PT503' using message='Penyimpanan koneksi belum tersedia.'; end if;
   perform vault.update_secret(secret_id,p_envelope::text);
 end if;
 insert into public.accounts(user_id,open_id,display_name,avatar_url,status,token_secret_id,expires_at,last_sync_at,sync_state)
 values(p_user_id,p_open_id,p_display_name,p_avatar_url,'connected',secret_id,p_expires_at,now(),
 jsonb_build_object('epoch',gen_random_uuid(),'version',gen_random_uuid(),'scopes',p_scopes))
 on conflict(user_id) do update set display_name=excluded.display_name,avatar_url=excluded.avatar_url,
 status='connected',token_secret_id=excluded.token_secret_id,expires_at=excluded.expires_at,
 last_sync_at=excluded.last_sync_at,sync_state=excluded.sync_state;
 delete from nobnob_tiktok.oauth_requests where user_id=p_user_id and request_id=p_request_id;
exception when unique_violation then
 raise sqlstate 'PT409' using message='Akun TikTok tidak dapat dihubungkan.';
end; $$;

create function nobnob_tiktok.claim_refresh(p_user_id uuid,p_version text,p_lease_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 update public.accounts set sync_state=sync_state||jsonb_build_object(
   'refresh_lease',p_lease_id,'refresh_until',now()+interval '45 seconds')
 where user_id=p_user_id and status='connected' and sync_state->>'version'=p_version
   and (sync_state->>'refresh_until' is null or (sync_state->>'refresh_until')::timestamptz<=now());
 get diagnostics affected=row_count;
 return affected=1;
end; $$;

create function nobnob_tiktok.finish_refresh(
 p_user_id uuid,p_version text,p_lease_id uuid,p_expires_at timestamptz,p_envelope jsonb,p_scopes text[])
returns void language plpgsql security definer set search_path='' as $$
declare a public.accounts%rowtype;
begin
 perform nobnob_tiktok.validate_envelope(p_envelope);
 if p_expires_at is null or p_expires_at<=now()
   or not coalesce(p_scopes @> array['user.info.basic','video.list'],false) then
   raise sqlstate 'PT422' using message='Data pembaruan koneksi tidak valid.';
 end if;
 select * into a from public.accounts where user_id=p_user_id and status='connected'
   and sync_state->>'version'=p_version and sync_state->>'refresh_lease'=p_lease_id::text
   and (sync_state->>'refresh_until')::timestamptz>now() for update;
 if not found then raise sqlstate 'PT409' using message='Koneksi telah berubah.'; end if;
 perform 1 from vault.secrets where id=a.token_secret_id;
 if not found then raise sqlstate 'PT503' using message='Penyimpanan koneksi belum tersedia.'; end if;
 perform vault.update_secret(a.token_secret_id,p_envelope::text);
 update public.accounts set expires_at=p_expires_at,
   sync_state=(sync_state-'refresh_lease'-'refresh_until')||jsonb_build_object(
   'version',gen_random_uuid(),'scopes',p_scopes)
 where id=a.id;
end; $$;

create function nobnob_tiktok.fail_refresh(p_user_id uuid,p_lease_id uuid,p_permanent boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 update public.accounts set status=case when p_permanent then 'reconnect_required' else status end,
   sync_state=(sync_state-'refresh_lease'-'refresh_until')||
     case when p_permanent then jsonb_build_object('epoch',gen_random_uuid()) else '{}'::jsonb end
 where user_id=p_user_id and sync_state->>'refresh_lease'=p_lease_id::text;
end; $$;

create function nobnob_tiktok.disconnect_encrypted(p_user_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.config where user_id=p_user_id for update;
 if not found then raise sqlstate 'PT409' using message='Profil usaha belum tersedia.'; end if;
 delete from nobnob_tiktok.oauth_requests where user_id=p_user_id;
 perform nobnob_tiktok.disconnect(p_user_id);
 update public.accounts set sync_state=jsonb_build_object('epoch',gen_random_uuid()) where user_id=p_user_id;
end; $$;

revoke execute on function nobnob_tiktok.save_tokens(uuid,text,text,text,timestamptz,timestamptz,text,text,text),
 nobnob_tiktok.read_tokens(uuid), nobnob_tiktok.disconnect(uuid) from nobnob_tiktok_backend;
revoke all on all functions in schema nobnob_tiktok from public,anon,authenticated;
-- Hanya operasi spesifik, bukan validate_envelope atau akses tabel langsung.
grant execute on function
 nobnob_tiktok.begin_oauth(uuid,uuid,text,text),nobnob_tiktok.consume_oauth(uuid,text,text),
 nobnob_tiktok.read_connection(uuid),nobnob_tiktok.save_connection(uuid,uuid,text,text,text,timestamptz,jsonb,text[]),
 nobnob_tiktok.claim_refresh(uuid,text,uuid),nobnob_tiktok.finish_refresh(uuid,text,uuid,timestamptz,jsonb,text[]),
 nobnob_tiktok.fail_refresh(uuid,uuid,boolean),nobnob_tiktok.disconnect_encrypted(uuid)
 to nobnob_tiktok_backend;
commit;
