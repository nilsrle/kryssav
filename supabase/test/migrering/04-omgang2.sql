-- Bare i lokal testdatabase. Tester oppgradering 1.59.0 → 1.62.0 på en database med data.
begin;
drop index if exists public.allowed_emails_family_lower_email;
drop index if exists public.allowed_emails_child;
drop index if exists public.chores_child;
drop index if exists public.deleted_members_family;
drop index if exists public.duties_child;
drop index if exists public.families_created_by;
drop index if exists public.join_codes_child;
drop index if exists public.members_child;
drop index if exists public.pairings_child;
drop index if exists public.push_outbox_family;
drop index if exists public.push_outbox_user;
drop index if exists public.push_outbox_child;
drop function if exists public.push_ack(bigint[]);
alter table public.push_outbox drop column if exists locked_until;
alter table public.push_outbox drop column if exists attempts;
-- Simuler et eksisterende case-duplikat i allowed_emails før migreringen.
insert into public.allowed_emails (family_id, email, role, display_name)
  values ('f-1', 'NILS@TEST.NO', 'parent', 'Nils stor');
update public.schema_version set version = '1.59.0' where id;

\ir ../../migrations/20261216203000_kryssav_1_62_review_fixes.sql

select test.ok((select version from public.schema_version where id) = '1.62.0', 'Migreringen setter versjon 1.62.0');
select test.ok((select count(*) from public.allowed_emails where family_id = 'f-1' and lower(email) = 'nils@test.no') = 1,
  'Migreringen ryddet bort case-duplikat i allowed_emails');
select test.ok(exists (select 1 from public.allowed_emails where family_id = 'f-1' and email = 'nils@test.no'),
  'Migreringen beholdt den lille e-postadressen');
select test.ok(to_regclass('public.allowed_emails_family_lower_email') is not null, 'Unik e-postindeks finnes etter migrering');
select test.ok(has_function_privilege('service_role', 'public.push_ack(bigint[])', 'execute')
  and not has_function_privilege('authenticated', 'public.push_ack(bigint[])', 'execute'),
  'push_ack har riktig tilgang etter migrering');
rollback;
