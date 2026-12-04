begin;

create schema if not exists nobnob_ai_settings;
revoke all on schema nobnob_ai_settings from public, anon, authenticated;
grant usage on schema nobnob_ai_settings to nobnob_ai_backend;

revoke insert (ai_base_url, ai_model), update (ai_base_url, ai_model)
  on public.config from public, anon, authenticated;

create function nobnob_ai_settings.read_provider(p_user_id uuid, p_include_key boolean)
returns table (endpoint text, model text, has_api_key boolean, envelope jsonb)
language sql stable security definer set search_path = '' as $$
  select c.ai_base_url, c.ai_model, c.ai_key_secret_id is not null,
    case when p_include_key and c.ai_key_secret_id is not null
      then (select v.decrypted_secret::jsonb from vault.decrypted_secrets v where v.id = c.ai_key_secret_id)
    end
  from public.config c where c.user_id = p_user_id;
$$;

create function nobnob_ai_settings.save_provider(
  p_user_id uuid, p_endpoint text, p_model text, p_action text, p_envelope jsonb
)
returns table (endpoint text, model text, has_api_key boolean)
language plpgsql security definer set search_path = '' as $$
declare
  existing public.config%rowtype;
  secret_id uuid;
begin
  if p_action is null or p_action not in ('keep', 'set', 'clear')
     or length(p_endpoint) > 500 or length(p_model) > 160 then
    raise sqlstate 'PT422' using message = 'Konfigurasi AI tidak valid.';
  end if;

  select * into existing from public.config where user_id = p_user_id for update;
  if not found then
    raise sqlstate 'PT409' using message = 'Profil usaha belum tersedia.';
  end if;
  secret_id := existing.ai_key_secret_id;

  if p_action = 'keep' and secret_id is not null
     and p_endpoint is distinct from existing.ai_base_url then
    raise sqlstate 'PT409' using message = 'Masukkan API key baru atau hapus key lama untuk mengganti endpoint.';
  end if;

  if p_action = 'set' then
    if p_endpoint is null or p_model is null
       or coalesce(jsonb_typeof(p_envelope), '') <> 'object'
       or not (p_envelope ?& array['v', 'iv', 'tag', 'ciphertext'])
       or p_envelope->>'v' is distinct from '1'
       or length(p_envelope::text) > 6000 then
      raise sqlstate 'PT422' using message = 'Konfigurasi AI tidak valid.';
    end if;
    if secret_id is null then
      secret_id := vault.create_secret(p_envelope::text, null, 'NobNob encrypted AI provider key');
    else
      perform 1 from vault.secrets where id = secret_id;
      if not found then
        raise sqlstate 'PT503' using message = 'Penyimpanan key belum tersedia.';
      end if;
      perform vault.update_secret(secret_id, p_envelope::text);
    end if;
  elsif p_action = 'clear' then
    delete from vault.secrets where id = secret_id;
    secret_id := null;
  end if;

  update public.config set ai_base_url = p_endpoint, ai_model = p_model, ai_key_secret_id = secret_id
    where user_id = p_user_id;
  return query select p_endpoint, p_model, secret_id is not null;
end;
$$;

revoke all on function nobnob_ai_settings.read_provider(uuid, boolean),
  nobnob_ai_settings.save_provider(uuid, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function nobnob_ai_settings.read_provider(uuid, boolean),
  nobnob_ai_settings.save_provider(uuid, text, text, text, jsonb)
  to nobnob_ai_backend;

commit;
