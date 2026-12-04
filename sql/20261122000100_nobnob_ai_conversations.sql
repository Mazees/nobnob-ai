begin;

lock table public.ai_messages in share row exclusive mode;

-- Jangan menggabungkan percakapan lama dari dua pemilik secara diam-diam.
do $$
begin
    if exists (
        select conversation_id from public.ai_messages
        group by conversation_id having count(distinct user_id) > 1
    ) then
        raise exception 'Percakapan lama memiliki beberapa pemilik; perbaiki conversation_id sebelum migrasi.';
    end if;
end;
$$;

create table public.ai_conversations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.users(id) on delete restrict,
    title text not null check (title = btrim(title) and char_length(title) between 1 and 160),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (id, user_id)
);

-- Pertahankan ID, pemilik, urutan, dan seluruh isi pesan yang sudah tersimpan.
insert into public.ai_conversations (id, user_id, title, created_at, updated_at)
select history.conversation_id, history.user_id,
    coalesce(nullif(btrim(left(btrim(first_message.content), 160)), ''), 'Percakapan baru'),
    history.first_at, history.last_at
from (
    select conversation_id, user_id, min(created_at) as first_at, max(created_at) as last_at
    from public.ai_messages group by conversation_id, user_id
) as history
join lateral (
    select content from public.ai_messages
    where conversation_id = history.conversation_id and user_id = history.user_id
    order by (role = 'user') desc, created_at, id limit 1
) as first_message on true;

alter table public.ai_messages
    add constraint ai_messages_conversation_owner_fk
    foreign key (conversation_id, user_id)
    references public.ai_conversations (id, user_id) on delete restrict;

create index ai_conversations_owner_activity_idx
    on public.ai_conversations (user_id, updated_at desc, id desc);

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

-- Grant updated_at diperlukan trigger invoker; nilai dari client selalu ditimpa trigger.
-- Grant pesan assistant/state internal tetap dibatasi oleh migrasi sebelumnya.
commit;
