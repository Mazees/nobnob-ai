begin;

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

commit;
