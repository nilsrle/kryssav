-- 1.62.0 → 1.65.0. Kjør som én transaksjon.
begin;
do $$
begin
  if (select version from public.schema_version where id) is distinct from '1.62.0' then
    raise exception 'Forventet databaseskjema 1.62.0';
  end if;
end $$;

-- Tilbakemeldinger ligger utenfor familietabellene og sanntid.
create schema if not exists kryssav_private;
revoke all on schema kryssav_private from public, anon, authenticated;
create table if not exists kryssav_private.feedback (
  id uuid primary key,
  created_at timestamptz not null default now(),
  sender_role text not null check (sender_role in ('child','parent')),
  page text not null check (page in ('Meg','Mer')),
  topic text not null check (topic in ('bug','idea','like','other')),
  message text not null check (char_length(message) between 1 and 1500 and message ~ '[^[:space:]]'),
  reply_email text check (reply_email is null or sender_role = 'parent'),
  app_version text not null check (app_version ~ '^(local|[0-9]{1,16})$'),
  device text not null check (device in ('ios','android','desktop','mac')),
  browser text not null check (browser in ('Chrome','Edge','Firefox','Safari','Annen')),
  notified_at timestamptz
);
-- Kortvarig misbruksvern uten kobling til meldingene.
create table if not exists kryssav_private.feedback_limits (
  uid uuid primary key,
  since timestamptz not null,
  attempts int not null
);
alter table kryssav_private.feedback enable row level security;
alter table kryssav_private.feedback_limits enable row level security;
revoke all on kryssav_private.feedback, kryssav_private.feedback_limits from public, anon, authenticated;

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

-- Jobben får bare meldings-ID-er, aldri tekst eller e-postadresser.
create or replace function public.feedback_pending()
returns uuid[] language plpgsql security definer set search_path = '' as $$
begin
  delete from kryssav_private.feedback_limits where since <= now() - interval '1 hour';
  delete from kryssav_private.feedback where created_at <= now() - interval '90 days';
  return array(select id from kryssav_private.feedback where notified_at is null order by created_at,id limit 100);
end $$;

create or replace function public.feedback_ack(p_ids uuid[])
returns void language sql security definer set search_path = '' as $$
  update kryssav_private.feedback set notified_at = now() where id = any(p_ids) and notified_at is null
$$;

revoke all on function public.submit_feedback(uuid,text,text,text,boolean,text,text,text) from public, anon;
grant execute on function public.submit_feedback(uuid,text,text,text,boolean,text,text,text) to authenticated;
revoke all on function public.feedback_pending(), public.feedback_ack(uuid[]) from public, anon, authenticated;
grant execute on function public.feedback_pending(), public.feedback_ack(uuid[]) to service_role;

update public.schema_version set version = '1.65.0', updated_at = now() where id;
commit;
