begin;

alter table public.ai_messages
  drop constraint ai_messages_conversation_owner_fk,
  add constraint ai_messages_conversation_owner_fk
    foreign key (conversation_id, user_id)
    references public.ai_conversations (id, user_id)
    on delete cascade;

grant delete on public.ai_conversations to authenticated;

create policy conversations_owner_delete on public.ai_conversations
  for delete to authenticated using (user_id = (select auth.uid()));

commit;
