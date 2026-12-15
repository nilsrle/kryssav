-- Bruk familien Haug fra 14 med et barn som allerede har en godkjent utbetaling.
begin;
create temporary table historikk as select * from public.payouts where family_id = 'f-14';
insert into auth.users (id, email, email_confirmed_at) values
  ('eeeeeeee-0000-0000-0000-000000000022', 'kim@haug.test', null);
set role authenticated;
select test.login('eeeeeeee-0000-0000-0000-000000000001');
select test.throws($$select public.ensure_parent_profile('f-14','kim@haug.test','Kim')$$,
  'Profilhjelperen kan ikke kalles fra klienten');
insert into public.allowed_emails(family_id, email, role, display_name, create_parent)
  values ('f-14','kim@haug.test','parent','Kim',true);
select test.ok((select count(*) from public.adults) = 2, 'Ventende forelder er ikke betaler');
select test.login('eeeeeeee-0000-0000-0000-000000000022');
select test.throws_with($$select public.accept_invite('f-14')$$, 'bekreftet', 'Ingen konto uten bekreftet e-post');
reset role;
update auth.users set email_confirmed_at = now() where email = 'kim@haug.test';
set role authenticated;
select public.accept_invite('f-14');
select public.accept_invite('f-14');
select test.ok((select count(*) from public.adults where name = 'Kim' and account_ref = 'email:kim@haug.test') = 1,
  'Godtatt invitasjon oppretter én koblet forelder');
select test.ok((select payer_ids from public.children where id = 'nora') = array['kari','per'], 'En ny forelder endrer ikke gammel rotasjon');
select test.throws($$update public.children set payer_mode = 'fremmed' where id = 'nora'$$, 'Ukjent fast betaler');
select test.throws($$update public.children set payer_ids = array['per','per'] where id = 'nora'$$, 'Duplikat');
select test.throws($$update public.children set payer_ids = array['per','fremmed'] where id = 'nora'$$, 'Ukjent forelder');
select test.throws($$update public.children set payer_ids = array['kari'] where id = 'nora'$$, 'Start må være med');
update public.children set payer_ids = array['per',(select id from public.adults where name = 'Kim')] where id = 'nora';
reset role;
do $$
declare
  kid public.children;
  per public.periods;
  kim text;
begin
  select * into kid from public.children where id = 'nora';
  select id into kim from public.adults where family_id = 'f-14' and name = 'Kim';
  per.family_id := 'f-14';
  per.period_index := 1;
  perform test.ok(public.payer_for(per, kid) = kim, 'Bare de valgte deltar');
  per.period_index := 2;
  perform test.ok(public.payer_for(per, kid) = 'per', 'Per starter på nytt');
  per.payer_override := 'kari';
  perform test.ok(public.payer_for(per, kid) = 'kari', 'Overstyring utenfor utvalget gjelder én uke');
end $$;
set role authenticated;
select test.login('eeeeeeee-0000-0000-0000-000000000001');
delete from public.allowed_emails where email = 'kim@haug.test';
select test.ok(not exists(select 1 from public.members where email = 'kim@haug.test'), 'Fjerning trekker tilgangen');
delete from public.adults where name = 'Kim';
select test.ok(exists(select 1 from public.adults where name = 'Kim' and account_ref is null), 'Betalingsavtalen finnes fortsatt');
insert into public.allowed_emails(family_id, email, role, display_name, create_parent)
  values ('f-14','kim@haug.test','parent','Kim',true);
update public.adults set account_ref = 'email:kim@haug.test' where name = 'Kim';
select test.login('eeeeeeee-0000-0000-0000-000000000022');
select public.accept_invite('f-14');
select test.ok((select count(*) from public.adults) = 3, 'Ny invitasjon på eksisterende rad beholder id');
reset role;
select test.ok(exists(select 1 from historikk) and
  not exists((select * from historikk) except (select * from public.payouts where family_id = 'f-14')),
  'Godkjent utbetaling er identisk');
rollback;
