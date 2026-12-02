begin;
create role nobnob_ai_backend nologin noinherit;
grant usage on schema public to nobnob_ai_backend;

grant select (id, user_id), update (updated_at)
  on public.ai_conversations to nobnob_ai_backend;
grant select (id, user_id, conversation_id, role, content, request_key, response_state, post_proposal, created_at),
  insert (user_id, conversation_id, role, content, request_key, response_state),
  update (content, response_state, post_proposal)
  on public.ai_messages to nobnob_ai_backend;
grant select on public.posts to nobnob_ai_backend;
grant insert (user_id, title, content, duration_seconds, caption, hashtags, scheduled_at, status, video_url, prediction),
  update (title, content, duration_seconds, caption, hashtags, scheduled_at, status, video_url, prediction),
  delete on public.posts to nobnob_ai_backend;

create policy ai_backend_conversations on public.ai_conversations
  for all to nobnob_ai_backend
  using (user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid);
create policy ai_backend_messages_read on public.ai_messages
  for select to nobnob_ai_backend
  using (user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid);
create policy ai_backend_messages_insert on public.ai_messages
  for insert to nobnob_ai_backend
  with check (role = 'assistant' and user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid);
create policy ai_backend_messages_update on public.ai_messages
  for update to nobnob_ai_backend
  using (role = 'assistant' and user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid)
  with check (role = 'assistant' and user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid);
create policy ai_backend_posts on public.posts
  for all to nobnob_ai_backend
  using (user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('nobnob.ai_user_id', true), '')::uuid);
commit;
