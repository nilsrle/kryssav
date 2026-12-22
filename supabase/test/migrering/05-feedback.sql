-- Bare testdatabasen. Behold familiene og oppgrader fra forrige skjema.
drop schema kryssav_private cascade;
drop function public.submit_feedback(uuid,text,text,text,boolean,text,text,text);
drop function public.feedback_pending();
drop function public.feedback_ack(uuid[]);
update public.schema_version set version='1.62.0' where id;
\ir ../../migrations/20261222094451_kryssav_1_65_feedback.sql
select test.ok((select version from public.schema_version where id)='1.65.0','Oppgraderte fra 1.62');
select test.ok(exists(select 1 from public.families where id='f-1'),'Beholdt familien');
\ir ../27-feedback.sql
