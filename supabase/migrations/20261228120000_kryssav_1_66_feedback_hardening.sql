-- 1.65.0 → 1.66.0. Kjør som én transaksjon.
begin;
do $$
begin
  if (select version from public.schema_version where id) is distinct from '1.65.0' then
    raise exception 'Forventet databaseskjema 1.65.0';
  end if;
end $$;

create index if not exists feedback_pending_idx
  on kryssav_private.feedback (created_at, id)
  where notified_at is null;
create index if not exists feedback_created_idx
  on kryssav_private.feedback (created_at);

create or replace function public.submit_feedback(p_id uuid, p_family text, p_topic text, p_message text,
  p_reply boolean, p_version text, p_device text, p_browser text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  who text := public.family_role(p_family);
  address text;
  allowed int;
begin
  if auth.uid() is null or who is null then raise exception 'Mangler tilgang'; end if;
  if p_reply then
    if who <> 'parent' then raise exception 'Bare foreldre kan be om svar'; end if;
    select email into address from auth.users where id = auth.uid() and email_confirmed_at is not null;
    if nullif(address,'') is null then raise exception 'Mangler bekreftet adresse'; end if;
  end if;
  -- Gjensending av samme meldings-ID (f.eks. etter tidsavbrudd) skal ikke bruke av timens kvote.
  if p_id is not null and exists (select 1 from kryssav_private.feedback where id = p_id) then
    return 'ok';
  end if;
  if (select count(*) from kryssav_private.feedback where created_at > now() - interval '1 hour') >= 200 then
    return 'limit';
  end if;
  insert into kryssav_private.feedback_limits as l (uid,since,attempts) values (auth.uid(),now(),1)
    on conflict (uid) do update set
      attempts = case when l.since <= now() - interval '1 hour' then 1 else l.attempts + 1 end,
      since = case when l.since <= now() - interval '1 hour' then now() else l.since end
    where l.attempts < 5 or l.since <= now() - interval '1 hour'
    returning attempts into allowed;
  if allowed is null then return 'limit'; end if;
  insert into kryssav_private.feedback(id,sender_role,page,topic,message,reply_email,app_version,device,browser)
    values (p_id,who,case when who = 'child' then 'Meg' else 'Mer' end,
      p_topic,btrim(p_message),address,p_version,p_device,p_browser)
    on conflict (id) do nothing;
  return 'ok';
end $$;

revoke all on function public.submit_feedback(uuid,text,text,text,boolean,text,text,text) from public, anon;
grant execute on function public.submit_feedback(uuid,text,text,text,boolean,text,text,text) to authenticated;

update public.schema_version set version = '1.66.0', updated_at = now() where id;
commit;
