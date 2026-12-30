-- KryssAv
-- Kjør hele filen i Supabase → SQL Editor.
-- Første gang: legg inn e-posten din i familielisten etterpå. Se «Første oppsett» i README.
-- Du kan kjøre filen på nytt. Det som allerede finnes, blir ikke overskrevet.
-- Fra 1.1.0 kan familien ha flere barn. Første gang filen kjøres etter det, blir alt som finnes
-- barnet «fugl» sitt, og ukene får nye id-er (2026-01-02 blir fugl_2026-01-02).

create table if not exists public.allowed_emails (
  email text primary key,
  role text not null check (role in ('parent', 'child')),
  display_name text not null default ''
);

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('parent', 'child')),
  display_name text not null default ''
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  anchor_date date not null default ((now() at time zone 'Europe/Oslo')::date),
  cycle_days int not null default 7,
  stay_days int not null default 6,
  bonus_amount int not null default 50,
  bonus_chores int not null default 3,
  payer_mode text not null default 'nils',
  reminder_weekday int not null default 2,
  reminder_hour int not null default 18,
  fugl_reminder_weekday int,
  fugl_reminder_hour int
);

create table if not exists public.chores (
  id text primary key,
  title text not null,
  amount_kr int not null check (amount_kr >= 0),
  position int not null default 0,
  active boolean not null default true,
  done_criteria jsonb not null default '[]'::jsonb,
  instructions text not null default '',
  instruction_image text,
  eget_omrade boolean not null default false,
  choice_group text,
  choice_pick int
);

create table if not exists public.duties (
  id text primary key,
  title text not null,
  position int not null default 0,
  active boolean not null default true
);

create table if not exists public.periods (
  id text primary key,
  start_date date not null,
  end_date date not null,
  period_index int not null,
  payer_override text,
  bonus_awarded boolean not null default false,
  feedback text,
  picks jsonb not null default '{}'::jsonb,
  requirements jsonb not null default '{"fixedIds":[],"groups":[]}'::jsonb,
  requirements_frozen boolean not null default false,
  menu_created boolean not null default false,
  closed boolean not null default false
);

create table if not exists public.chore_instances (
  id text primary key,
  period_id text not null references public.periods (id) on delete cascade,
  chore_id text,
  origin_period_id text not null,
  title text not null,
  amount_kr int not null check (amount_kr >= 0),
  done_criteria jsonb not null default '[]'::jsonb,
  criteria_done jsonb not null default '[]'::jsonb,
  instructions text not null default '',
  instruction_image text,
  eget_omrade boolean not null default false,
  choice_group text,
  sort_order int not null default 0,
  status text not null check (status in ('open', 'pending', 'approved', 'missed')),
  checked boolean not null default false,
  submitted_on date,
  review_note text
);

create unique index if not exists chore_instances_one_per_period
  on public.chore_instances (period_id, chore_id);

create table if not exists public.payouts (
  id text primary key,
  period_id text not null,
  amount_kr int not null,
  bonus_kr int not null default 0,
  chore_kr int not null default 0,
  payer text not null,
  detail jsonb not null default '[]'::jsonb,
  paid boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.duty_checks (
  id text primary key,
  duty_id text not null,
  day date not null,
  done boolean not null default true
);

create table if not exists public.reminder_log (
  day date primary key
);

-- Hvert barn har sin egen ukeplan, bonus, betaler og påminnelse.
create table if not exists public.children (
  id text primary key,
  name text not null,
  position int not null default 0,
  anchor_date date not null default ((now() at time zone 'Europe/Oslo')::date),
  cycle_days int not null default 7 check (cycle_days between 2 and 60),
  stay_days int not null default 6 check (stay_days >= 0),
  bonus_amount int not null default 0 check (bonus_amount >= 0),
  bonus_chores int not null default 0 check (bonus_chores >= 0),
  payer_mode text not null default 'nils' check (payer_mode in ('nils', 'mor', 'alternate_nils', 'alternate_mor')),
  reminder_weekday int check (reminder_weekday between 0 and 6),
  reminder_hour int check (reminder_hour between 0 and 23)
);

-- Fra 1.19.0 starter et nytt barn i dag med én uke om gangen, som i create_family. Før var standarden
-- en fast dato og annenhver uke (DEMO-01).
alter table public.children alter column anchor_date set default ((now() at time zone 'Europe/Oslo')::date);
alter table public.children alter column cycle_days set default 7;
alter table public.children alter column stay_days set default 6;

-- Bonus er et aktivt valg for nye barn, også barnet create_family oppretter.
alter table public.children alter column bonus_amount set default 0;
alter table public.children alter column bonus_chores set default 0;

-- Barnekontoen i familielisten peker på barnet. For en forelder er den tom.
alter table public.allowed_emails add column if not exists child_id text references public.children (id) on delete set null;
-- Tom child_id på en oppgave eller plikt betyr felles.
alter table public.chores add column if not exists child_id text references public.children (id);
-- Ikonet foreldrene har valgt. Tom betyr at appen gjetter fra navnet.
alter table public.chores add column if not exists icon text check (icon is null or char_length(icon) <= 16);
alter table public.duties add column if not exists child_id text references public.children (id);
alter table public.periods add column if not exists child_id text references public.children (id);
alter table public.chore_instances add column if not exists child_id text references public.children (id);
-- Felles oppgave: den som huker av først, tar den. Søsken med uke samtidig får status taken.
alter table public.chore_instances add column if not exists shared boolean not null default false;
alter table public.chore_instances add column if not exists taken_by text;
alter table public.payouts add column if not exists child_id text references public.children (id);
-- En kort takk fra forelderen ved godkjenning. Barnet ser den i feiringen. Den sendes ikke i varsler.
alter table public.payouts add column if not exists thanks text check (thanks is null or char_length(thanks) <= 200);
alter table public.duty_checks add column if not exists child_id text references public.children (id);
alter table public.reminder_log add column if not exists child_id text references public.children (id);

alter table public.chore_instances drop constraint if exists chore_instances_status_check;
alter table public.chore_instances add constraint chore_instances_status_check
  check (status in ('open', 'pending', 'approved', 'missed', 'taken'));

-- Barnas egne oppdrag. Barnet ser et problem, foreslår en løsning og en pris (et anbud).
-- En forelder godkjenner, gir motbud eller avslår. Et motbud må barnet si ja til.
-- Et godkjent oppdrag blir en ekstra oppgave i barnets åpne uke, eller i neste uke.
create table if not exists public.missions (
  id text primary key,
  child_id text not null references public.children (id),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  problem text not null default '' check (char_length(btrim(problem)) <= 500),
  solution text not null check (char_length(btrim(solution)) between 1 and 500),
  price_kr int not null check (price_kr between 1 and 10000),
  offer_kr int check (offer_kr between 1 and 10000),
  amount_kr int check (amount_kr between 1 and 10000),
  status text not null default 'proposed'
    check (status in ('proposed', 'countered', 'accepted', 'rejected', 'withdrawn')),
  parent_note text check (char_length(parent_note) <= 500),
  instance_id text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists missions_child on public.missions (child_id, status);
-- Fra 1.25.0 spør ikke appen «Hva er galt?». Tittelen sier det samme. Eldre anbud beholder teksten.
alter table public.missions alter column problem set default '';
alter table public.missions drop constraint if exists missions_problem_check;
alter table public.missions add constraint missions_problem_check check (char_length(btrim(problem)) <= 500);

-- Oppgaven et godkjent oppdrag ble til. Et oppdrag kommer i én uke, aldri to.
alter table public.chore_instances add column if not exists mission_id text references public.missions (id);
create unique index if not exists chore_instances_one_per_mission
  on public.chore_instances (mission_id) where mission_id is not null;
-- Engangsoppgave fra forelder for denne uken (1.70.0): gjentar seg ikke i neste uke.
alter table public.chore_instances add column if not exists one_off boolean not null default false;

-- Flere familier (fra 1.4.0). Alt hører til én familie. En konto kan være med i flere familier,
-- med én rad i members per familie. Familiens innstillinger ligger i families. settings brukes ikke lenger.
create table if not exists public.families (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null default '' check (char_length(name) <= 60),
  reminder_weekday int not null default 2 check (reminder_weekday between 0 and 6),
  reminder_hour int not null default 18 check (reminder_hour between 0 and 23),
  created_at timestamptz not null default now()
);
-- Fra 1.6.0: auto_submit betyr at det som er huket av, sendes inn av seg selv ved ukeslutt. Av som standard.
alter table public.families add column if not exists auto_submit boolean not null default false;

-- De voksne i familien: de som betaler ukeslønnen. Id-en gjelder i familien og står
-- i children.payer_mode («nils» eller «alternate_nils»), periods.payer_override og payouts.payer.
create table if not exists public.adults (
  family_id text not null references public.families (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  position int not null default 0,
  primary key (family_id, id)
);

-- Versjonen av denne filen, én rad. Den settes nederst i filen. Appen sammenligner den med DB_VERSION
-- i js/storage.js og sier fra til foreldrene når filen ikke er kjørt etter en oppdatering.
-- Alle innloggede kan lese den. Bare SQL Editor kan endre versjonen.
create table if not exists public.schema_version (
  id boolean primary key default true check (id),
  version text not null,
  updated_at timestamptz not null default now()
);
-- Fra 1.29.0 er ntfy fjernet. Databasen sender ingen varsler, og emnene er borte fra tabellene.
-- notify sa om databasen kunne sende varsler med pg_net (fra 1.9.0). Familiens size-check var bare for
-- de gamle emnene. Når en kolonne fjernes, fjernes også grensene som bruker den. Triggeren som varslet
-- når en forelder ble fjernet, leste emnene, så den fjernes før kolonnene.
alter table public.schema_version drop column if exists notify;
drop trigger if exists notify_parent_removed on public.allowed_emails;
alter table public.families drop constraint if exists families_size_check;
alter table public.settings drop column if exists ntfy_nils, drop column if exists ntfy_mor, drop column if exists ntfy_fugl;
alter table public.families drop column if exists ntfy_nils, drop column if exists ntfy_mor;
alter table public.children drop column if exists ntfy_topic;
alter table public.adults drop column if exists ntfy_topic;
-- Fra 1.14.0 (OPS-03): når påminnelsen sist kjørte. Bare reminder_ran() setter den, og bare påminnelsen
-- (service_role) kan kalle den. Foreldrene får en gul stripe når den er mer enn tre timer gammel.
alter table public.schema_version add column if not exists reminder_ran_at timestamptz;
alter table public.schema_version enable row level security;
drop policy if exists schema_version_read on public.schema_version;
create policy schema_version_read on public.schema_version
  for select to authenticated using (true);

-- Påminnelsene til den som betaler (fra 1.8.0). Én rad per utbetaling som har fått påminnelse, så den
-- bare kommer én gang. Bare påminnelsen i GitHub Actions (service_role) bruker tabellen. RLS er på
-- uten regler, så ingen innlogget kan lese eller endre den. Raden forsvinner med utbetalingen.
create table if not exists public.pay_reminders (
  payout_id text primary key references public.payouts (id) on delete cascade,
  family_id text not null references public.families (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index if not exists pay_reminders_family on public.pay_reminders (family_id);
alter table public.pay_reminders enable row level security;

-- Sparemål (fra 1.8.0, med valgfritt startbeløp start_kr fra 1.72.0). Barnet har ett mål om gangen,
-- og lager og endrer det med child_action. Fremdriften regnes ut i appen: start_kr pluss det barnet
-- har tjent fra started_at. ended_at settes når målet er avsluttet. Barnet ser bare sine egne mål,
-- foreldrene alle i familien. Ingen skriver direkte i tabellen.
create table if not exists public.goals (
  id text primary key,
  family_id text not null references public.families (id) on delete cascade,
  child_id text not null references public.children (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 40),
  target_kr int not null check (target_kr between 1 and 50000),
  start_kr int not null default 0 check (start_kr between 0 and 50000),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
alter table public.goals add column if not exists start_kr int not null default 0
  check (start_kr between 0 and 50000);
create unique index if not exists goals_one_active on public.goals (child_id) where ended_at is null;
create index if not exists goals_family on public.goals (family_id);
alter table public.goals enable row level security;

-- Innstillinger for hele appen (fra 1.10.0), én rad. open_families sier om alle som logger inn med en
-- bekreftet e-post, kan opprette en ny familie (create_family). Av som standard. Slå på i SQL Editor:
--   update public.app_settings set open_families = true;
-- Alle innloggede kan lese raden. Ingen kan endre den fra appen.
create table if not exists public.app_settings (
  id boolean primary key default true check (id),
  open_families boolean not null default false
);
insert into public.app_settings (id) values (true) on conflict (id) do nothing;
alter table public.app_settings enable row level security;
drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read on public.app_settings
  for select to authenticated using (true);

-- Koder for å bli med i en familie (fra 1.10.0). En forelder lager en kode med create_join_code, og den
-- som får koden, bruker den med redeem_code. Bare en hash av koden lagres. Koden gjelder i 15 minutter
-- og kan brukes én gang. RLS er på uten regler: bare funksjonene leser og skriver tabellen.
create table if not exists public.join_codes (
  code_hash text primary key,
  family_id text not null references public.families (id) on delete cascade,
  role text not null check (role in ('parent', 'child')),
  child_id text references public.children (id) on delete cascade,
  created_by uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid,
  check ((role = 'child') = (child_id is not null))
);
create index if not exists join_codes_family on public.join_codes (family_id, created_at);
alter table public.join_codes enable row level security;

-- Feil forsøk på en kode, så ingen kan prøve seg frem. Ryddes etter et døgn.
create table if not exists public.code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists code_attempts_user on public.code_attempts (user_id, at);
create index if not exists code_attempts_at on public.code_attempts (at);
alter table public.code_attempts enable row level security;

-- Paringstall (fra 1.22.0). Barnets telefon logger inn uten e-post og får et tall med seks sifre
-- (start_pairing). En forelder skriver tallet under Mer og velger barnet (offer_pairing). Telefonen viser
-- familien og barnet, og blir med først når noen trykker «Ja» på den (confirm_pairing). Da kan ikke en
-- fremmed som gjetter et tall, koble telefonen til sin familie uten at det synes. Bare en hash av tallet
-- lagres, og én rad per telefon. Tallet gjelder i 10 minutter. RLS er på uten regler: bare funksjonene
-- leser og skriver tabellen.
create table if not exists public.pairings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  number_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  family_id text references public.families (id) on delete cascade,
  child_id text references public.children (id) on delete cascade,
  offered_by uuid,
  offered_at timestamptz,
  check ((family_id is null) = (child_id is null))
);
create index if not exists pairings_expires on public.pairings (expires_at);
create index if not exists pairings_family on public.pairings (family_id) where family_id is not null;
alter table public.pairings enable row level security;

-- Varsler på telefonen (Web Push, fra 1.30.0). Én rad per telefon som har trykket «Slå på varsler».
-- endpoint er adressen hos Apple, Google, Mozilla eller Microsoft som varselet sendes til, og p256dh og auth
-- er nøklene telefonen krypterer med. Bare kjente push-tjenester over https godtas, som pushHostAllowed i
-- supabase/functions/send-push/webpush.js. En konto ser bare sine egne rader. Bare funksjonene skriver.
create table if not exists public.push_subscriptions (
  endpoint text primary key check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'
  ),
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,44}$'),
  created_at timestamptz not null default now(),
  tested_at timestamptz
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

-- Køen for varsler (fra 1.30.0). Funksjonene i databasen legger et varsel her, og sendefunksjonen
-- send-push henter det med push_take. family_id betyr de voksne i familien, user_id bare den kontoen
-- (testvarselet), og child_id kontoene til det barnet (fra 1.31.0). Nøyaktig én av dem er satt.
-- RLS er på uten regler, så ingen innlogget bruker kan lese eller skrive køen.
create table if not exists public.push_outbox (
  id bigint generated always as identity primary key,
  family_id text references public.families (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 400),
  tab text not null default '' check (char_length(tab) <= 40),
  created_at timestamptz not null default now()
);
alter table public.push_outbox add column if not exists child_id text references public.children (id) on delete cascade;
alter table public.push_outbox add column if not exists locked_until timestamptz;
alter table public.push_outbox add column if not exists attempts int not null default 0;
-- 1.30.0 hadde kravet uten navn (push_outbox_check), for bare family_id og user_id.
alter table public.push_outbox drop constraint if exists push_outbox_check;
alter table public.push_outbox drop constraint if exists push_outbox_target;
alter table public.push_outbox add constraint push_outbox_target check (num_nonnulls(family_id, user_id, child_id) = 1);
alter table public.push_outbox enable row level security;

-- Betaleren er en voksen i familien, fast eller etter tur. Før 1.5.0 var det bare Nils og Mamma.
alter table public.children add column if not exists payer_ids text[];
alter table public.allowed_emails add column if not exists create_parent boolean not null default false;
alter table public.children drop constraint if exists children_payer_mode_check;
alter table public.children add constraint children_payer_mode_check
  check (payer_mode ~ '^(alternate_)?[a-z0-9][a-z0-9-]{0,39}$');

-- Pause eller ferieuke for et barn (F-01, fra 1.33.0). pause_from er første dag i den første uken på pause,
-- og pause_until er siste dag i den siste. En uke er på pause når den begynner innenfor. Begge eller ingen,
-- og høyst et år, som i normalizeChild i js/logic.js. Bare foreldrene kan endre barnet.
alter table public.children add column if not exists pause_from date;
alter table public.children add column if not exists pause_until date;
alter table public.children drop constraint if exists children_pause_check;
alter table public.children add constraint children_pause_check check (
  (pause_from is null and pause_until is null)
  or (pause_from is not null and pause_until is not null
    and pause_until >= pause_from and pause_until - pause_from <= 366)
);
-- Om uken er på pause. maintain_periods setter det mens uken pågår. Når uken er over, står det fast, så
-- historikken ikke endrer seg om pausen endres senere. En uke på pause verken teller eller bryter rekken.
-- Barnet kan ikke endre det (guard_period).
alter table public.periods add column if not exists paused boolean not null default false;

alter table public.children add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.chores add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.duties add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.periods add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.chore_instances add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.payouts add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.duty_checks add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.reminder_log add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.missions add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.allowed_emails add column if not exists family_id text references public.families (id) on delete cascade;
alter table public.members add column if not exists family_id text references public.families (id) on delete cascade;
-- Barnet en barnekonto er i familien, og hvordan kontoen kom inn. email: e-posten står i familielisten.
alter table public.members add column if not exists child_id text references public.children (id) on delete set null;
alter table public.members add column if not exists via text not null default 'email';
alter table public.members drop constraint if exists members_via_check;
alter table public.members add constraint members_via_check check (via in ('email', 'code', 'creator'));
-- Fra 1.10.0: når kontoen kom inn i familien. Foreldrene ser det for telefoner som logget inn med kode.
alter table public.members add column if not exists created_at timestamptz not null default now();
-- Fra 1.10.0: kontoen som opprettet familien i appen (create_family). Tom for familier fra SQL Editor.
alter table public.families add column if not exists created_by uuid references auth.users (id) on delete set null;
-- Fra 1.12.0 (DATA-03): en slettet familie står i sju dager før den slettes for godt, så en forelder kan
-- angre (restore_family). Imens ligger medlemskapene i deleted_members, så ingen har tilgang til familien.
-- deleted_by er navnet på den som slettet, slik familien kjente det. purge_deleted_families sletter for godt.
alter table public.families add column if not exists deleted_at timestamptz;
alter table public.families add column if not exists deleted_by text;
create index if not exists families_deleted on public.families (deleted_at) where deleted_at is not null;
create table if not exists public.deleted_members (
  user_id uuid not null references auth.users (id) on delete cascade,
  family_id text not null references public.families (id) on delete cascade,
  email text not null default '',
  role text not null check (role in ('parent', 'child')),
  display_name text not null default '',
  child_id text,
  via text not null default 'email',
  created_at timestamptz not null default now(),
  primary key (user_id, family_id)
);

alter table public.families enable row level security;
alter table public.deleted_members enable row level security;
-- Kontoen kobles eksplisitt til en forelder. Bare foreldre kan lese adults. Koblingen gir ingen tilgang.
alter table public.adults add column if not exists account_ref text;
alter table public.adults drop constraint if exists adults_account_ref_check;
alter table public.adults add constraint adults_account_ref_check check (account_ref is null or
  (length(account_ref) <= 260 and (account_ref like 'email:%@%' or account_ref ~ '^code:[0-9a-f-]{36}$')));
create unique index if not exists adults_family_account_ref on public.adults (family_id, account_ref) where account_ref is not null;
alter table public.adults enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.members enable row level security;
alter table public.settings enable row level security;
alter table public.chores enable row level security;
alter table public.duties enable row level security;
alter table public.periods enable row level security;
alter table public.chore_instances enable row level security;
alter table public.payouts enable row level security;
alter table public.duty_checks enable row level security;
alter table public.reminder_log enable row level security;
alter table public.children enable row level security;
alter table public.missions enable row level security;

-- Familien et barn hører til.
create or replace function public.child_family(target text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.children where id = target
$$;

-- Om den innloggede kontoen er med i familien, og om den er forelder der.
create or replace function public.is_member(f text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and family_id = f)
$$;

create or replace function public.is_parent(f text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and family_id = f and role = 'parent')
$$;

-- Rollen i én familie: parent, child eller tom.
create or replace function public.family_role(f text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.members where user_id = auth.uid() and family_id = f
$$;

-- Rollen når kontoen har samme rolle i alle familiene sine. For eldre versjoner av appen og docs/diagnose.sql.
create or replace function public.member_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case when count(distinct role) = 1 then min(role) end
  from public.members
  where user_id = auth.uid()
$$;

-- Barnet en barnekonto hører til, når kontoen er barn i én familie. Tom for foreldre.
create or replace function public.my_child_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case when count(*) = 1 then min(child_id) end
  from public.members
  where user_id = auth.uid() and role = 'child'
$$;

-- Barnet kontoen handler som. Med p_child: bare hvis kontoen er det barnet.
-- Uten: barnet, hvis kontoen er barn i én familie.
create or replace function public.my_child(p_child text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when nullif(p_child, '') is not null then (
      select child_id from public.members
      where user_id = auth.uid() and role = 'child' and child_id = p_child
      limit 1
    )
    else (
      select case when count(*) = 1 then min(child_id) end
      from public.members
      where user_id = auth.uid() and role = 'child'
    )
  end
$$;

-- En forelder ser alle barna i sin familie. Et barn ser bare seg selv.
create or replace function public.sees_child(target text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target is not null and exists (
    select 1
    from public.members m
    join public.children c on c.family_id = m.family_id
    where m.user_id = auth.uid() and c.id = target and (m.role = 'parent' or m.child_id = target)
  )
$$;

-- Fra 1.20.0 (DB-01): listene tilgangsreglene bruker. En regel som kaller is_parent(family_id) eller
-- sees_child(child_id), kjøres for hver rad, med et oppslag i members hver gang. Reglene skriver nå
-- family_id in (select public.parent_families()). Listen avhenger ikke av raden, så Postgres regner den
-- ut én gang per spørring og slår opp i den (hashed SubPlan). Listene gir de samme radene som funksjonene over.
create or replace function public.member_families()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.members where user_id = auth.uid()
$$;

create or replace function public.parent_families()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select family_id from public.members where user_id = auth.uid() and role = 'parent'
$$;

-- Barna kontoen ser: alle barna i familiene der den er forelder, og seg selv der den er barn.
create or replace function public.visible_children()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select c.id
  from public.members m
  join public.children c on c.family_id = m.family_id
  where m.user_id = auth.uid() and (m.role = 'parent' or m.child_id = c.id)
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Fra 1.11.0 blir ingen med i en familie av seg selv (SEC-06). En e-post i familielisten er en
  -- invitasjon som må godtas i appen (accept_invite). Triggeren står igjen så den kan kjøres på nytt.
  return new;
end;
$$;

do $$
begin
  drop trigger if exists on_auth_user_created on auth.users;
  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();
exception
  when insufficient_privilege then
    raise notice 'Hoppet over trigger på auth.users. Appen kaller claim_membership ved innlogging.';
end $$;

-- p_child er barnet kontoen er i den familien som er åpen. Uten p_child gjelder barnet kontoen er i én familie.
drop function if exists public.set_my_reminder(int, int);
create or replace function public.set_my_reminder(weekday int, hour int, p_child text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me text := public.my_child(p_child);
begin
  if me is null then
    raise exception 'bare et barn kan velge sin egen påminnelse';
  end if;
  if weekday is null or hour is null then
    update public.children set reminder_weekday = null, reminder_hour = null where id = me;
    return;
  end if;
  if weekday < 0 or weekday > 6 or hour < 0 or hour > 23 then
    raise exception 'ugyldig tid';
  end if;
  update public.children
    set reminder_weekday = weekday,
        reminder_hour = hour
    where id = me;
end;
$$;

create or replace function public.guard_instance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chore public.chores%rowtype;
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null then
    return new;
  end if;
  if public.is_parent(new.family_id) then
    -- FUGL-02: Bare approve_week godkjenner, og send_back sender tilbake. De setter fugl.review til uken.
    -- Den vanlige lagringen fra en gammel skjerm kan ikke endre en oppgave som er godkjent eller ikke
    -- gjort, og kan ikke godkjenne selv. Da ville oppgaven og utbetalingen sagt hver sin ting.
    if coalesce(current_setting('fugl.review', true), '') = new.period_id then
      return new;
    end if;
    if tg_op = 'INSERT' then
      if new.status = 'approved' then
        raise exception 'bare «Godkjenn» i appen kan godkjenne en oppgave';
      end if;
      return new;
    end if;
    if old.status = 'approved' and (new.status is distinct from old.status
        or new.amount_kr is distinct from old.amount_kr or new.period_id is distinct from old.period_id) then
      raise exception 'oppgaven er allerede godkjent. Last inn siden på nytt';
    end if;
    if new.status = 'approved' and old.status is distinct from 'approved' then
      raise exception 'bare «Godkjenn» i appen kan godkjenne en oppgave. Last inn siden på nytt';
    end if;
    if old.status = 'missed' and new.status is distinct from old.status then
      raise exception 'oppgaven er avsluttet. Last inn siden på nytt';
    end if;
    return new;
  end if;
  if not public.sees_child(new.child_id) then
    raise exception 'ikke medlem';
  end if;
  if tg_op = 'INSERT' then
    raise exception 'bruk handlingene i appen';
  end if;
  if old.status = 'approved' or new.status = 'approved' or old.status = 'missed' then
    raise exception 'denne oppgaven kan ikke endres';
  end if;
  if old.status = 'pending' and new.status is distinct from 'pending' then
    raise exception 'bare en forelder kan sende tilbake';
  end if;
  new.amount_kr := old.amount_kr;
  new.title := old.title;
  new.origin_period_id := old.origin_period_id;
  new.chore_id := old.chore_id;
  new.mission_id := old.mission_id;
  new.period_id := old.period_id;
  new.done_criteria := old.done_criteria;
  new.instructions := old.instructions;
  new.instruction_image := old.instruction_image;
  new.eget_omrade := old.eget_omrade;
  new.choice_group := old.choice_group;
  new.one_off := old.one_off;
  if new.status = 'pending' and old.status is distinct from 'pending' then
    if exists (
      select 1 from jsonb_array_elements_text(new.done_criteria) needed
      where not (new.criteria_done ? needed)
    ) then
      raise exception 'sjekk alle punktene';
    end if;
    new.submitted_on := (now() at time zone 'Europe/Oslo')::date;
  else
    new.submitted_on := old.submitted_on;
  end if;
  return new;
end;
$$;

create or replace function public.guard_period()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null or public.is_parent(new.family_id) then
    return new;
  end if;
  if not public.sees_child(new.child_id) then
    raise exception 'ikke medlem';
  end if;
  if tg_op = 'INSERT' then
    raise exception 'bruk handlingene i appen';
  end if;
  new.start_date := old.start_date;
  new.end_date := old.end_date;
  new.period_index := old.period_index;
  new.bonus_awarded := old.bonus_awarded;
  new.payer_override := old.payer_override;
  new.feedback := old.feedback;
  new.requirements := old.requirements;
  if old.requirements_frozen then
    new.requirements_frozen := true;
  end if;
  new.paused := old.paused;
  if old.closed and new.closed = false then
    raise exception 'bare en forelder kan åpne uken igjen';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_instance on public.chore_instances;
create trigger guard_instance
  before insert or update on public.chore_instances
  for each row execute function public.guard_instance();

drop trigger if exists guard_period on public.periods;
create trigger guard_period
  before insert or update on public.periods
  for each row execute function public.guard_period();

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- Påminnelsen i GitHub Actions (scripts/remind.mjs) bruker service-nøkkelen. Nyere Supabase-prosjekter
-- gir ikke service_role tilgang til tabellene av seg selv, så den får her det skriptet trenger:
-- lese familiene, de voksne, barna, oppgavene, ukene og utbetalingene, og skrive i de to påminnelsesloggene.
-- Fra 1.18.0 kan den også slette i loggene (OPS-07). Fra 1.29.0 til 1.31.0 sendte påminnelsen ingen varsler
-- (ntfy var fjernet). Fra 1.32.0 leser den tabellene igjen og sender påminnelsene som varsler på telefonen
-- med queue_reminders, som merker loggene selv. Skrivetilgangen til loggene brukes da ikke av jobben.
-- service_role går forbi RLS og brukes aldri i nettleseren.
grant usage on schema public to service_role;
grant select on public.families, public.adults, public.children, public.chores, public.periods,
  public.chore_instances, public.reminder_log, public.payouts, public.pay_reminders to service_role;
grant insert, delete on public.reminder_log, public.pay_reminders to service_role;
-- Fra 1.19.0 lagret påminnelsen i retry hvem som ikke fikk dagens varsel (NOTIFY-01). Brukes ikke fra 1.29.0.
alter table public.reminder_log add column if not exists retry text[] not null default '{}';
grant update (retry) on public.reminder_log to service_role;
-- Loggen for betaling er bare for påminnelsen.
revoke all on public.pay_reminders from anon, authenticated;
-- Varsler på telefonen (fra 1.30.0). En konto ser adressen til sine egne telefoner, ikke nøklene, og bare
-- funksjonene skriver. Køen er bare for funksjonene. Sendefunksjonen bruker push_take og push_forget og
-- trenger ingen tabeller.
revoke all on public.push_subscriptions, public.push_outbox from anon, authenticated;
grant select (endpoint, created_at) on public.push_subscriptions to authenticated;
drop policy if exists push_subscriptions_read on public.push_subscriptions;
create policy push_subscriptions_read on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

-- Alt er per familie. parent_families() er familiene der kontoen er forelder, member_families() alle
-- familiene den er med i, og visible_children() barna den ser. Fra 1.20.0 (DB-01) regnes listene ut én
-- gang per spørring. «for all» er delt i insert, update og delete, så en lesing
-- bare sjekker regelen for lesing.
drop policy if exists members_read on public.members;
create policy members_read on public.members
  for select to authenticated
  using (user_id = (select auth.uid()) or family_id in (select public.parent_families()));

drop policy if exists families_read on public.families;
create policy families_read on public.families
  for select to authenticated using (id in (select public.member_families()));
drop policy if exists families_write on public.families;
create policy families_write on public.families
  for update to authenticated
  using (id in (select public.parent_families()))
  with check (id in (select public.parent_families()));

-- Bare foreldrene ser de voksne (fra 1.9.0). Barnets skjermer trenger ikke navnene til de voksne.
drop policy if exists adults_read on public.adults;
create policy adults_read on public.adults
  for select to authenticated using (family_id in (select public.parent_families()));
drop policy if exists adults_write on public.adults;
drop policy if exists adults_insert on public.adults;
-- Bare en allerede aktiv foreldrekonto kan få en ny rad fra klienten.
create policy adults_insert on public.adults for insert to authenticated with check (
  family_id in (select public.parent_families()) and exists (
    select 1 from public.members m where m.family_id = adults.family_id
    and m.role = 'parent' and m.email <> '' and adults.account_ref = 'email:' || lower(m.email)
  )
);
drop policy if exists adults_update on public.adults;
create policy adults_update on public.adults
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists adults_delete on public.adults;
create policy adults_delete on public.adults
  for delete to authenticated using (
    family_id in (select public.parent_families()) and account_ref is null
    and not exists (select 1 from public.children c where c.family_id = adults.family_id
      and (c.payer_mode in (adults.id, 'alternate_' || adults.id) or adults.id = any(c.payer_ids)))
    and not exists (select 1 from public.payouts p where p.family_id = adults.family_id and p.payer = adults.id)
    and not exists (select 1 from public.periods p where p.family_id = adults.family_id and p.payer_override = adults.id)
  );

-- Foreldre ser hele listen. Et barn ser bare kontoen som hører til seg selv, ikke søsknenes.
drop policy if exists emails_read on public.allowed_emails;
create policy emails_read on public.allowed_emails
  for select to authenticated
  using (family_id in (select public.parent_families()) or (child_id is not null and child_id in (select public.visible_children())));
drop policy if exists emails_write on public.allowed_emails;
drop policy if exists emails_insert on public.allowed_emails;
create policy emails_insert on public.allowed_emails
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists emails_update on public.allowed_emails;
create policy emails_update on public.allowed_emails
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists emails_delete on public.allowed_emails;
create policy emails_delete on public.allowed_emails
  for delete to authenticated using (family_id in (select public.parent_families()));

-- settings er erstattet av families. Uten policy kan ingen innlogget bruker lese eller endre den.
drop policy if exists settings_read on public.settings;
drop policy if exists settings_write on public.settings;

-- En forelder leser alle barna i sin familie, og et barn leser seg selv. Fra 1.33.1 slipper regelen en forelder
-- gjennom på family_id først. visible_children leser children, og ser ikke en rad som lages i samme setning.
-- Lagret appen et nytt barn med on_conflict og select=id, sjekket Postgres den nye raden mot denne regelen, og
-- lagringen ble avvist med «new row violates row-level security policy» (fra 1.20.0 til 1.33.0, RLS-01).
drop policy if exists children_read on public.children;
create policy children_read on public.children
  for select to authenticated
  using (family_id in (select public.parent_families()) or id in (select public.visible_children()));
drop policy if exists children_write on public.children;
drop policy if exists children_insert on public.children;
create policy children_insert on public.children
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists children_update on public.children;
create policy children_update on public.children
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists children_delete on public.children;
create policy children_delete on public.children
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists chores_read on public.chores;
create policy chores_read on public.chores
  for select to authenticated
  using (child_id in (select public.visible_children()) or (child_id is null and family_id in (select public.member_families())));
drop policy if exists chores_write on public.chores;
drop policy if exists chores_insert on public.chores;
create policy chores_insert on public.chores
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists chores_update on public.chores;
create policy chores_update on public.chores
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists chores_delete on public.chores;
create policy chores_delete on public.chores
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists duties_read on public.duties;
create policy duties_read on public.duties
  for select to authenticated
  using (child_id in (select public.visible_children()) or (child_id is null and family_id in (select public.member_families())));
drop policy if exists duties_write on public.duties;
drop policy if exists duties_insert on public.duties;
create policy duties_insert on public.duties
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists duties_update on public.duties;
create policy duties_update on public.duties
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists duties_delete on public.duties;
create policy duties_delete on public.duties
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists periods_read on public.periods;
create policy periods_read on public.periods
  for select to authenticated using (child_id in (select public.visible_children()));
drop policy if exists periods_delete on public.periods;
create policy periods_delete on public.periods
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists instances_read on public.chore_instances;
create policy instances_read on public.chore_instances
  for select to authenticated using (child_id in (select public.visible_children()));

drop policy if exists payouts_read on public.payouts;
create policy payouts_read on public.payouts
  for select to authenticated using (child_id in (select public.visible_children()));
drop policy if exists payouts_write on public.payouts;
drop policy if exists payouts_insert on public.payouts;
create policy payouts_insert on public.payouts
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists payouts_update on public.payouts;
create policy payouts_update on public.payouts
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists payouts_delete on public.payouts;
create policy payouts_delete on public.payouts
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists checks_read on public.duty_checks;
create policy checks_read on public.duty_checks
  for select to authenticated using (child_id in (select public.visible_children()));

drop policy if exists reminder_read on public.reminder_log;
create policy reminder_read on public.reminder_log
  for select to authenticated using (child_id in (select public.visible_children()));

-- Barnet leser sine egne anbud og lager dem med child_action. En forelder svarer.
drop policy if exists missions_read on public.missions;
create policy missions_read on public.missions
  for select to authenticated using (child_id in (select public.visible_children()));
drop policy if exists missions_write on public.missions;
drop policy if exists missions_insert on public.missions;
create policy missions_insert on public.missions
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists missions_update on public.missions;
create policy missions_update on public.missions
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists missions_delete on public.missions;
create policy missions_delete on public.missions
  for delete to authenticated using (family_id in (select public.parent_families()));

-- Barnet leser sine egne sparemål. Søsken ser ikke hverandres. Bare child_action skriver.
drop policy if exists goals_read on public.goals;
create policy goals_read on public.goals
  for select to authenticated using (child_id in (select public.visible_children()));

-- Standardoppgavene legges bare inn første gang, når innstillingene ikke finnes. Ellers ville en
-- oppgave familien har slettet, kommet tilbake ved hver ny kjøring. Fra 1.19.0 legges ingen
-- eksempeladresser inn. Den første e-posten legges inn for hånd (README, «Første oppsett»).
do $$
begin
  if exists (select 1 from public.settings where id = 1) then
    return;
  end if;
  insert into public.settings (id) values (1);

  insert into public.chores (id, title, amount_kr, position, done_criteria, instructions) values
    ('bad', 'Vask badet oppe', 80, 0, '["Speil klart","Håndkle på krok","Søppel tømt"]'::jsonb,
      'Spray speilet og vasken, tørk over, og heng håndkleet på kroken. Bytt pose hvis søppelet er fullt.'),
    ('gang', 'Vask og rydd skogangen', 70, 1, '["Sko på plass","Gulvet er ryddet"]'::jsonb,
      'Sett skoene på plass og kost eller tørk gulvet.'),
    ('oppvask-1', 'Ta ut av oppvaskmaskin', 50, 2, '["Alt er tatt ut","Bestikk i skuffen"]'::jsonb,
      'Tøm maskinen og sett ting der de pleier å stå.'),
    ('oppvask-2', 'Ta ut av oppvaskmaskin', 50, 3, '["Alt er tatt ut","Bestikk i skuffen"]'::jsonb,
      'Tøm maskinen og sett ting der de pleier å stå.'),
    ('klaer-1', 'Brett klær', 40, 4, '["Klærne er brettet","Lagt der de skal være"]'::jsonb,
      'Brett de rene klærne og legg dem i skapet eller skuffen.'),
    ('klaer-2', 'Brett klær', 40, 5, '["Klærne er brettet","Lagt der de skal være"]'::jsonb,
      'Brett de rene klærne og legg dem i skapet eller skuffen.'),
    ('middag', 'Hjelp til med middag', 40, 6, '["Du har hjulpet med det du ble bedt om","Ryddet etter deg"]'::jsonb,
      'Spør en voksen hva du kan hjelpe med. Gjør det, og rydd det du har brukt.')
  on conflict (id) do nothing;
end $$;

-- Innstillingene er fra før det fantes flere barn. I en ny database gir de det første barnet dagens
-- dato og én uke om gangen (fra 1.19.0, DEMO-01).
alter table public.settings alter column anchor_date set default ((now() at time zone 'Europe/Oslo')::date);
alter table public.settings alter column cycle_days set default 7;
alter table public.settings alter column stay_days set default 6;

-- Fra ett barn til flere. Kjøres bare når det ikke finnes noe barn eller noen familie ennå: ved første
-- kjøring etter oppdateringen, og i en helt ny database. Det første barnet får ukeplan, bonus, betaler,
-- og egen påminnelse fra innstillingene, og alle oppgaver og plikter blir hennes.
do $$
declare
  s public.settings%rowtype;
begin
  if exists (select 1 from public.children) or exists (select 1 from public.families) then
    return;
  end if;
  select * into s from public.settings where id = 1;
  insert into public.children (
    id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores,
    payer_mode, reminder_weekday, reminder_hour
  ) values (
    'fugl', 'Fugl', 0,
    coalesce(s.anchor_date, (now() at time zone 'Europe/Oslo')::date), coalesce(s.cycle_days, 7), coalesce(s.stay_days, 6),
    coalesce(s.bonus_amount, 50), coalesce(s.bonus_chores, 3), coalesce(s.payer_mode, 'nils'),
    s.fugl_reminder_weekday, s.fugl_reminder_hour
  );
  update public.chores set child_id = 'fugl' where child_id is null;
  update public.duties set child_id = 'fugl' where child_id is null;
end $$;

-- Rader fra før det fantes flere barn, hører til barnet uken tilhører, ellers det første barnet.
do $$
declare
  first_child text;
begin
  select id into first_child from public.children order by position, id limit 1;
  update public.periods set child_id = first_child where child_id is null;
  update public.chore_instances i set child_id = p.child_id
    from public.periods p
    where i.child_id is null and p.id = i.period_id;
  update public.chore_instances set child_id = first_child where child_id is null;
  update public.payouts x set child_id = p.child_id
    from public.periods p
    where x.child_id is null and p.id = x.period_id;
  update public.payouts set child_id = first_child where child_id is null;
  update public.duty_checks set child_id = first_child where child_id is null;
  update public.reminder_log set child_id = first_child where child_id is null;
  -- Har familien bare ett barn, hører en barnekonto uten barn til det.
  if (select count(*) from public.children) = 1 then
    update public.allowed_emails set child_id = first_child where role = 'child' and child_id is null;
  end if;
end $$;

-- Ukene får barnet i id-en, så to barn kan ha uke fra samme dag: 2026-01-02 blir fugl_2026-01-02.
-- Bare id-er som er en ren dato, er gamle. Oppgaver, utbetalinger og «startet i uke» følger med.
-- Id-ene til oppgavene og utbetalingene endres ikke.
do $$
begin
  if not exists (select 1 from public.periods where id ~ '^\d{4}-\d{2}-\d{2}$') then
    return;
  end if;
  alter table public.chore_instances drop constraint if exists chore_instances_period_id_fkey;
  update public.chore_instances i set period_id = p.child_id || '_' || p.id
    from public.periods p
    where i.period_id = p.id and p.id ~ '^\d{4}-\d{2}-\d{2}$';
  update public.chore_instances i set origin_period_id = p.child_id || '_' || p.id
    from public.periods p
    where i.origin_period_id = p.id and p.id ~ '^\d{4}-\d{2}-\d{2}$';
  update public.payouts x set period_id = p.child_id || '_' || p.id
    from public.periods p
    where x.period_id = p.id and p.id ~ '^\d{4}-\d{2}-\d{2}$';
  update public.periods set id = child_id || '_' || id where id ~ '^\d{4}-\d{2}-\d{2}$';
end $$;

-- Endres en ukes id senere, følger oppgavene med.
alter table public.chore_instances drop constraint if exists chore_instances_period_id_fkey;
alter table public.chore_instances add constraint chore_instances_period_id_fkey
  foreign key (period_id) references public.periods (id) on update cascade on delete cascade;

-- Avhukede plikter har barnet i id-en: plikt|barn|dag.
update public.duty_checks set id = duty_id || '|' || child_id || '|' || day::text
  where id = duty_id || '|' || day::text;

-- Alt som hører til et barn, må ha barnet. En gammel app som ikke vet om barna, blir avvist
-- i stedet for å lage uker uten barn.
alter table public.periods alter column child_id set not null;
alter table public.chore_instances alter column child_id set not null;
alter table public.payouts alter column child_id set not null;
alter table public.duty_checks alter column child_id set not null;
alter table public.reminder_log alter column child_id set not null;

-- En felles oppgave er én vanlig oppgave: ikke eget område og ikke i en valggruppe.
alter table public.chores drop constraint if exists chores_felles_check;
alter table public.chores add constraint chores_felles_check
  check (child_id is not null or (not eget_omrade and nullif(btrim(choice_group), '') is null));

-- Påminnelsen sendes én gang per barn per dag.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'reminder_log_pkey' and conrelid = 'public.reminder_log'::regclass and array_length(conkey, 1) = 1
  ) then
    alter table public.reminder_log drop constraint reminder_log_pkey;
    alter table public.reminder_log add constraint reminder_log_pkey primary key (child_id, day);
  end if;
end $$;

-- Flere familier: alt som fantes før 1.4.0, blir familien «Mamma og Nils» (f-1). Familiens
-- påminnelse flyttes fra settings. En konto som ikke lenger står i familielisten,
-- hadde ingen tilgang før heller, og blir ikke med.
do $$
begin
  if not exists (select 1 from public.families)
    and (exists (select 1 from public.settings) or exists (select 1 from public.children)) then
    insert into public.families (id, name, reminder_weekday, reminder_hour)
    select 'f-1', 'Mamma og Nils',
      coalesce(s.reminder_weekday, 2), coalesce(s.reminder_hour, 18)
    from (select 1) one
    left join public.settings s on s.id = 1;
  end if;
  if not exists (select 1 from public.families where id = 'f-1') then
    return;
  end if;
  update public.children set family_id = 'f-1' where family_id is null;
  update public.chores set family_id = 'f-1' where family_id is null;
  update public.duties set family_id = 'f-1' where family_id is null;
  update public.periods set family_id = 'f-1' where family_id is null;
  update public.chore_instances set family_id = 'f-1' where family_id is null;
  update public.payouts set family_id = 'f-1' where family_id is null;
  update public.duty_checks set family_id = 'f-1' where family_id is null;
  update public.reminder_log set family_id = 'f-1' where family_id is null;
  update public.missions set family_id = 'f-1' where family_id is null;
  update public.allowed_emails set family_id = 'f-1' where family_id is null;
  delete from public.members m
    where m.family_id is null
      and not exists (select 1 from public.allowed_emails a where lower(a.email) = lower(m.email));
  update public.members m
    set family_id = a.family_id, role = a.role, child_id = a.child_id, via = 'email'
    from public.allowed_emails a
    where m.family_id is null and lower(a.email) = lower(m.email);
end $$;

-- Fra 1.5.0: Nils og Mamma blir de voksne i familien f-1. Bare når familien ikke
-- har noen voksne ennå. Appen lar ikke familien fjerne den siste voksne.
do $$
begin
  if exists (select 1 from public.families where id = 'f-1')
    and not exists (select 1 from public.adults where family_id = 'f-1') then
    insert into public.adults (family_id, id, name, position)
    values ('f-1', 'nils', 'Nils', 0), ('f-1', 'mor', 'Mamma', 1);
  end if;
end $$;

alter table public.children alter column family_id set not null;
alter table public.chores alter column family_id set not null;
alter table public.duties alter column family_id set not null;
alter table public.periods alter column family_id set not null;
alter table public.chore_instances alter column family_id set not null;
alter table public.payouts alter column family_id set not null;
alter table public.duty_checks alter column family_id set not null;
alter table public.reminder_log alter column family_id set not null;
alter table public.missions alter column family_id set not null;
alter table public.allowed_emails alter column family_id set not null;
alter table public.members alter column family_id set not null;

-- Grenser mot misbruk (fra 1.9.0). Alle familiene deler databasen, så ingen skal kunne skrive
-- vilkårlig store rader. Grensene er romslige. Appen har lavere grenser i skjemaene (LIMITS i
-- js/logic.js). Regelen legges på uten å sjekke gamle rader (not valid), og sjekkes etterpå.
-- Er en gammel rad for stor, står det en advarsel i SQL Editor. Nye og endrede rader må holde seg
-- innenfor grensen.
do $$
declare
  rule record;
begin
  for rule in
    select * from (values
      ('chores', 'chores_size_check',
        'char_length(title) <= 200 and char_length(instructions) <= 10000'
        || ' and char_length(coalesce(instruction_image, '''')) <= 400000'
        || ' and char_length(done_criteria::text) <= 10000'
        || ' and (jsonb_typeof(done_criteria) <> ''array'' or jsonb_array_length(done_criteria) <= 30)'
        || ' and char_length(coalesce(choice_group, '''')) <= 80'),
      ('chore_instances', 'chore_instances_size_check',
        'char_length(title) <= 200 and char_length(instructions) <= 10000'
        || ' and char_length(coalesce(instruction_image, '''')) <= 400000'
        || ' and char_length(done_criteria::text) <= 10000 and char_length(criteria_done::text) <= 10000'
        || ' and char_length(coalesce(choice_group, '''')) <= 80'
        || ' and char_length(coalesce(review_note, '''')) <= 2000'),
      ('duties', 'duties_size_check', 'char_length(title) <= 200'),
      ('periods', 'periods_size_check',
        'char_length(coalesce(feedback, '''')) <= 2000 and char_length(picks::text) <= 20000'
        || ' and char_length(requirements::text) <= 20000'),
      ('payouts', 'payouts_size_check', 'char_length(detail::text) <= 20000 and char_length(payer) <= 80'),
      ('children', 'children_size_check', 'char_length(name) <= 60'),
      ('allowed_emails', 'allowed_emails_size_check', 'char_length(email) <= 254 and char_length(display_name) <= 80'),
      ('members', 'members_size_check', 'char_length(email) <= 254 and char_length(display_name) <= 80')
    ) as r (tab, name, expr)
  loop
    execute format('alter table public.%I drop constraint if exists %I', rule.tab, rule.name);
    execute format('alter table public.%I add constraint %I check (%s) not valid', rule.tab, rule.name, rule.expr);
    begin
      execute format('alter table public.%I validate constraint %I', rule.tab, rule.name);
    exception when check_violation then
      raise warning 'Noen rader i % er større enn grensen i %. De kan leses, men ikke endres før de er kortere.',
        rule.tab, rule.name;
    end;
  end loop;
end $$;

-- DATA-05 (fra 1.18.0): oppholdet er kortere enn syklusen, som i normalizeChild i js/logic.js. Ellers
-- overlapper to uker, og to uker kan være åpne samtidig. Regelen legges på uten å sjekke gamle rader
-- (not valid), og sjekkes etterpå. Er en gammel rad feil, står det en advarsel i SQL Editor. Appen retter
-- verdien neste gang barnet lagres.
do $$
begin
  alter table public.children drop constraint if exists children_stay_check;
  alter table public.children add constraint children_stay_check check (stay_days < cycle_days) not valid;
  begin
    alter table public.children validate constraint children_stay_check;
  exception when check_violation then
    raise warning 'Et barn er like mange dager hos dere som hele syklusen, eller flere. Lagre barnet under Mer → Barna, så rettes det.';
  end;
end $$;

-- Én rad per konto og familie. Samme e-post kan stå i familielisten til flere familier.
do $$
begin
  if (select array_length(conkey, 1) from pg_constraint
      where conname = 'members_pkey' and conrelid = 'public.members'::regclass) = 1 then
    alter table public.members drop constraint members_pkey;
    alter table public.members add constraint members_pkey primary key (user_id, family_id);
  end if;
  if (select array_length(conkey, 1) from pg_constraint
      where conname = 'allowed_emails_pkey' and conrelid = 'public.allowed_emails'::regclass) = 1 then
    alter table public.allowed_emails drop constraint allowed_emails_pkey;
    alter table public.allowed_emails add constraint allowed_emails_pkey primary key (family_id, email);
  end if;
end $$;
alter table public.members drop constraint if exists members_email_key;
-- Fra 1.10.0 har en telefon som logget inn med kode, ingen e-post (email er tom). Flere slike kan være
-- med i samme familie, så indeksen gjelder bare rader med e-post.
do $$
begin
  if exists (
    select 1 from pg_index
    where indexrelid = to_regclass('public.members_family_email') and indpred is null
  ) then
    drop index public.members_family_email;
  end if;
end $$;
create unique index if not exists members_family_email on public.members (family_id, lower(email)) where email <> '';

-- Primærnøkkelen (user_id, family_id) dekker oppslag på user_id, så en egen indeks trengs ikke.
drop index if exists public.members_user;
create index if not exists children_family on public.children (family_id);
create index if not exists chores_family on public.chores (family_id);
create index if not exists duties_family on public.duties (family_id);
create index if not exists periods_family on public.periods (family_id);
create index if not exists chore_instances_family on public.chore_instances (family_id);
create index if not exists payouts_family on public.payouts (family_id);
create index if not exists duty_checks_family on public.duty_checks (family_id);
create index if not exists missions_family on public.missions (family_id);
-- Fra 1.20.0 (DB-02 og DB-03). claim_membership og invitasjonene søker i familielisten med lower(email),
-- på tvers av familiene. Oppslag per barn (maintain_periods, child_action, påminnelsen og sletting av et
-- barn) bruker child_id. Uten indeks blir det et søk gjennom hele tabellen når det er mange familier.
delete from public.allowed_emails a
  using public.allowed_emails b
  where a.family_id = b.family_id
    and lower(a.email) = lower(b.email)
    and (
      (a.email <> lower(a.email) and b.email = lower(b.email))
      or ((a.email = lower(a.email)) = (b.email = lower(b.email)) and a.ctid > b.ctid)
    );
create unique index if not exists allowed_emails_family_lower_email on public.allowed_emails (family_id, lower(email));
create index if not exists allowed_emails_lower_email on public.allowed_emails (lower(email));
create index if not exists allowed_emails_child on public.allowed_emails (child_id);
create index if not exists chores_child on public.chores (child_id);
create index if not exists deleted_members_family on public.deleted_members (family_id);
create index if not exists duties_child on public.duties (child_id);
create index if not exists families_created_by on public.families (created_by);
create index if not exists join_codes_child on public.join_codes (child_id);
create index if not exists members_child on public.members (child_id);
create index if not exists pairings_child on public.pairings (child_id);
create index if not exists push_outbox_family on public.push_outbox (family_id);
create index if not exists push_outbox_user on public.push_outbox (user_id);
create index if not exists push_outbox_child on public.push_outbox (child_id);
create index if not exists chore_instances_child on public.chore_instances (child_id);
create index if not exists periods_child on public.periods (child_id, start_date);
create index if not exists payouts_child on public.payouts (child_id);
create index if not exists payouts_period_unpaid on public.payouts (period_id, payer) where not paid;
create index if not exists duty_checks_child on public.duty_checks (child_id);
create index if not exists reminder_log_family on public.reminder_log (family_id);

-- Hver rad hører til familien til barnet den gjelder, og alt den peker på, må være i samme familie.
-- En familie kan heller ikke ta en id den andre familien vil bruke senere: nye uker, oppgaver i uken,
-- utbetalinger og avhukede plikter må ha id-en appen og databasen lager selv, med barnet eller uken i.
-- Raden finnes fra før (upsert av en gammel rad): da sjekkes ikke id-en, bare familien.
create or replace function public.guard_family()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fam text;
  other text;
  other_child text;
  known boolean := false;
begin
  if tg_op = 'UPDATE' and old.family_id is not null and new.family_id is distinct from old.family_id then
    raise exception 'en rad kan ikke flyttes til en annen familie';
  end if;
  if tg_table_name not in ('children', 'adults') then
    if new.child_id is not null then
      fam := public.child_family(new.child_id);
      if fam is null then
        raise exception 'barnet finnes ikke';
      end if;
      if new.family_id is not null and new.family_id <> fam then
        raise exception 'barnet hører til en annen familie';
      end if;
      new.family_id := fam;
    end if;
  end if;
  -- En eldre versjon av appen sender ikke familien. Er kontoen med i én familie, gjelder den.
  if new.family_id is null and auth.uid() is not null then
    select min(family_id) into fam from public.members where user_id = auth.uid() having count(*) = 1;
    new.family_id := fam;
  end if;
  if new.family_id is null then
    raise exception 'raden mangler familie';
  end if;
  fam := new.family_id;

  if tg_table_name not in ('allowed_emails', 'reminder_log', 'adults') then
    execute format('select exists (select 1 from public.%I where id = $1)', tg_table_name) into known using new.id;
  end if;

  if tg_table_name in ('children', 'chores', 'duties') then
    if tg_op = 'INSERT' and not known and new.id !~ '^[a-z0-9][a-z0-9-]{0,63}$' then
      raise exception 'ugyldig id. Bruk små bokstaver, tall og bindestrek';
    end if;
  elsif tg_table_name = 'periods' then
    if tg_op = 'INSERT' and not known and new.id is distinct from new.child_id || '_' || new.start_date::text then
      raise exception 'uken må ha id-en barn_startdato';
    end if;
  elsif tg_table_name = 'chore_instances' then
    select family_id, child_id into other, other_child from public.periods where id = new.period_id;
    if other is distinct from fam or other_child is distinct from new.child_id then
      raise exception 'oppgaven og uken hører ikke sammen';
    end if;
    if new.chore_id is not null then
      select family_id into other from public.chores where id = new.chore_id;
      if found and other <> fam then
        raise exception 'oppgaven hører til en annen familie';
      end if;
    end if;
    if new.mission_id is not null then
      select family_id into other from public.missions where id = new.mission_id;
      if found and other <> fam then
        raise exception 'oppdraget hører til en annen familie';
      end if;
    end if;
    if new.taken_by is not null and public.child_family(new.taken_by) is distinct from fam then
      raise exception 'barnet som tok oppgaven, hører til en annen familie';
    end if;
    if new.origin_period_id is not null then
      select family_id into other from public.periods where id = new.origin_period_id;
      if found and other <> fam then
        raise exception 'uken oppgaven startet i, hører til en annen familie';
      end if;
    end if;
    if tg_op = 'INSERT' and not known
      and new.id is distinct from 'i-' || new.period_id || '-' || coalesce(new.chore_id, new.mission_id, '') then
      raise exception 'oppgaven i uken må ha id-en i-uke-oppgave';
    end if;
  elsif tg_table_name = 'payouts' then
    select family_id, child_id into other, other_child from public.periods where id = new.period_id;
    if found and (other <> fam or other_child is distinct from new.child_id) then
      raise exception 'utbetalingen og uken hører ikke sammen';
    end if;
    if tg_op = 'INSERT' and not known and left(new.id, char_length('pay-' || new.period_id || '-')) is distinct from 'pay-' || new.period_id || '-' then
      raise exception 'utbetalingen må ha id-en pay-uke-…';
    end if;
  elsif tg_table_name = 'duty_checks' then
    select family_id into other from public.duties where id = new.duty_id;
    if (found and other <> fam) or (not found and not known) then
      raise exception 'plikten hører til en annen familie';
    end if;
    if tg_op = 'INSERT' and not known
      and new.id is distinct from new.duty_id || '|' || new.child_id || '|' || new.day::text then
      raise exception 'avhukingen må ha id-en plikt|barn|dag';
    end if;
  elsif tg_table_name = 'missions' then
    if new.instance_id is not null then
      select family_id into other from public.chore_instances where id = new.instance_id;
      if found and other <> fam then
        raise exception 'oppgaven hører til en annen familie';
      end if;
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  tab text;
begin
  foreach tab in array array[
    'children', 'chores', 'duties', 'periods', 'chore_instances', 'payouts',
    'duty_checks', 'reminder_log', 'missions', 'allowed_emails', 'adults'
  ]
  loop
    execute format('drop trigger if exists guard_family on public.%I', tab);
    execute format(
      'create trigger guard_family before insert or update on public.%I for each row execute function public.guard_family()',
      tab
    );
  end loop;
end $$;

-- Hvor mange barn, oppgaver, plikter, kontoer og voksne en familie kan ha (fra 1.9.0). Det samme
-- står i LIMITS og MAX_ADULTS i js/logic.js. Gjelder bare nye rader: en upsert av en rad som finnes,
-- slipper gjennom. Kjøres etter guard_family (navnene sorteres), så family_id er satt.
create or replace function public.guard_family_size()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  most int;
  label text;
  have int;
  known boolean;
begin
  case tg_table_name
    when 'children' then most := 12; label := 'barn';
    when 'chores' then most := 200; label := 'oppgaver';
    when 'duties' then most := 50; label := 'hverdagsplikter';
    when 'allowed_emails' then most := 30; label := 'kontoer';
    when 'adults' then most := 6; label := 'voksne';
  end case;
  if tg_table_name = 'allowed_emails' then
    select exists (select 1 from public.allowed_emails where family_id = new.family_id and email = new.email) into known;
  elsif tg_table_name = 'adults' then
    select exists (select 1 from public.adults where family_id = new.family_id and id = new.id) into known;
  else
    execute format('select exists (select 1 from public.%I where id = $1)', tg_table_name) into known using new.id;
  end if;
  if known then
    return new;
  end if;
  -- To lagringer samtidig skal ikke gå forbi grensen.
  perform pg_advisory_xact_lock(hashtext('fugl-size|' || tg_table_name || '|' || new.family_id));
  execute format('select count(*) from public.%I where family_id = $1', tg_table_name) into have using new.family_id;
  if have >= most then
    raise exception 'familien kan ha høyst % %', most, label;
  end if;
  return new;
end;
$$;

do $$
declare
  tab text;
begin
  foreach tab in array array['children', 'chores', 'duties', 'allowed_emails', 'adults']
  loop
    execute format('drop trigger if exists guard_family_size on public.%I', tab);
    execute format(
      'create trigger guard_family_size before insert on public.%I for each row execute function public.guard_family_size()',
      tab
    );
  end loop;
end $$;

-- Sanntid for tabellene appen viser. Slettinger i sanntid filtreres ikke av RLS, så
-- e-postlisten, medlemskapene og den gamle innstillingstabellen er ikke med:
-- da ville alle innloggede fått e-posten og familien når en konto fjernes.
do $$
declare
  tab text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;
  foreach tab in array array[
    'families', 'adults', 'children', 'chores', 'duties',
    'periods', 'chore_instances', 'payouts', 'duty_checks', 'missions', 'goals'
  ]
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tab);
    exception when duplicate_object then
      null;
    end;
  end loop;
  -- reminder_log er ute fra 1.20.0 (RT-01). Appen lytter ikke på den, og hver påminnelse ga sanntid en
  -- endring å lese og forkaste.
  foreach tab in array array['allowed_emails', 'members', 'settings', 'reminder_log']
  loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tab
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', tab);
    end if;
  end loop;
end $$;

-- Medlemskap krever bekreftet e-post. Slettingen må committes, så funksjonen
-- returnerer jsonb i stedet for å kaste: en exception ville rullet slettingen tilbake.
-- Kontoen får én rad i members for hver familie der e-posten står i familielisten.
drop function if exists public.claim_membership();
create function public.claim_membership()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  user_email text;
  confirmed_at timestamptz;
  invites jsonb;
  deleted jsonb;
  deleted_message constant text := 'Familien er slettet. Du kan angre i sju dager.';
begin
  -- Fra 1.12.0: familier som ble slettet for mer enn sju dager siden, slettes for godt her og i påminnelsen.
  -- En feil her skal ikke stoppe innloggingen. Da prøver påminnelsen eller neste innlogging igjen.
  -- Fra 1.20.0 (DB-02) bare når det finnes noe å slette. Blokken med exception er en egen transaksjon
  -- inne i transaksjonen, og den kostet noe ved hver innlasting, også når det ikke var noe å slette.
  if exists (select 1 from public.families where deleted_at < now() - interval '7 days') then
    begin
      perform public.purge_deleted_families();
    exception when others then
      raise warning 'purge_deleted_families: %', sqlerrm;
    end;
  end if;
  -- Slettede familier der kontoen var forelder. De kan hentes tilbake med restore_family.
  select coalesce(jsonb_agg(jsonb_build_object(
      'family_id', f.id, 'family_name', f.name, 'deleted_at', f.deleted_at,
      'purge_at', f.deleted_at + interval '7 days', 'deleted_by', coalesce(f.deleted_by, '')
    ) order by f.deleted_at desc, f.id), '[]'::jsonb)
    into deleted
    from public.deleted_members d
    join public.families f on f.id = d.family_id
    where d.user_id = auth.uid() and d.role = 'parent' and f.deleted_at is not null;
  select lower(email), email_confirmed_at into user_email, confirmed_at
  from auth.users where id = auth.uid();
  if coalesce(user_email, '') = '' or confirmed_at is null then
    delete from public.members where user_id = auth.uid() and via = 'email';
    -- En telefon som logget inn med kode (fra 1.10.0), har ingen e-post, men er med i familien.
    if exists (select 1 from public.members where user_id = auth.uid()) then
      return jsonb_build_object('ok', true, 'deleted', deleted);
    end if;
    if jsonb_array_length(deleted) > 0 then
      return jsonb_build_object('ok', false, 'deleted', deleted, 'message', deleted_message);
    end if;
    if coalesce(user_email, '') = '' then
      return jsonb_build_object(
        'ok', false,
        'message', 'Denne telefonen er ikke med i noen familie ennå. Skriv inn koden du har fått av en voksen.'
      );
    end if;
    return jsonb_build_object(
      'ok', false,
      'message', format('E-posten %s er ikke bekreftet, så kontoen fikk ingen rolle.', user_email)
    );
  end if;
  -- En familie som har fjernet e-posten fra familielisten, gir ikke lenger tilgang.
  delete from public.members m
    where m.user_id = auth.uid() and m.via = 'email'
      and not exists (
        select 1 from public.allowed_emails a
        where a.family_id = m.family_id and lower(a.email) = user_email
      );
  -- Medlemskapene som finnes, følger familielisten: rolle, navn og barn. Fra 1.20.0 (DB-02) bare når noe
  -- er forskjellig. Før ble raden skrevet ved hver innlasting, 738 ganger for 3 rader i familiens database.
  update public.members m
    set email = user_email, role = a.role, display_name = a.display_name, child_id = a.child_id
    from public.allowed_emails a
    where m.user_id = auth.uid() and m.via = 'email'
      and a.family_id = m.family_id and lower(a.email) = user_email
      and (m.email, m.role, m.display_name, m.child_id) is distinct from (user_email, a.role, a.display_name, a.child_id);
  -- Fra 1.11.0 (SEC-06): står e-posten i familielisten til en familie kontoen ikke er med i, er det en
  -- invitasjon. Den må godtas med accept_invite. Ingen blir med i en familie uten å ha sagt ja.
  select coalesce(jsonb_agg(jsonb_build_object(
      'family_id', a.family_id, 'family_name', f.name, 'role', a.role, 'child_name', coalesce(c.name, '')
    ) order by f.name, a.family_id), '[]'::jsonb)
    into invites
    from public.allowed_emails a
    join public.families f on f.id = a.family_id and f.deleted_at is null
    left join public.children c on c.id = a.child_id
    where lower(a.email) = user_email
      and not exists (select 1 from public.members m where m.user_id = auth.uid() and m.family_id = a.family_id);
  if not exists (select 1 from public.members where user_id = auth.uid()) then
    return jsonb_build_object(
      'ok', false,
      'invites', invites,
      'deleted', deleted,
      'message', case
        when jsonb_array_length(invites) > 0 then 'Du er invitert til en familie. Velg om du vil bli med.'
        when jsonb_array_length(deleted) > 0 then deleted_message
        else format('E-posten %s ligger ikke i familielisten, så kontoen fikk ingen rolle.', user_email) end
    );
  end if;
  return jsonb_build_object('ok', true, 'invites', invites, 'deleted', deleted);
end;
$$;

create or replace function public.sync_allowed_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and lower(new.email) is distinct from lower(old.email)) then
    update public.adults set account_ref = null
      where family_id = old.family_id and account_ref = 'email:' || lower(old.email);
    delete from public.members
      where family_id = old.family_id and lower(email) = lower(old.email) and via = 'email';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  update public.members
    set role = new.role, display_name = new.display_name, email = lower(new.email), child_id = new.child_id
    where family_id = new.family_id and lower(email) = lower(new.email) and via = 'email';
  return new;
end;
$$;

drop trigger if exists sync_allowed_member on public.allowed_emails;
create trigger sync_allowed_member
  after update or delete on public.allowed_emails
  for each row execute function public.sync_allowed_member();

-- En forelder kan ikke fjerne sin egen konto eller gjøre seg selv til barn fra appen. Den som gjør det,
-- er alltid forelder selv, så familien har alltid minst én forelder igjen. SQL Editor (uten innlogget
-- bruker) kan fortsatt alt, for eksempel legge inn den første e-posten.
create or replace function public.guard_own_account()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  -- delete_family sletter alle kontoene, også sin egen.
  if tg_op = 'DELETE' and coalesce(current_setting('fugl.delete_family', true), '') = old.family_id then
    return old;
  end if;
  if tg_op = 'UPDATE' and new.role = old.role and lower(new.email) = lower(old.email) then
    return new;
  end if;
  if exists (
    select 1 from public.members
    where user_id = auth.uid() and family_id = old.family_id and lower(email) = lower(old.email)
  ) then
    raise exception 'du kan ikke fjerne din egen konto eller endre rollen din. Be en annen forelder gjøre det';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists guard_own_account on public.allowed_emails;
create trigger guard_own_account
  before update or delete on public.allowed_emails
  for each row execute function public.guard_own_account();

-- Barnet skriver ikke direkte i uker og oppgaver. Handlingene under sjekker reglene.
drop policy if exists periods_insert on public.periods;
create policy periods_insert on public.periods
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists periods_update on public.periods;
create policy periods_update on public.periods
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));

drop policy if exists instances_insert on public.chore_instances;
create policy instances_insert on public.chore_instances
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists instances_update on public.chore_instances;
create policy instances_update on public.chore_instances
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists instances_delete on public.chore_instances;
create policy instances_delete on public.chore_instances
  for delete to authenticated using (family_id in (select public.parent_families()));

drop policy if exists checks_write on public.duty_checks;
drop policy if exists checks_insert on public.duty_checks;
create policy checks_insert on public.duty_checks
  for insert to authenticated with check (family_id in (select public.parent_families()));
drop policy if exists checks_update on public.duty_checks;
create policy checks_update on public.duty_checks
  for update to authenticated
  using (family_id in (select public.parent_families()))
  with check (family_id in (select public.parent_families()));
drop policy if exists checks_delete on public.duty_checks;
create policy checks_delete on public.duty_checks
  for delete to authenticated using (family_id in (select public.parent_families()));

-- Barnet som har tatt en felles oppgave i en uke som overlapper. Avhuket, venter eller godkjent teller.
create or replace function public.shared_claimer(p_chore text, p_child text, p_start date, p_end date)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select o.child_id
  from public.chore_instances o
  join public.periods op on op.id = o.period_id
  where o.chore_id = p_chore and o.shared and o.child_id <> p_child
    and o.family_id = public.child_family(p_child)
    and ((o.status = 'open' and o.checked) or o.status in ('pending', 'approved'))
    and op.start_date <= p_end and op.end_date >= p_start
  order by o.child_id
  limit 1
$$;

-- Legger godkjente oppdrag som ikke har fått en uke ennå, i barnets åpne uke.
-- Kalles bare fra maintain_periods og child_action, med en uke som er åpen i dag.
create or replace function public.place_missions(p_child text, p_period text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.chore_instances (
    id, period_id, child_id, chore_id, mission_id, origin_period_id, shared, taken_by, title, amount_kr,
    done_criteria, criteria_done, instructions, instruction_image, eget_omrade, choice_group,
    sort_order, status, checked
  )
  select
    'i-' || p_period || '-' || m.id, p_period, p_child, null, m.id, p_period, false, null, m.title, m.amount_kr,
    '[]'::jsonb, '[]'::jsonb, m.solution, null, false, null,
    1000, 'open', false
  from public.missions m
  where m.child_id = p_child and m.status = 'accepted' and m.instance_id is null
  on conflict do nothing;
  update public.missions m
    set instance_id = i.id
    from public.chore_instances i
    where i.mission_id = m.id and m.child_id = p_child and m.status = 'accepted' and m.instance_id is null;
end;
$$;

create or replace function public.maintain_periods()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  kid public.children%rowtype;
  today date := (now() at time zone 'Europe/Oslo')::date;
  days int;
  idx int;
  pos int;
  period_start date;
  period_end date;
  period_key text;
  fixed_ids jsonb;
  group_json jsonb;
  is_paused boolean;
begin
  -- Uten bruker er det bare service-nøkkelen (påminnelsen) og SQL Editor (ingen JWT) som slipper til.
  if auth.uid() is null then
    if coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') not in ('', 'service_role') then
      raise exception 'ikke innlogget';
    end if;
  elsif not exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'ikke medlem';
  end if;
  perform set_config('fugl.trusted', '1', true);

  -- En innlogget bruker vedlikeholder bare sine egne familier. Service-nøkkelen og SQL Editor tar alle.
  -- Har familien slått på auto_submit, sendes det som er huket av og har alle punktene sjekket, inn
  -- som om barnet trykket på ukens siste dag. Resten blir «Ikke gjort». forfeitOpen i js/logic.js
  -- gjør det samme. Endres regelen, må begge endres.
  update public.chore_instances i
    set status = 'pending', submitted_on = p.end_date, review_note = null
    from public.periods p
    join public.families f on f.id = p.family_id
    where i.period_id = p.id and i.status = 'open' and i.checked and p.end_date < today and f.auto_submit
      and not exists (
        select 1 from jsonb_array_elements_text(i.done_criteria) needed
        where not (i.criteria_done ? needed)
      )
      and (auth.uid() is null or public.is_member(p.family_id));
  update public.chore_instances i
    set status = 'missed', checked = false, criteria_done = '[]'::jsonb
    from public.periods p
    where i.period_id = p.id and i.status = 'open' and p.end_date < today
      and (auth.uid() is null or public.is_member(p.family_id));
  update public.periods
    set closed = true, requirements_frozen = true
    where end_date < today and closed = false
      and (auth.uid() is null or public.is_member(family_id));

  for kid in
    select * from public.children
    where auth.uid() is null or public.is_member(family_id)
    order by family_id, position, id
  loop
    if today < kid.anchor_date then
      continue;
    end if;
    days := today - kid.anchor_date;
    idx := days / kid.cycle_days;
    pos := days % kid.cycle_days;
    if pos > kid.stay_days then
      continue;
    end if;
    period_start := kid.anchor_date + (idx * kid.cycle_days);
    period_end := period_start + kid.stay_days;
    period_key := kid.id || '_' || period_start::text;
    -- Samme regel som pausedOn i js/logic.js (F-01).
    is_paused := kid.pause_from is not null and period_start between kid.pause_from and kid.pause_until;

    insert into public.periods (id, child_id, start_date, end_date, period_index, paused)
    values (period_key, kid.id, period_start, period_end, idx, is_paused)
    on conflict (id) do nothing;

    -- Pausen følger barnet mens uken pågår. Bare når den er endret, som kravene under (LIVE-01).
    update public.periods set paused = is_paused
      where id = period_key and not closed and paused is distinct from is_paused;

    if is_paused then
      -- Som pauseWeek i js/logic.js: ingen krav, ingen nye oppgaver og ingen ekstra oppgaver. Det barnet
      -- ikke har huket av, fjernes, og det samme gjør felles oppgaver et søsken har tatt. Det barnet har
      -- huket av, sendt inn eller fått godkjent, blir, og det gjør også ekstra oppgaver som alt ligger i
      -- uken. Tas pausen bort mens uken pågår, lages oppgavene igjen under.
      if exists (select 1 from public.periods where id = period_key and not closed) then
        update public.periods
          set requirements = '{"fixedIds":[],"groups":[]}'::jsonb
          where id = period_key and not requirements_frozen and not closed
            and requirements is distinct from '{"fixedIds":[],"groups":[]}'::jsonb;
        delete from public.chore_instances
          where period_id = period_key and mission_id is null and not one_off
            and ((status = 'open' and not checked) or status = 'taken');
      end if;
      continue;
    end if;

    if exists (select 1 from public.periods where id = period_key and not closed) then
      perform public.place_missions(kid.id, period_key);
    end if;

    if exists (select 1 from public.periods where id = period_key and (closed or requirements_frozen)) then
      continue;
    end if;

    -- Felles oppgaver er bare barnets egen families.
    select coalesce(jsonb_agg(id order by position), '[]'::jsonb) into fixed_ids
    from public.chores
    where active and family_id = kid.family_id and (child_id is null or child_id = kid.id)
      and (eget_omrade or nullif(btrim(choice_group), '') is null);

    select coalesce(jsonb_agg(jsonb_build_object('name', choice_group, 'pick', least(coalesce(pick, 1), chores))), '[]'::jsonb)
      into group_json
    from (
      select choice_group,
             min(choice_pick) as pick,
             count(*) as chores
      from public.chores
      where active and family_id = kid.family_id and (child_id is null or child_id = kid.id)
        and not eget_omrade and nullif(btrim(choice_group), '') is not null
      group by choice_group
    ) grouped;

    -- Bare når noe er endret. En oppdatering uten endring gir likevel en hendelse i sanntid, og barnets
    -- app lastet da familien på nytt, kjørte vedlikeholdet igjen og fikk en ny hendelse, i det uendelige
    -- (fra 1.19.0, LIVE-01).
    update public.periods
      set requirements = jsonb_build_object('fixedIds', fixed_ids, 'groups', group_json),
          menu_created = true
      where id = period_key and not requirements_frozen and not closed
        and (requirements is distinct from jsonb_build_object('fixedIds', fixed_ids, 'groups', group_json)
          or menu_created is distinct from true);

    insert into public.chore_instances (
      id, period_id, child_id, chore_id, origin_period_id, shared, taken_by, title, amount_kr,
      done_criteria, criteria_done, instructions, instruction_image, eget_omrade, choice_group,
      sort_order, status, checked
    )
    select
      'i-' || period_key || '-' || c.id,
      period_key, kid.id, c.id, period_key, c.child_id is null, claim.claimer, c.title, c.amount_kr,
      c.done_criteria, '[]'::jsonb, c.instructions, null, c.eget_omrade, null,
      c.position, case when claim.claimer is null then 'open' else 'taken' end, false
    from public.chores c
    cross join lateral (
      select case when c.child_id is null
        then public.shared_claimer(c.id, kid.id, period_start, period_end)
      end as claimer
    ) claim
    where c.active and c.family_id = kid.family_id and (c.child_id is null or c.child_id = kid.id)
      and (c.eget_omrade or nullif(btrim(c.choice_group), '') is null)
      and not exists (
        select 1 from public.chore_instances i
        where i.period_id = period_key and i.chore_id = c.id
      );
  end loop;
end;
$$;

-- Huker av eller angrer på en oppgave. En felles oppgave tas fra søsken med uke samtidig,
-- og kommer tilbake hos dem hvis barnet angrer mens uken deres fortsatt er åpen.
create or replace function public.apply_checked(p_id text, p_checked boolean, p_done jsonb, p_today date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item public.chore_instances%rowtype;
  period public.periods%rowtype;
begin
  select * into item from public.chore_instances where id = p_id;
  select * into period from public.periods where id = item.period_id;
  if p_checked and not item.checked and item.shared
    and public.shared_claimer(item.chore_id, item.child_id, period.start_date, period.end_date) is not null then
    raise exception 'et søsken har allerede tatt denne oppgaven';
  end if;
  update public.chore_instances
    set checked = p_checked,
        criteria_done = p_done,
        review_note = case when p_checked then null else review_note end
    where id = item.id;
  if not item.shared or p_checked = item.checked then
    return;
  end if;
  if p_checked then
    update public.chore_instances o
      set status = 'taken', taken_by = item.child_id, checked = false, criteria_done = '[]'::jsonb
      from public.periods op
      where op.id = o.period_id and o.chore_id = item.chore_id and o.shared
        and o.family_id = item.family_id
        and o.child_id <> item.child_id and o.status = 'open'
        and op.start_date <= period.end_date and op.end_date >= period.start_date;
  else
    update public.chore_instances o
      set status = 'open', taken_by = null
      from public.periods op
      where op.id = o.period_id and o.chore_id = item.chore_id and o.status = 'taken'
        and o.family_id = item.family_id
        and o.taken_by = item.child_id and not op.closed and op.end_date >= p_today
        and op.start_date <= period.end_date and op.end_date >= period.start_date;
  end if;
end;
$$;

-- Varsler på telefonen (Web Push, fra 1.30.0). Databasen bestemmer hva som sendes, og til hvem. Den legger
-- varselet i push_outbox, og sendefunksjonen send-push (supabase/functions/send-push) krypterer og sender det.
-- Ingen innlogget bruker kan sende et varsel til andre enn seg selv: bare funksjonene her legger noe i køen,
-- og teksten er alltid deres egen.

-- Som formatKr i js/logic.js: 1 250 kr.
create or replace function public.push_kr(amount int)
returns text
language sql
immutable
set search_path = public
as $$
  select regexp_replace(coalesce(amount, 0)::text, '(\d)(?=(\d{3})+$)', '\1' || chr(160), 'g') || ' kr'
$$;

-- Et varsel til de voksne i familien. Det legges i køen bare når minst én forelder i familien har slått
-- på varsler, så køen ikke vokser for familier uten varsler.
create or replace function public.queue_parent_push(p_family text, p_title text, p_body text, p_tab text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.push_outbox (family_id, title, body, tab)
  select p_family, left(btrim(p_title), 120), left(btrim(coalesce(p_body, '')), 400), left(coalesce(p_tab, ''), 40)
  where exists (
    select 1 from public.push_subscriptions s
    join public.members m on m.user_id = s.user_id
    where m.family_id = p_family and m.role = 'parent'
  )
$$;

-- Et varsel til barnet (fra 1.31.0): bare til kontoene som er koblet til det barnet, aldri til søsken eller
-- de voksne. Det legges i køen bare når en av barnets kontoer har slått på varsler.
create or replace function public.queue_child_push(p_child text, p_title text, p_body text, p_tab text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.push_outbox (child_id, title, body, tab)
  select p_child, left(btrim(p_title), 120), left(btrim(coalesce(p_body, '')), 400), left(coalesce(p_tab, ''), 40)
  where exists (
    select 1 from public.push_subscriptions s
    join public.members m on m.user_id = s.user_id
    where m.child_id = p_child and m.role = 'child'
  )
$$;

-- «Slå på varsler»: lagrer abonnementet til denne telefonen for kontoen som er logget inn. Samme adresse
-- hos en annen konto flyttes hit, fordi telefonen nå er logget inn som denne kontoen. Høyst 10 telefoner
-- per konto. Den eldste går ut. Appen lagrer på nytt ved oppstart, så created_at er sist telefonen var i bruk.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  if not exists (select 1 from public.members where user_id = uid) then
    raise exception 'du er ikke med i en familie';
  end if;
  if coalesce(char_length(p_endpoint), 0) > 1000 or coalesce(p_endpoint, '') !~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)/' then
    raise exception 'telefonen bruker en tjeneste for varsler som KryssAv ikke kjenner';
  end if;
  if coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{16,44}$' then
    raise exception 'nøklene for varsler fra telefonen er ugyldige';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
    values (p_endpoint, uid, p_p256dh, p_auth)
    on conflict (endpoint) do update
      set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now(),
        tested_at = case when push_subscriptions.user_id = excluded.user_id then push_subscriptions.tested_at end;
  delete from public.push_subscriptions
    where user_id = uid
      and endpoint not in (
        select endpoint from public.push_subscriptions where user_id = uid order by created_at desc, endpoint limit 10
      );
end;
$$;

-- «Slå av» og «Logg ut»: sletter abonnementet til denne telefonen, bare for kontoen som er logget inn.
create or replace function public.forget_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

-- «Send testvarsel»: ett varsel til telefonene til kontoen som er logget inn, høyst ett i minuttet.
-- Gir hvor mange telefoner det går til. 0 betyr at kontoen ikke har slått på varsler.
create or replace function public.push_test()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  phones int;
  ready int;
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  select count(*) into phones from public.push_subscriptions where user_id = uid;
  if phones = 0 then
    return 0;
  end if;
  update public.push_subscriptions set tested_at = now()
    where user_id = uid and (tested_at is null or tested_at < now() - interval '1 minute');
  get diagnostics ready = row_count;
  if ready = 0 then
    raise exception 'vent et minutt før du sender et nytt testvarsel';
  end if;
  insert into public.push_outbox (user_id, title, body, tab)
    values (uid, 'Testvarsel fra KryssAv', 'Varslene virker.', '');
  return phones;
end;
$$;

-- For sendefunksjonen (service_role): låner inntil p_limit varsler fra køen i fem minutter og gir én rad
-- per telefon som skal ha dem. Varslene blir liggende til send-push bekrefter dem med push_ack, så en
-- nettverksfeil eller krasj ikke sletter varsler før de er levert. To kall samtidig får ikke det samme
-- varselet (skip locked). Varsler som er eldre enn ett døgn eller har feilet fem ganger, slettes uten å
-- sendes, og det samme gjelder telefoner til kontoer som ikke lenger er med i noen familie.
drop function if exists public.push_take(int);
create or replace function public.push_take(p_limit int default 200)
returns table (id bigint, endpoint text, p256dh text, auth text, title text, body text, tab text, family_id text)
language plpgsql
security definer
set search_path = public
as $$
declare
  leased bigint[];
begin
  delete from public.push_outbox o
    where o.created_at < now() - interval '1 day'
       or (o.attempts >= 5 and (o.locked_until is null or o.locked_until <= now()));
  delete from public.push_subscriptions s
    where s.created_at < now() - interval '1 day'
      and not exists (select 1 from public.members m where m.user_id = s.user_id);

  with picked as (
    update public.push_outbox o
    set locked_until = now() + interval '5 minutes',
        attempts = o.attempts + 1
    where o.id in (
      select q.id from public.push_outbox q
      where q.locked_until is null or q.locked_until <= now()
      order by q.id
      limit greatest(1, least(coalesce(p_limit, 200), 500))
      for update skip locked
    )
    returning o.id
  )
  select coalesce(array_agg(p.id), '{}') into leased from picked p;

  if cardinality(leased) = 0 then
    return;
  end if;

  -- Slett varsler som ikke lenger har noen mottakere med abonnement.
  delete from public.push_outbox t
  where t.id = any (leased)
    and not exists (
      select 1 from public.push_subscriptions s
      where (t.user_id is not null and s.user_id = t.user_id)
         or (t.family_id is not null and s.user_id in (
           select m.user_id from public.members m where m.family_id = t.family_id and m.role = 'parent'
         ))
         or (t.child_id is not null and s.user_id in (
           select m.user_id from public.members m where m.child_id = t.child_id and m.role = 'child'
         ))
    );

  return query
  select t.id, s.endpoint, s.p256dh, s.auth, t.title, t.body, t.tab, coalesce(t.family_id, c.family_id)
  from public.push_outbox t
  left join public.children c on c.id = t.child_id
  join public.push_subscriptions s
    on (t.user_id is not null and s.user_id = t.user_id)
    or (t.family_id is not null and s.user_id in (
      select m.user_id from public.members m where m.family_id = t.family_id and m.role = 'parent'
    ))
    or (t.child_id is not null and s.user_id in (
      select m.user_id from public.members m where m.child_id = t.child_id and m.role = 'child'
    ))
  where t.id = any (leased)
  order by t.id, s.endpoint;
end;
$$;

-- For sendefunksjonen (service_role): bekrefter leverte varsler og sletter dem fra køen (fra 1.62.0).
create or replace function public.push_ack(p_ids bigint[])
returns int
language sql
security definer
set search_path = public
as $$
  with done as (
    delete from public.push_outbox where id = any (coalesce(p_ids, '{}'))
    returning 1
  )
  select count(*)::int from done
$$;

-- For sendefunksjonen (service_role): sletter telefoner som push-tjenesten sier er borte (404 og 410).
create or replace function public.push_forget(p_endpoints text[])
returns int
language sql
security definer
set search_path = public
as $$
  with gone as (
    delete from public.push_subscriptions where endpoint = any (coalesce(p_endpoints, '{}'))
    returning 1
  )
  select count(*)::int from gone
$$;

-- For påminnelsen i GitHub Actions (service_role, fra 1.32.0): legger påminnelsene i køen. Påminnelsesjobben
-- regner ut hvem som skal ha en påminnelse nå, med reminderPlan og payerReminders i js/logic.js, og sender
-- dem hit som en liste. Hver rad er en av to:
--   { kind: 'child', family_id, child_id, day, title, body }: påminnelsen til barnet, bare til barnet.
--   { kind: 'payer', family_id, payout_ids, title, body }: ukelønn som ikke er betalt, til de voksne.
-- En påminnelse merkes i reminder_log eller pay_reminders i samme transaksjon som den legges i køen, så den
-- kommer høyst én gang. Den merkes bare når noen har slått på varsler, så et barn som slår på varsler senere
-- samme kveld, får den likevel. En rad som ikke stemmer (familien er slettet, barnet eller utbetalingen er
-- ikke i familien, utbetalingen er betalt, eller dagen er feil), hoppes over. Gir antall i køen.
create or replace function public.queue_reminders(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  fam text;
  kid text;
  ids text[];
  day date;
  oslo date := (now() at time zone 'Europe/Oslo')::date;
  marked int;
  children_queued int := 0;
  payers_queued int := 0;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'påminnelsene må være en liste';
  end if;
  if jsonb_array_length(p_items) > 1000 then
    raise exception 'for mange påminnelser i ett kall';
  end if;
  for item in select value from jsonb_array_elements(p_items) loop
    continue when jsonb_typeof(item) is distinct from 'object';
    fam := item ->> 'family_id';
    continue when coalesce(btrim(item ->> 'title'), '') = '';
    continue when not exists (select 1 from public.families f where f.id = fam and f.deleted_at is null);
    if item ->> 'kind' = 'child' then
      kid := item ->> 'child_id';
      continue when coalesce(item ->> 'day', '') !~ '^\d{4}-\d{2}-\d{2}$';
      day := (item ->> 'day')::date;
      -- Jobben regner ut dagen. Den kan starte rett før midnatt og komme hit rett etter.
      continue when day not between oslo - 1 and oslo;
      continue when not exists (select 1 from public.children c where c.id = kid and c.family_id = fam);
      continue when not exists (
        select 1 from public.push_subscriptions s
        join public.members m on m.user_id = s.user_id
        where m.child_id = kid and m.role = 'child'
      );
      insert into public.reminder_log (family_id, child_id, day) values (fam, kid, day)
        on conflict do nothing;
      get diagnostics marked = row_count;
      continue when marked = 0;
      perform public.queue_child_push(kid, item ->> 'title', item ->> 'body', 'oppgaver');
      children_queued := children_queued + 1;
    elsif item ->> 'kind' = 'payer' then
      continue when jsonb_typeof(item -> 'payout_ids') is distinct from 'array';
      ids := array(select jsonb_array_elements_text(item -> 'payout_ids'));
      continue when not exists (
        select 1 from public.push_subscriptions s
        join public.members m on m.user_id = s.user_id
        where m.family_id = fam and m.role = 'parent'
      );
      insert into public.pay_reminders (payout_id, family_id)
        select p.id, p.family_id from public.payouts p
        where p.id = any (ids) and p.family_id = fam and not p.paid
        on conflict do nothing;
      get diagnostics marked = row_count;
      continue when marked = 0;
      perform public.queue_parent_push(fam, item ->> 'title', item ->> 'body', 'penger');
      payers_queued := payers_queued + 1;
    end if;
  end loop;
  return jsonb_build_object('children', children_queued, 'payers', payers_queued);
end;
$$;

alter table public.children add column if not exists bird_name text not null default ''
  check (char_length(bird_name) <= 24 and bird_name !~ '[[:cntrl:]]');
alter table public.children add column if not exists bird_outfit text not null default 'auto'
  check (bird_outfit in ('auto','base','bow','beanie','scarf','crown','stars'));
alter table public.children add column if not exists bird_quiet boolean not null default false;
alter table public.children add column if not exists bird_hidden boolean not null default false;

alter table public.children add column if not exists bird_wardrobe jsonb;
alter table public.children add column if not exists bird_favorite jsonb;
alter table public.children add column if not exists bird_goal text;
alter table public.children add column if not exists bird_personality text not null default 'calm'
  check (bird_personality in ('calm','silly','cool','energetic','silent'));

create or replace function public.child_action(action text, payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  -- Barnet i payload.child_id, eller barnet kontoen er i én familie.
  me text := public.my_child(payload->>'child_id');
  instance public.chore_instances%rowtype;
  period public.periods%rowtype;
  chore public.chores%rowtype;
  neighbor public.chore_instances%rowtype;
  group_name text;
  group_pick int;
  picked int;
  criterion text;
  done_list jsonb;
  all_done boolean;
  mission public.missions%rowtype;
  m_title text;
  m_problem text;
  m_solution text;
  m_price int;
  g_title text;
  g_target int;
  g_start int;
  g_has_start boolean;
  n_name text;
  n_count int;
  n_open int;
  clothes jsonb;
  required_weeks int;
begin
  if me is null then
    if not exists (select 1 from public.members where user_id = auth.uid() and role = 'child') then
      raise exception 'bare barnet kan gjøre dette';
    end if;
    if nullif(payload->>'child_id', '') is null
      and exists (select 1 from public.members where user_id = auth.uid() and role = 'child' and child_id is null) then
      raise exception 'kontoen er ikke koblet til et barn. En forelder må velge barnet under Mer → Kontoer.';
    end if;
    raise exception 'velg hvilket barn du er';
  end if;
  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  if action = 'maintain' then
    return;
  elsif action = 'set_bird_goal' then
    if not (payload ? 'goal') or (payload->>'goal' is not null and
      payload->>'goal' not in ('bow','beanie','scarf','crown','stars','shades','phones','cape','detective')) then
      raise exception 'velg et gyldig plaggmål';
    end if;
    update public.children set bird_goal = payload->>'goal' where id = me;
  elsif action = 'set_bird_hidden' then
    if not (payload ? 'hidden') or jsonb_typeof(payload->'hidden') <> 'boolean' then
      raise exception 'velg en visning';
    end if;
    update public.children set bird_hidden = (payload->>'hidden')::boolean where id = me;
  elsif action in ('set_bird', 'set_wardrobe') then
    if action = 'set_wardrobe' then
      clothes := nullif(payload->'clothes', 'null'::jsonb);
      if not (payload ? 'clothes') or (clothes is not null and (
        jsonb_typeof(clothes) <> 'object'
        or coalesce(clothes->>'head','?') not in ('','cap','beanie','crown','royal','detective','phones','santa')
        or coalesce(clothes->>'neck','?') not in ('','bandana','scarf','cape','holly')
        or coalesce(clothes->>'tail','?') not in ('','bow')
        or coalesce(clothes->>'effect','?') not in ('','stars','shades','snow')
        or clothes - array['head','neck','tail','effect'] <> '{}'::jsonb
      )) then
        raise exception 'ukjent plagg eller kategori';
      end if;
      -- Teller forekomster, også når flere utbetalinger gjelder samme uke.
      if clothes->>'head' = 'detective' and not exists (
        select 1 from public.chore_instances i
        where i.child_id = me and i.status = 'approved' and i.mission_id is not null
      ) then
        raise exception 'få en egen ekstraoppgave godkjent først';
      end if;
      if clothes is not null and (
        select count(*) from public.chore_instances i where i.child_id = me and i.status = 'approved'
      ) < greatest(
        case when clothes->>'effect' = 'shades' then 25 else 0 end,
        case when clothes->>'head' = 'phones' then 50 else 0 end,
        case when clothes->>'neck' = 'cape' then 100 else 0 end
      ) then
        raise exception 'du trenger flere godkjente oppgaver for å bruke dette plagget';
      end if;
      required_weeks := greatest(
        case clothes->>'head' when 'beanie' then 3 when 'crown' then 10 when 'royal' then 10 else 0 end,
        case when clothes->>'neck' = 'scarf' then 6 else 0 end,
        case when clothes->>'tail' = 'bow' then 1 else 0 end,
        case when clothes->>'effect' = 'stars' then 15 else 0 end);
    else
      if payload ? 'personality' and coalesce(payload->>'personality','') not in ('calm','silly','cool','energetic','silent') then
        raise exception 'velg en personlighet for fuglen';
      end if;
      if jsonb_typeof(payload->'name') is distinct from 'string'
        or char_length(btrim(payload->>'name')) > 24 or payload->>'name' ~ '[[:cntrl:]]'
        or jsonb_typeof(payload->'quiet') is distinct from 'boolean'
        or (payload ? 'outfit' and coalesce(payload->>'outfit','') not in ('auto','base','bow','beanie','scarf','crown','stars')) then
        raise exception 'sjekk navnet og antrekket';
      end if;
      required_weeks := case payload->>'outfit' when 'bow' then 1 when 'beanie' then 3
        when 'scarf' then 6 when 'crown' then 10 when 'stars' then 15 else 0 end;
    end if;
    -- Samme krav som periodQualifies. Bare opptjente antrekk kan velges.
    if required_weeks > 0 and (
      with own as (
        select * from public.chore_instances
        where child_id = me and status <> 'taken' and mission_id is null and not one_off
      )
      select count(*) from public.periods p
      where p.child_id = me and not p.paused and p.start_date <= today
        and exists (select 1 from own i where i.origin_period_id = p.id)
        and not exists (select 1 from own i where i.origin_period_id = p.id
          and (i.status <> 'approved' or i.submitted_on is null or i.submitted_on > p.end_date))
        and not exists (
          select 1 from jsonb_array_elements_text(p.requirements->'fixedIds') f(id)
          where not exists (select 1 from public.chore_instances i
            where i.period_id = p.id and i.chore_id = f.id
              and (i.status = 'taken' or (i.status = 'approved' and i.submitted_on <= p.end_date))))
        and not exists (
          select 1 from jsonb_array_elements(p.requirements->'groups') g(item)
          where (select count(*) from own i where i.origin_period_id = p.id
            and i.choice_group = g.item->>'name') < (g.item->>'pick')::int)
    ) < required_weeks then
      raise exception 'velg et antrekk du har fått';
    end if;
    if action = 'set_wardrobe' then
      -- Favoritten kan bare settes til det samme validerte antrekket.
      if payload ? 'favorite' and (
        jsonb_typeof(payload->'favorite') <> 'boolean'
        or (payload->'favorite' = 'true'::jsonb and clothes is null)
      ) then
        raise exception 'velg et antrekk som favoritt';
      end if;
      update public.children set bird_wardrobe = clothes, bird_outfit = 'auto',
        bird_favorite = case payload->'favorite'
          when 'true'::jsonb then clothes
          when 'false'::jsonb then null
          else bird_favorite end
        where id = me;
    else
      -- Eldre apper sender også outfit ved navneendring. Behold en egen kombinasjon.
      update public.children set bird_name = btrim(payload->>'name'),
        bird_personality = coalesce(payload->>'personality', bird_personality),
        bird_outfit = coalesce(payload->>'outfit', bird_outfit), bird_quiet = (payload->>'quiet')::boolean
        where id = me;
    end if;
  elsif action in ('set_checked', 'set_criterion') then
    select * into instance from public.chore_instances where id = payload->>'instance_id' and child_id = me;
    if instance.id is not null and instance.shared then
      -- Lås alle kopiene i samme rekkefølge, så to søsken ikke tar samme oppgave samtidig.
      perform 1 from public.chore_instances
        where chore_id = instance.chore_id and shared and family_id = instance.family_id
        order by id for update;
    end if;
    -- Les siste sjekkliste under lås også når to enheter bruker samme barnekonto.
    if instance.id is not null then
      select * into instance from public.chore_instances
        where id = payload->>'instance_id' and child_id = me for update;
    end if;
    if instance.status = 'taken' then
      raise exception 'et søsken har allerede tatt denne oppgaven';
    end if;
    if instance.id is null or instance.status <> 'open' then
      raise exception 'oppgaven kan ikke endres';
    end if;
    select * into period from public.periods where id = instance.period_id;
    if period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    if action = 'set_checked' then
      if coalesce((payload->>'checked')::boolean, false) then
        perform public.apply_checked(instance.id, true, instance.done_criteria, today);
      else
        perform public.apply_checked(instance.id, false, '[]'::jsonb, today);
      end if;
      return;
    end if;
    criterion := payload->>'criterion';
    if not (instance.done_criteria ? criterion) then
      raise exception 'punktet finnes ikke';
    end if;
    if coalesce((payload->>'done')::boolean, false) then
      select coalesce(jsonb_agg(distinct value), '[]'::jsonb) into done_list
      from jsonb_array_elements_text(instance.criteria_done || jsonb_build_array(criterion));
    else
      select coalesce(jsonb_agg(value), '[]'::jsonb) into done_list
      from jsonb_array_elements_text(instance.criteria_done) value
      where value <> criterion;
    end if;
    all_done := not exists (
      select 1 from jsonb_array_elements_text(instance.done_criteria) needed
      where not (done_list ? needed)
    );
    if all_done = instance.checked then
      update public.chore_instances set criteria_done = done_list where id = instance.id;
    else
      perform public.apply_checked(instance.id, all_done, done_list, today);
    end if;
  elsif action = 'move' then
    select * into instance from public.chore_instances
      where id = payload->>'instance_id' and child_id = me and status = 'open';
    if instance.id is null then
      raise exception 'oppgaven kan ikke flyttes';
    end if;
    -- Lås alle åpne oppgaver i uken i fast rekkefølge, og normaliser like sort_order ved flytting.
    perform 1 from public.chore_instances
      where period_id = instance.period_id and status = 'open'
      order by id for update;
    select * into instance from public.chore_instances
      where id = payload->>'instance_id' and child_id = me and status = 'open';
    if instance.id is null then
      raise exception 'oppgaven kan ikke flyttes';
    end if;
    with ordered as (
      select id, (row_number() over (order by sort_order asc, id asc) - 1)::int as pos
      from public.chore_instances
      where period_id = instance.period_id and status = 'open'
    ),
    target as (
      select a.id as cur_id, a.pos as cur_pos, b.id as nbr_id, b.pos as nbr_pos
      from ordered a
      join ordered b on b.pos = a.pos + case
        when (payload->>'direction')::int < 0 then -1
        when (payload->>'direction')::int > 0 then 1
        else 0
      end
      where a.id = instance.id
        and a.id <> b.id
    ),
    next_order as (
      select o.id,
        case
          when o.id = t.cur_id then t.nbr_pos
          when o.id = t.nbr_id then t.cur_pos
          else o.pos
        end as new_pos
      from ordered o
      join target t on true
    )
    update public.chore_instances i
      set sort_order = n.new_pos
      from next_order n
      where i.id = n.id and i.sort_order is distinct from n.new_pos;
  elsif action = 'pick' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    select * into chore from public.chores
      where id = payload->>'chore_id' and active and child_id = me;
    if period.id is null or chore.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    if period.paused then
      raise exception 'uken er på pause';
    end if;
    group_name := nullif(btrim(chore.choice_group), '');
    if chore.eget_omrade or group_name is null then
      raise exception 'oppgaven er ikke et valg';
    end if;
    select least(coalesce(min(choice_pick), 1), count(*)::int) into group_pick
    from public.chores
    where active and child_id = me and not eget_omrade and btrim(choice_group) = group_name;
    select count(*) into picked from public.chore_instances
      where period_id = period.id and choice_group = group_name and status <> 'missed';
    if picked >= group_pick then
      raise exception 'du kan ikke velge flere';
    end if;
    if exists (select 1 from public.chore_instances where period_id = period.id and chore_id = chore.id) then
      raise exception 'den er allerede valgt';
    end if;
    insert into public.chore_instances (
      id, period_id, child_id, chore_id, origin_period_id, shared, title, amount_kr, done_criteria, criteria_done,
      instructions, instruction_image, eget_omrade, choice_group, sort_order, status, checked
    ) values (
      'i-' || period.id || '-' || chore.id, period.id, me, chore.id, period.id, false, chore.title, chore.amount_kr,
      chore.done_criteria, '[]'::jsonb, chore.instructions, null, false, group_name,
      chore.position, 'open', false
    );
    update public.periods
      set picks = jsonb_set(
        coalesce(picks, '{}'::jsonb),
        array[group_name],
        coalesce(picks->group_name, '[]'::jsonb) || to_jsonb(chore.id),
        true
      )
      where id = period.id;
  elsif action = 'unpick' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    if period.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    delete from public.chore_instances
      where period_id = period.id
        and child_id = me
        and chore_id = payload->>'chore_id'
        and status = 'open'
        and checked = false
        and choice_group is not null;
    if not found then
      raise exception 'oppgaven kan ikke velges bort';
    end if;
    update public.periods p
      set picks = (
        select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
        from (
          select key, jsonb_agg(item) as value
          from jsonb_each(coalesce(p.picks, '{}'::jsonb)) groups(key, arr)
          cross join lateral jsonb_array_elements(groups.arr) item
          where item <> to_jsonb(payload->>'chore_id')
          group by key
        ) cleaned
      )
      where p.id = period.id and p.child_id = me;
  elsif action = 'submit_week' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    if period.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken kan ikke sendes inn';
    end if;
    if not exists (
      select 1 from public.chore_instances
      where period_id = period.id and status = 'open' and checked
    ) then
      raise exception 'huk av det du har gjort først';
    end if;
    if exists (
      select 1
      from public.chore_instances i
      cross join lateral jsonb_array_elements_text(i.done_criteria) needed
      where i.period_id = period.id and i.status = 'open' and i.checked
        and not (i.criteria_done ? needed)
    ) then
      raise exception 'sjekk alle punktene først';
    end if;
    update public.chore_instances
      set status = 'pending', submitted_on = today, review_note = null
      where period_id = period.id and status = 'open' and checked;
    -- Løpende godkjenning (1.69.0): uken forblir åpen til siste dag, så barnet kan sende inn underveis.
    -- Varsel til de voksne (fra 1.30.0). En takk eller en beskjed sendes aldri i et varsel.
    select name into n_name from public.children where id = me;
    select count(*) into n_count from public.chore_instances where period_id = period.id and status = 'pending';
    select count(*) into n_open from public.chore_instances where period_id = period.id and status = 'open';
    if exists (
      select 1 from public.chore_instances
      where period_id = period.id and mission_id is null and not one_off and status <> 'taken'
    ) and not exists (
      select 1 from public.chore_instances
      where period_id = period.id and status = 'open' and mission_id is null and not one_off
    ) and not exists (
      select 1 from jsonb_array_elements(coalesce(period.requirements->'groups', '[]'::jsonb)) g
      where jsonb_array_length(coalesce(period.picks->(g->>'name'), '[]'::jsonb)) < coalesce((g->>'pick')::int, 0)
    ) then
      update public.periods set requirements_frozen = true where id = period.id;
    end if;
    perform public.queue_parent_push(period.family_id,
      n_name || case when n_open > 0
        then ' har sendt inn ' || n_count || case when n_count = 1 then ' oppgave' else ' oppgaver' end
        else ' har sendt inn uken' end,
      n_count || case when n_count = 1 then ' oppgave venter' else ' oppgaver venter' end || ' på godkjenning.',
      'godkjenning');
  elsif action = 'set_duty' then
    if not exists (
      select 1 from public.duties
      where id = payload->>'duty_id' and active and (child_id is null or child_id = me)
        and family_id = public.child_family(me)
    ) then
      raise exception 'plikten finnes ikke';
    end if;
    if coalesce((payload->>'done')::boolean, false) then
      insert into public.duty_checks (id, duty_id, child_id, day, done)
      values (payload->>'duty_id' || '|' || me || '|' || today::text, payload->>'duty_id', me, today, true)
      on conflict (id) do update set done = true;
    else
      delete from public.duty_checks
        where duty_id = payload->>'duty_id' and child_id = me and day = today;
    end if;
  elsif action = 'propose_mission' then
    m_title := btrim(coalesce(payload->>'title', ''));
    m_problem := btrim(coalesce(payload->>'problem', ''));
    m_solution := btrim(coalesce(payload->>'solution', ''));
    if m_title = '' then
      raise exception 'skriv hva du vil fikse';
    end if;
    if char_length(m_title) > 80 then
      raise exception 'navnet kan ha 80 tegn';
    end if;
    if m_solution = '' then
      raise exception 'skriv hvordan du vil løse det';
    end if;
    if char_length(m_problem) > 500 or char_length(m_solution) > 500 then
      raise exception 'problemet og løsningen kan ha 500 tegn hver';
    end if;
    if coalesce(payload->>'price_kr', '') !~ '^[0-9]{1,5}$' then
      raise exception 'skriv prisen som et helt tall, for eksempel 50';
    end if;
    m_price := (payload->>'price_kr')::int;
    if m_price < 1 or m_price > 10000 then
      raise exception 'skriv prisen som et helt tall, for eksempel 50';
    end if;
    -- Lås barnet, så to anbud samtidig ikke går forbi grensen.
    perform 1 from public.children where id = me for update;
    if (select count(*) from public.missions where child_id = me and status in ('proposed', 'countered')) >= 5 then
      raise exception 'du har allerede 5 forslag som venter på svar';
    end if;
    -- Mot misbruk: et barn som trekker og sender på nytt, kan ikke fylle databasen.
    if (select count(*) from public.missions where child_id = me and created_at > now() - interval '1 day') >= 20 then
      raise exception 'du har sendt 20 forslag det siste døgnet. Prøv igjen i morgen';
    end if;
    insert into public.missions (id, child_id, title, problem, solution, price_kr)
    values ('m-' || replace(gen_random_uuid()::text, '-', ''), me, m_title, m_problem, m_solution, m_price);
    select name into n_name from public.children where id = me;
    perform public.queue_parent_push(public.child_family(me), 'Nytt anbud fra ' || n_name,
      m_title || ': ' || public.push_kr(m_price) || '. Svar under Godkjenn.', 'godkjenning');
  elsif action = 'withdraw_mission' then
    update public.missions
      set status = 'withdrawn', decided_at = now()
      where id = payload->>'mission_id' and child_id = me and status in ('proposed', 'countered');
    if not found then
      raise exception 'forslaget kan ikke trekkes tilbake';
    end if;
  elsif action = 'answer_offer' then
    select * into mission from public.missions
      where id = payload->>'mission_id' and child_id = me and status = 'countered'
      for update;
    if mission.id is null then
      raise exception 'det er ingen ny pris å svare på';
    end if;
    if coalesce((payload->>'accept')::boolean, false) then
      update public.missions
        set status = 'accepted', amount_kr = offer_kr, decided_at = now()
        where id = mission.id;
      select * into period from public.periods
        where child_id = me and start_date <= today and end_date >= today and not closed and not paused;
      if period.id is not null then
        perform public.place_missions(me, period.id);
      end if;
    else
      update public.missions set status = 'withdrawn', decided_at = now() where id = mission.id;
    end if;
    select name into n_name from public.children where id = me;
    if coalesce((payload->>'accept')::boolean, false) then
      perform public.queue_parent_push(public.child_family(me), n_name || ' sa ja til motbudet',
        mission.title || ': ' || public.push_kr(mission.offer_kr) || '.', 'godkjenning');
    else
      perform public.queue_parent_push(public.child_family(me), n_name || ' sa nei takk til motbudet',
        mission.title || '. Anbudet er trukket.', 'godkjenning');
    end if;
  elsif action = 'set_goal' then
    -- Lager et sparemål, eller endrer navnet, beløpet og eventuelt allerede spart beløp på målet barnet har.
    -- started_at endres ikke.
    g_title := btrim(coalesce(payload->>'title', ''));
    if g_title = '' then
      raise exception 'skriv hva du sparer til';
    end if;
    if char_length(g_title) > 40 then
      raise exception 'navnet på målet kan ha 40 tegn';
    end if;
    if coalesce(payload->>'target_kr', '') !~ '^[0-9]{1,6}$' then
      raise exception 'skriv beløpet som et helt tall fra 1 til 50 000, for eksempel 500';
    end if;
    g_target := (payload->>'target_kr')::int;
    if g_target < 1 or g_target > 50000 then
      raise exception 'skriv beløpet som et helt tall fra 1 til 50 000, for eksempel 500';
    end if;
    g_has_start := payload ? 'start_kr';
    if g_has_start and nullif(btrim(coalesce(payload->>'start_kr', '')), '') is not null then
      if btrim(payload->>'start_kr') !~ '^[0-9]{1,6}$' then
        raise exception 'skriv det du har spart som et helt tall fra 0 til 50 000';
      end if;
      g_start := btrim(payload->>'start_kr')::int;
      if g_start < 0 or g_start > 50000 then
        raise exception 'skriv det du har spart som et helt tall fra 0 til 50 000';
      end if;
    else
      g_start := 0;
    end if;
    -- Lås barnet, så to forsøk samtidig ikke lager to mål.
    perform 1 from public.children where id = me for update;
    update public.goals
      set title = g_title,
          target_kr = g_target,
          start_kr = case when g_has_start then g_start else start_kr end
      where child_id = me and ended_at is null;
    if not found then
      -- Mot misbruk: et nytt mål i ett kan ikke fylle databasen.
      if (select count(*) from public.goals where child_id = me and started_at > now() - interval '1 day') >= 20 then
        raise exception 'du har laget 20 sparemål det siste døgnet. Prøv igjen i morgen';
      end if;
      insert into public.goals (id, family_id, child_id, title, target_kr, start_kr)
        select 'g-' || replace(gen_random_uuid()::text, '-', ''), c.family_id, me, g_title, g_target, g_start
        from public.children c where c.id = me;
    end if;
  elsif action = 'end_goal' then
    update public.goals set ended_at = now() where child_id = me and ended_at is null;
    if not found then
      raise exception 'du har ikke noe sparemål';
    end if;
  else
    raise exception 'ukjent handling';
  end if;
end;
$$;

-- Hvem som betaler uken, med de samme reglene som payerFor i js/logic.js (fra 1.19.0, PAY-01).
-- Endres regelen der, må den endres her. Ukens valg (payer_override) går foran barnets betaler.
-- «alternate_x» går på rundgang blant de voksne i rekkefølge, med x først. En voksen som ikke finnes
-- lenger, blir den første.
-- Frys den gamle rekkefølgen én gang, også ved migrering fra ett barn.
-- Startpunkt og periodeindeks beholdes. Ikke rør uker eller utbetalinger.
update public.children c set payer_ids = a.ids
from (select family_id, array_agg(id order by position, id collate "C") as ids
      from public.adults group by family_id) a
where c.family_id = a.family_id and c.payer_ids is null and left(c.payer_mode,10) = 'alternate_';

create or replace function public.guard_payer_ids()
returns trigger language plpgsql set search_path = public as $$
begin
  if left(new.payer_mode, 10) <> 'alternate_' then
    -- En gammel standard på nye barn kan fortsatt peke på nils. Nye valg må finnes.
    if (tg_op = 'UPDATE' or new.payer_mode <> 'nils')
        and not exists (select 1 from public.adults where family_id = new.family_id and id = new.payer_mode) then
      raise exception 'Velg en betaler fra familien.';
    end if;
    new.payer_ids := null;
    return new;
  end if;
  if new.payer_ids is null then
    if tg_op = 'UPDATE' and old.payer_ids is not null then
      new.payer_ids := old.payer_ids;
    else
      select array_agg(id order by position, id collate "C") into new.payer_ids
        from public.adults where family_id = new.family_id;
    end if;
  end if;
  if new.payer_ids is null or cardinality(new.payer_ids) not between 1 and 6
      or array_ndims(new.payer_ids) <> 1 or array_lower(new.payer_ids,1) <> 1
      or not (substr(new.payer_mode, 11) = any(new.payer_ids))
      or cardinality(new.payer_ids) <> (select count(*) from public.adults
        where family_id = new.family_id and id = any(new.payer_ids)) then
    raise exception 'Velg betalere fra familien og hvem som starter.';
  end if;
  return new;
end $$;
revoke execute on function public.guard_payer_ids() from public, anon, authenticated;
drop trigger if exists guard_payer_ids on public.children;
create trigger guard_payer_ids before insert or update of payer_mode, payer_ids
  on public.children for each row execute function public.guard_payer_ids();

create or replace function public.payer_for(per public.periods, kid public.children)
returns text
language plpgsql
stable
set search_path = public
as $$
declare
  ids text[];
  n int;
  mode text := coalesce(kid.payer_mode, '');
  start text;
  first int;
begin
  select coalesce(array_agg(id order by position, id collate "C"), '{}') into ids
    from public.adults where family_id = per.family_id;
  n := cardinality(ids);
  if coalesce(per.payer_override, '') <> '' and (n = 0 or per.payer_override = any(ids)) then
    return per.payer_override;
  end if;
  if mode like 'alternate\_%' then
    start := substr(mode, char_length('alternate_') + 1);
    -- Ukens overstyring kan også være en annen forelder enn de faste.
    if kid.payer_ids is not null then
      ids := kid.payer_ids;
      n := cardinality(ids);
    end if;
    if n < 2 then
      return coalesce(ids[1], start);
    end if;
    first := coalesce(array_position(ids, start), 1) - 1;
    return ids[((first + coalesce(per.period_index, 0)) % n) + 1];
  end if;
  if mode <> '' and (n = 0 or mode = any(ids)) then
    return mode;
  end if;
  return coalesce(ids[1], 'nils');
end;
$$;

-- Forelderen godkjenner uken i én transaksjon: oppgavene, bonusen, uken og utbetalingen lagres
-- sammen eller ikke i det hele tatt. Reglene er de samme som i approvePending i js/logic.js.
-- p_ids er oppgavene forelderen så. Har barnet sendt inn mer, eller er noe sendt tilbake imens,
-- stopper funksjonen, så forelderen ikke godkjenner noe annet enn det skjermen viste.
-- Beløpene regnes ut her. Stemmer de ikke med det appen viste, stopper funksjonen også.
create or replace function public.approve_week(p_payout jsonb, p_ids text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  per public.periods%rowtype;
  kid public.children%rowtype;
  existing public.payouts%rowtype;
  waiting text[];
  wanted text[];
  chore_sum int;
  approved_count int;
  bonus int := 0;
  who text := p_payout->>'payer';
  note text := nullif(btrim(coalesce(p_payout->>'thanks', '')), '');
  lines jsonb := p_payout->'detail';
  pay_id text;
  prefix text;
  changed int;
  has_open boolean;
begin
  select * into per from public.periods where id = p_payout->>'period_id' for update;
  if not found or not public.is_parent(per.family_id) then
    raise exception 'bare en forelder kan godkjenne uken';
  end if;

  select coalesce(array_agg(id order by id), '{}'), coalesce(sum(amount_kr), 0)::int into waiting, chore_sum
    from public.chore_instances where period_id = per.id and status = 'pending';
  if cardinality(waiting) = 0 then
    raise exception 'ingenting venter';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into wanted from unnest(coalesce(p_ids, '{}')) x;
  if waiting is distinct from wanted then
    raise exception 'uken er endret siden du åpnet den. Se over og godkjenn på nytt';
  end if;

  -- Samme lås som send_back: uken over. Ble en oppgave endret etter at listen ble lest, stopper
  -- godkjenningen i stedet for å godkjenne noe som ikke venter lenger (FUGL-02).
  perform set_config('fugl.review', per.id, true);
  update public.chore_instances set status = 'approved', review_note = null
    where id = any(waiting) and status = 'pending';
  get diagnostics changed = row_count;
  if changed <> cardinality(waiting) then
    raise exception 'uken er endret siden du åpnet den. Se over og godkjenn på nytt';
  end if;
  perform set_config('fugl.review', '', true);

  -- Bonusen gis én gang per uke, når nok oppgaver er godkjent (bonusFor).
  select count(*) into approved_count from public.chore_instances where period_id = per.id and status = 'approved';
  -- Låst, så betaleren ikke byttes mens godkjenningen lagres.
  select * into kid from public.children where id = per.child_id for share;
  if not per.bonus_awarded and kid.bonus_chores > 0 and kid.bonus_amount > 0 and approved_count >= kid.bonus_chores then
    bonus := kid.bonus_amount;
  end if;
  if (p_payout->>'chore_kr') is distinct from chore_sum::text
    or (p_payout->>'bonus_kr') is distinct from bonus::text
    or (p_payout->>'amount_kr') is distinct from (chore_sum + bonus)::text then
    raise exception 'beløpet er endret siden du åpnet uken. Se over og godkjenn på nytt';
  end if;
  if exists (select 1 from public.adults where family_id = per.family_id)
    and not exists (select 1 from public.adults where family_id = per.family_id and id = who) then
    raise exception 'den som skal betale, finnes ikke i familien';
  end if;
  -- Har en annen forelder byttet betaler imens, er skjermen gammel. Ellers fikk den gamle betaleren
  -- utbetalingen og påminnelsen (PAY-01).
  if who is distinct from public.payer_for(per, kid) then
    raise exception 'den som skal betale, er endret siden du åpnet uken. Se over og godkjenn på nytt';
  end if;
  if jsonb_typeof(lines) is distinct from 'array' then
    lines := '[]'::jsonb;
  end if;

  update public.periods
    set bonus_awarded = bonus_awarded or bonus > 0, feedback = null
    where id = per.id;

  -- Løpende godkjenning (1.69.0): samle flere godkjenninger i samme uke og for samme betaler
  -- i én ubetalt utbetaling. Er forrige utbetaling alt markert som betalt, lages en ny rad.
  select * into existing from public.payouts
    where period_id = per.id and payer = who and not paid
    order by created_at desc, id desc
    limit 1
    for update;
  if found then
    update public.payouts
      set chore_kr = chore_kr + chore_sum,
          bonus_kr = bonus_kr + bonus,
          amount_kr = amount_kr + chore_sum + bonus,
          detail = coalesce(detail, '[]'::jsonb) || lines,
          created_at = now(),
          thanks = coalesce(left(note, 200), thanks)
      where id = existing.id;
  else
    -- Unngå at kollisjon på id sletter utbetalingen i stillhet (fra 1.62.0). Mangler id, lages den her.
    -- Finnes en gyldig id fra før i samme uke, legges det på et unikt suffiks. Ugyldig id avvises fortsatt
    -- av guard_family, og uten on conflict do nothing rulles hele godkjenningen tilbake hvis innsetting feiler.
    prefix := 'pay-' || per.id || '-';
    pay_id := nullif(btrim(coalesce(p_payout->>'id', '')), '');
    if pay_id is null then
      pay_id := prefix || substr(md5(gen_random_uuid()::text), 1, 8);
    elsif left(pay_id, char_length(prefix)) = prefix
      and exists (select 1 from public.payouts where id = pay_id) then
      pay_id := prefix || substr(md5(gen_random_uuid()::text), 1, 8);
    end if;

    insert into public.payouts (
      id, family_id, period_id, child_id, amount_kr, bonus_kr, chore_kr, payer, detail, paid, paid_at, created_at, thanks
    ) values (
      pay_id, per.family_id, per.id, per.child_id, chore_sum + bonus, bonus, chore_sum, who, lines,
      false, null, now(), left(note, 200)
    );
  end if;
  select exists (select 1 from public.chore_instances where period_id = per.id and status = 'open') into has_open;
  -- Varsel til barnet (fra 1.31.0). Takken står aldri i varselet, bare at den finnes. Barnet ser den i appen.
  perform public.queue_child_push(per.child_id,
    case when has_open then
      case when cardinality(waiting) = 1 then 'Oppgave godkjent' else 'Oppgaver godkjent' end
    else 'Uken er godkjent' end,
    'Så fint! Du fikk ' || public.push_kr(chore_sum + bonus) || '.'
      || case when note is not null then ' Åpne appen, du har fått en hilsen.' else '' end,
    'oppgaver');
end;
$$;

-- Send tilbake (fra 1.13.0, FUGL-02). En forelder sender én eller flere oppgaver som venter, tilbake
-- med en beskjed. Samme lås på uken som approve_week, så en godkjenning og en tilbakesending fra to
-- telefoner aldri blandes: den som kommer sist, ser at uken er endret, og ingenting lagres.
-- Er uken ikke over, blir oppgaven åpen igjen, og barnet kan rette og sende inn på nytt. Er den over,
-- blir oppgaven «Ikke gjort» og gir ingen penger. sendBack i js/logic.js har de samme reglene.
-- Returnerer {"missed": true} når uken er over.
create or replace function public.send_back(p_period text, p_ids text[], p_note text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  per public.periods%rowtype;
  wanted text[];
  note text := btrim(coalesce(p_note, ''));
  over boolean;
  changed int;
  names text;
  many boolean;
begin
  select * into per from public.periods where id = p_period for update;
  if not found or not public.is_parent(per.family_id) then
    raise exception 'bare en forelder kan sende tilbake';
  end if;
  if note = '' then
    raise exception 'skriv én konkret beskjed';
  end if;
  if char_length(note) > 2000 then
    raise exception 'beskjeden kan ha høyst 2000 tegn';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into wanted from unnest(coalesce(p_ids, '{}')) x;
  if cardinality(wanted) = 0 then
    raise exception 'velg oppgaven som må gjøres på nytt';
  end if;
  -- Alle oppgavene må være i uken og fortsatt vente. Er en godkjent, sendt tilbake eller endret
  -- av en annen, er skjermen gammel.
  if (select count(*) from public.chore_instances where period_id = per.id and id = any(wanted) and status = 'pending')
      <> cardinality(wanted) then
    raise exception 'uken er endret siden du åpnet den. Se over og prøv på nytt';
  end if;

  over := per.end_date < (now() at time zone 'Europe/Oslo')::date;
  perform set_config('fugl.review', per.id, true);
  update public.chore_instances
    set status = case when over then 'missed' else 'open' end,
        checked = false, criteria_done = '[]'::jsonb, submitted_on = null, review_note = note
    where id = any(wanted) and period_id = per.id and status = 'pending';
  get diagnostics changed = row_count;
  if changed <> cardinality(wanted) then
    raise exception 'uken er endret siden du åpnet den. Se over og prøv på nytt';
  end if;
  update public.periods set feedback = note, closed = over where id = per.id;
  perform set_config('fugl.review', '', true);
  -- Varsel til barnet (fra 1.31.0). Beskjeden står aldri i varselet. Barnet leser den i appen.
  select string_agg(distinct title, ', ' order by title), count(*) > 1 into names, many
    from public.chore_instances where id = any(wanted);
  perform public.queue_child_push(per.child_id,
    case
      when over and many then 'Oppgavene ble ikke godkjent'
      when over then 'Oppgaven ble ikke godkjent'
      when many then 'Se på oppgavene igjen'
      else 'Se på oppgaven igjen'
    end,
    'Gjelder: ' || names || '.'
      || case when over then ' Uken er over, så det gir ingen penger.' else ' Les beskjeden i appen, rett det og send inn på nytt.' end,
    'oppgaver');
  return jsonb_build_object('missed', over);
end;
$$;

-- Engangsoppgave fra forelder for denne uken (1.70.0). Legges direkte inn i åpne uker som
-- chore_instances med one_off = true, uten å lagres i public.chores (gjentar seg aldri neste uke).
-- Når p_child er null, legges den ut felles til alle barn i familien med åpen, ikke-pauset uke nå.
create or replace function public.add_one_off_chore(
  p_family text,
  p_child text,
  p_title text,
  p_amount_kr int,
  p_instructions text default '',
  p_criteria jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  clean_title text := btrim(coalesce(p_title, ''));
  clean_instructions text := btrim(coalesce(p_instructions, ''));
  clean_criteria jsonb := '[]'::jsonb;
  target_child public.children%rowtype;
  per record;
  target_periods text[] := '{}';
  target_children text[] := '{}';
  target_count int := 0;
  is_shared boolean := false;
  new_chore_id text;
  i int;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan legge ut ekstrajobber';
  end if;
  if clean_title = '' then
    raise exception 'oppgaven trenger et navn';
  end if;
  if char_length(clean_title) > 80 then
    raise exception 'navnet kan ha 80 tegn';
  end if;
  if p_amount_kr is null or p_amount_kr < 0 or p_amount_kr > 10000 then
    raise exception 'skriv inn beløpet i hele kroner fra 0 til 10 000';
  end if;
  if char_length(clean_instructions) > 2000 then
    raise exception 'forklaringen kan ha 2000 tegn';
  end if;
  if p_criteria is not null and jsonb_typeof(p_criteria) <> 'array' then
    raise exception 'ugyldig sjekkliste';
  end if;
  if p_criteria is not null and jsonb_typeof(p_criteria) = 'array' then
    if exists (
      select 1 from jsonb_array_elements_text(p_criteria) v
      where char_length(btrim(v)) > 120
    ) then
      raise exception 'hvert punkt kan ha 120 tegn';
    end if;
    select coalesce(jsonb_agg(item), '[]'::jsonb) into clean_criteria
    from (
      select btrim(v) as item
      from jsonb_array_elements_text(p_criteria) with ordinality as t(v, ord)
      where btrim(v) <> ''
      order by ord
      limit 8
    ) cleaned;
  end if;

  if nullif(btrim(coalesce(p_child, '')), '') is not null then
    select * into target_child from public.children where id = p_child and family_id = p_family;
    if not found then
      raise exception 'fant ikke barnet';
    end if;
  end if;

  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  for per in
    select p.id as period_id, p.child_id
    from public.periods p
    join public.children c on c.id = p.child_id and c.family_id = p.family_id
    where p.family_id = p_family
      and (target_child.id is null or p.child_id = target_child.id)
      and p.start_date <= today and p.end_date >= today
      and not p.closed and not p.paused
    order by c.position, c.id
    for update of p
  loop
    target_periods := array_append(target_periods, per.period_id);
    target_children := array_append(target_children, per.child_id);
  end loop;

  target_count := coalesce(cardinality(target_periods), 0);
  if target_count = 0 then
    if target_child.id is not null then
      raise exception '% har ingen åpen uke akkurat nå', target_child.name;
    end if;
    raise exception 'ingen barn har åpen uke akkurat nå';
  end if;

  -- Mot misbruk: høyst 30 ekstrajobber per familie i åpne uker samtidig.
  if (
    select count(distinct i.chore_id)
    from public.chore_instances i
    join public.periods p on p.id = i.period_id
    where i.family_id = p_family and i.one_off and not p.closed and p.end_date >= today
  ) >= 30 then
    raise exception 'familien kan ha høyst 30 ekstrajobber i åpne uker samtidig';
  end if;

  is_shared := target_child.id is null and target_count > 1;
  new_chore_id := 'e-' || substr(md5(gen_random_uuid()::text), 1, 10);

  for i in 1..target_count loop
    insert into public.chore_instances (
      id, family_id, period_id, child_id, chore_id, mission_id, origin_period_id,
      shared, taken_by, title, amount_kr, done_criteria, criteria_done,
      instructions, instruction_image, eget_omrade, choice_group, one_off,
      sort_order, status, checked
    ) values (
      'i-' || target_periods[i] || '-' || new_chore_id,
      p_family, target_periods[i], target_children[i], new_chore_id, null, target_periods[i],
      is_shared, null, clean_title, p_amount_kr, clean_criteria, '[]'::jsonb,
      clean_instructions, null, false, null, true,
      1000, 'open', false
    );
    perform public.queue_child_push(
      target_children[i],
      case when is_shared then 'Ny felles ekstrajobb' else 'Ny ekstrajobb denne uken' end,
      clean_title || ': ' || public.push_kr(p_amount_kr) || '.'
        || case when is_shared then ' Førstemann tar den!' else ' Den ligger i listen din nå.' end,
      'oppgaver'
    );
  end loop;

  return jsonb_build_object('chore_id', new_chore_id, 'count', target_count, 'shared', is_shared);
end;
$$;

-- Fjerner en engangsoppgave fra åpne uker før den er sendt inn eller godkjent.
create or replace function public.delete_one_off_chore(p_family text, p_chore_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  total int;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan fjerne ekstrajobber';
  end if;
  if nullif(btrim(coalesce(p_chore_id, '')), '') is null then
    raise exception 'fant ikke ekstrajobben';
  end if;
  perform 1 from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id
    order by id
    for update;
  select count(*) into total from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id;
  if total = 0 then
    raise exception 'fant ikke ekstrajobben';
  end if;
  if exists (
    select 1 from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id
      and status in ('pending', 'approved')
  ) then
    raise exception 'ekstrajobben er allerede sendt inn eller godkjent';
  end if;
  delete from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id;
end;
$$;

-- Spontan påskjønnelse («Gi en bonus», 1.73.0): en forelder gir en engangsbonus direkte til utbetaling
-- uten at barnet trenger å krysse av en oppgave. Slår seg inn i eksisterende ubetalt utbetaling for samme
-- barn, uke og betaler, eller oppretter en ny utbetaling. Sender varsel til barnet (aldri hilsen-teksten).
create or replace function public.give_bonus(
  p_family text,
  p_child text,
  p_reason text,
  p_amount_kr int,
  p_payer text default null,
  p_thanks text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  clean_reason text := btrim(coalesce(p_reason, ''));
  clean_thanks text := nullif(btrim(coalesce(p_thanks, '')), '');
  kid public.children%rowtype;
  per public.periods%rowtype;
  has_period boolean := false;
  target_period_id text;
  who text;
  existing public.payouts%rowtype;
  pay_id text;
  detail_line jsonb;
  merged boolean := false;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan gi bonus';
  end if;
  if clean_reason = '' then
    raise exception 'skriv kort hva bonusen er for';
  end if;
  if char_length(clean_reason) > 80 then
    raise exception 'begrunnelsen kan ha 80 tegn';
  end if;
  if p_amount_kr is null or p_amount_kr < 1 or p_amount_kr > 10000 then
    raise exception 'skriv beløpet som et helt tall fra 1 til 10 000';
  end if;
  if clean_thanks is not null and char_length(clean_thanks) > 200 then
    clean_thanks := left(clean_thanks, 200);
  end if;

  select * into kid from public.children where id = p_child and family_id = p_family for share;
  if not found then
    raise exception 'fant ikke barnet';
  end if;

  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  -- Finn barnets pågående uke, eller siste uke som har startet. Har barnet aldri hatt en uke, brukes en egen bonus-id.
  select * into per from public.periods
    where family_id = p_family and child_id = kid.id and start_date <= today and end_date >= today
    order by start_date desc, id desc
    limit 1
    for update;
  if found then
    has_period := true;
  else
    select * into per from public.periods
      where family_id = p_family and child_id = kid.id and start_date <= today
      order by start_date desc, id desc
      limit 1
      for update;
    if found then
      has_period := true;
    end if;
  end if;

  target_period_id := case when has_period then per.id else 'bonus-' || kid.id || '_' || today::text end;

  who := nullif(btrim(coalesce(p_payer, '')), '');
  if who is null then
    if has_period then
      who := public.payer_for(per, kid);
    else
      select id into who from public.adults where family_id = p_family order by position, id collate "C" limit 1;
      who := coalesce(who, 'nils');
    end if;
  end if;
  if exists (select 1 from public.adults where family_id = p_family)
    and not exists (select 1 from public.adults where family_id = p_family and id = who) then
    raise exception 'den som skal betale, finnes ikke i familien';
  end if;

  detail_line := jsonb_build_array(jsonb_build_object('title', clean_reason, 'amountKr', p_amount_kr, 'bonus', true));

  select * into existing from public.payouts
    where family_id = p_family and period_id = target_period_id and child_id = kid.id and payer = who and not paid
    order by created_at desc, id desc
    limit 1
    for update;
  if found then
    update public.payouts
      set bonus_kr = bonus_kr + p_amount_kr,
          amount_kr = amount_kr + p_amount_kr,
          detail = coalesce(detail, '[]'::jsonb) || detail_line,
          created_at = now(),
          thanks = coalesce(clean_thanks, thanks)
      where id = existing.id;
    pay_id := existing.id;
    merged := true;
  else
    pay_id := 'pay-' || target_period_id || '-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.payouts (
      id, family_id, period_id, child_id, amount_kr, bonus_kr, chore_kr, payer, detail, paid, paid_at, created_at, thanks
    ) values (
      pay_id, p_family, target_period_id, kid.id, p_amount_kr, p_amount_kr, 0, who, detail_line,
      false, null, now(), clean_thanks
    );
  end if;

  -- Varsel til barnet (aldri hilsen-teksten i push).
  perform public.queue_child_push(kid.id,
    'Du fikk en bonus!',
    'Så fint! Du fikk ' || public.push_kr(p_amount_kr) || ' i bonus.'
      || case when clean_thanks is not null then ' Åpne appen, du har fått en hilsen.' else '' end,
    'meg');

  return jsonb_build_object('id', pay_id, 'period_id', target_period_id, 'payer', who, 'merged', merged);
end;
$$;

-- En forelder svarer på et anbud, men endrer det ikke. Svaret må passe til det barnet ser nå:
-- har barnet trukket anbudet eller svart på et motbud, blir et svar fra en gammel skjerm avvist.
create or replace function public.guard_mission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null then
    return new;
  end if;
  if not public.is_parent(new.family_id) then
    raise exception 'bare en forelder kan svare på et anbud';
  end if;
  if tg_op = 'INSERT' then
    -- Lagringen bruker upsert. Finnes anbudet, blir det en oppdatering, og den sjekkes under.
    if exists (select 1 from public.missions where id = new.id) then
      return new;
    end if;
    raise exception 'et anbud kommer fra barnet';
  end if;
  new.child_id := old.child_id;
  new.title := old.title;
  new.problem := old.problem;
  new.solution := old.solution;
  new.price_kr := old.price_kr;
  new.created_at := old.created_at;
  if new.status = old.status then
    new.offer_kr := old.offer_kr;
    new.amount_kr := old.amount_kr;
    new.parent_note := old.parent_note;
    new.decided_at := old.decided_at;
    if old.status <> 'accepted' then
      new.instance_id := old.instance_id;
    end if;
    return new;
  end if;
  if old.status = 'proposed' and new.status = 'accepted' then
    new.amount_kr := old.price_kr;
    new.offer_kr := null;
  elsif old.status = 'proposed' and new.status = 'countered' then
    if new.offer_kr is null or new.offer_kr = old.price_kr then
      raise exception 'motbudet må være et annet beløp enn prisen';
    end if;
    new.amount_kr := null;
    new.instance_id := null;
  elsif old.status = 'proposed' and new.status = 'rejected' then
    if nullif(btrim(coalesce(new.parent_note, '')), '') is null then
      raise exception 'skriv en kort beskjed om hvorfor';
    end if;
    new.instance_id := null;
  elsif old.status = 'accepted' and new.status = 'rejected' then
    -- Avlys: bare så lenge oppdraget ikke er sendt inn. Den åpne oppgaven forsvinner.
    if exists (select 1 from public.chore_instances where mission_id = old.id and status <> 'open') then
      raise exception 'oppdraget er allerede sendt inn eller stengt';
    end if;
    delete from public.chore_instances where mission_id = old.id and status = 'open';
    new.instance_id := null;
  else
    raise exception 'anbudet er endret. Last inn siden på nytt';
  end if;
  if new.decided_at is null then
    new.decided_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists guard_mission on public.missions;
create trigger guard_mission
  before insert or update on public.missions
  for each row execute function public.guard_mission();

-- Varsel til barnet når en forelder svarer på et anbud eller avlyser det (fra 1.31.0). guard_mission har
-- allerede sjekket svaret. Det barnet gjør selv (child_action, fugl.trusted), gir ikke barnet et varsel.
-- Beskjeden fra forelderen står aldri i varselet. Barnet leser den under Ekstra.
create or replace function public.queue_mission_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null or new.status = old.status then
    return null;
  end if;
  if old.status = 'proposed' and new.status = 'accepted' then
    perform public.queue_child_push(new.child_id, 'Du fikk ja til den ekstra oppgaven',
      new.title || ': ' || public.push_kr(new.amount_kr) || '. '
        || case when new.instance_id is not null then 'Den ligger i listen din nå.' else 'Den kommer i listen din neste uke.' end,
      'oppdrag');
  elsif old.status = 'proposed' and new.status = 'countered' then
    perform public.queue_child_push(new.child_id, 'Ny pris på den ekstra oppgaven din',
      new.title || ': ' || public.push_kr(new.offer_kr) || ' i stedet for ' || public.push_kr(new.price_kr) || '. Svar under Ekstra.',
      'oppdrag');
  elsif old.status = 'proposed' and new.status = 'rejected' then
    perform public.queue_child_push(new.child_id, 'Du fikk nei til den ekstra oppgaven',
      new.title || '. Les hvorfor under Ekstra.', 'oppdrag');
  elsif old.status = 'accepted' and new.status = 'rejected' then
    perform public.queue_child_push(new.child_id, 'Den ekstra oppgaven er avlyst', new.title || '.', 'oppdrag');
  end if;
  return null;
end;
$$;

drop trigger if exists push_mission_answer on public.missions;
create trigger push_mission_answer
  after update on public.missions
  for each row when (old.status is distinct from new.status) execute function public.queue_mission_push();

-- Opprett familie (fra 1.10.0). Den som er logget inn med en bekreftet e-post, lager en ny familie
-- med seg selv som forelder og voksen, og med det første barnet. Bare når app_settings.open_families
-- er på. Høyst 3 familier per konto, og høyst 30 nye familier i timen til sammen, mot misbruk.
-- Barnet får en uke fra i dag og hver uke etter, med den nye voksne som betaler. Familien har ingen
-- oppgaver ennå. Returnerer id-en til familien.
create or replace function public.create_family(p_name text, p_adult text, p_child text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_email text;
  confirmed timestamptz;
  fam text := 'f-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  adult_id text := 'v-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  kid text := 'b-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  f_name text := btrim(coalesce(p_name, ''));
  a_name text := btrim(coalesce(p_adult, ''));
  c_name text := btrim(coalesce(p_child, ''));
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  if not coalesce((select open_families from public.app_settings where id), false) then
    raise exception 'appen tar ikke imot nye familier ennå';
  end if;
  select lower(email), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if coalesce(user_email, '') = '' or confirmed is null then
    raise exception 'logg inn med en bekreftet e-post for å opprette en familie';
  end if;
  if f_name = '' then
    raise exception 'skriv navnet på familien';
  end if;
  if char_length(f_name) > 60 then
    raise exception 'navnet på familien kan ha 60 tegn';
  end if;
  if a_name = '' then
    raise exception 'skriv navnet ditt';
  end if;
  if char_length(a_name) > 40 then
    raise exception 'navnet ditt kan ha 40 tegn';
  end if;
  if c_name = '' then
    raise exception 'skriv navnet på barnet';
  end if;
  if char_length(c_name) > 40 then
    raise exception 'navnet på barnet kan ha 40 tegn';
  end if;
  perform pg_advisory_xact_lock(hashtext('fugl-ny-familie|' || uid::text));
  if (select count(*) from public.families where created_by = uid) >= 3 then
    raise exception 'du kan opprette høyst 3 familier';
  end if;
  perform pg_advisory_xact_lock(hashtext('fugl-ny-familie'));
  if (select count(*) from public.families where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'mange nye familier akkurat nå. Prøv igjen om en time';
  end if;

  insert into public.families (id, name, created_by) values (fam, f_name, uid);
  insert into public.adults (family_id, id, name, position, account_ref)
    values (fam, adult_id, a_name, 0, 'email:' || lower(user_email));
  insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, payer_mode)
    values (kid, fam, c_name, 0, (now() at time zone 'Europe/Oslo')::date, 7, 6, adult_id);
  insert into public.allowed_emails (family_id, email, role, display_name) values (fam, user_email, 'parent', a_name);
  insert into public.members (user_id, family_id, email, role, display_name, via)
    values (uid, fam, user_email, 'parent', a_name, 'email');
  return fam;
end;
$$;

-- Koden lagres bare som hash. Små bokstaver, mellomrom og bindestrek tåles, og O, I og L leses som 0, 1 og 1.
create or replace function public.normalize_code(p_code text)
returns text
language sql
immutable
set search_path = public
as $$
  select translate(upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')), 'OIL', '011')
$$;

create or replace function public.code_hash(p_code text)
returns text
language sql
immutable
set search_path = public
as $$
  select encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
$$;

-- En forelder lager en kode for et barn i familien eller for en forelder. Koden har 10 tegn fra 32
-- (50 biter tilfeldighet) og kan brukes én gang. Høyst 20 koder per familie i døgnet. En kode for et barn
-- gjelder i 15 minutter. En kode for en voksen gir full tilgang til familien, og gjelder fra 1.15.0 bare
-- i 5 minutter (SEC-11).
create or replace function public.create_join_code(p_family text, p_role text, p_child text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  raw bytea := uuid_send(gen_random_uuid());
  alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  code text := '';
  pos int;
  until timestamptz;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan lage en kode';
  end if;
  until := now() + case when p_role = 'parent' then interval '5 minutes' else interval '15 minutes' end;
  if p_role is null or p_role not in ('parent', 'child') then
    raise exception 'velg hvem koden er for';
  end if;
  if p_role = 'child' and (p_child is null or public.child_family(p_child) is distinct from p_family) then
    raise exception 'velg barnet koden er for';
  end if;
  if p_role = 'parent' then
    p_child := null;
  end if;
  perform pg_advisory_xact_lock(hashtext('fugl-kode|' || p_family));
  -- Koder som gikk ut for mer enn et døgn siden, trengs ikke lenger. Ryddes for alle familiene.
  delete from public.join_codes where expires_at < now() - interval '1 day';
  if (select count(*) from public.join_codes where family_id = p_family and created_at > now() - interval '1 day') >= 20 then
    raise exception 'familien har laget 20 koder det siste døgnet. Prøv igjen i morgen';
  end if;
  -- Byte 6 har versjonen til uuid-en i de øverste bitene. De fem nederste bitene i de andre er tilfeldige.
  foreach pos in array array[0, 1, 2, 3, 4, 5, 7, 8, 9, 10]
  loop
    code := code || substr(alphabet, get_byte(raw, pos) % 32 + 1, 1);
  end loop;
  insert into public.join_codes (code_hash, family_id, role, child_id, created_by, expires_at)
    values (public.code_hash(code), p_family, p_role, p_child, auth.uid(), until);
  return jsonb_build_object('code', substr(code, 1, 5) || '-' || substr(code, 6, 5), 'expires_at', until);
end;
$$;

-- Kun inne i accept_invite og redeem_code etter bekreftet innlogging.
create or replace function public.ensure_parent_profile(f text, mail text, label text)
returns void language plpgsql set search_path = public as $$
declare
  pos int;
begin
  perform 1 from public.families where id = f for update;
  if exists (select 1 from public.adults where family_id = f and account_ref = 'email:' || mail) then return; end if;
  select coalesce(max(position), -1) + 1 into pos from public.adults where family_id = f;
  insert into public.adults(family_id, id, name, position, account_ref)
    values (f, 'v-' || gen_random_uuid()::text, coalesce(nullif(left(btrim(label), 40), ''), 'Forelder ' || (pos + 1)), pos, 'email:' || mail);
end $$;
revoke execute on function public.ensure_parent_profile(text,text,text) from public, anon, authenticated;

-- Bruker en kode. Returnerer { ok, message } eller { ok, family_id, role } og kaster ikke, så et feil
-- forsøk blir lagret. Høyst 10 feil forsøk per konto i timen, og 300 til sammen på ti minutter.
-- En kode for en forelder krever en bekreftet e-post: e-posten legges i familielisten, og de voksne i
-- familien får varsel (fra 1.15.0, SEC-11). Varselet har familiens navn og hvem som laget koden, ikke e-posten.
-- En kode for et barn: med e-post legges den i familielisten som barnets konto. Uten e-post (logget
-- inn med kode) blir telefonen med i familien som barnet (via = 'code').
create or replace function public.redeem_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  code text := public.normalize_code(p_code);
  jc public.join_codes%rowtype;
  user_email text;
  confirmed timestamptz;
  kid_name text;
  wrong constant text := 'Koden er feil, brukt eller for gammel. Be en voksen om en ny kode.';
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'message', 'Logg inn først.');
  end if;
  if (select count(*) from public.code_attempts where user_id = uid and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('ok', false, 'message', 'For mange feil forsøk. Vent en time, og prøv igjen.');
  end if;
  if (select count(*) from public.code_attempts where at > now() - interval '10 minutes') >= 300 then
    return jsonb_build_object('ok', false, 'message', 'Mange prøver koder akkurat nå. Vent litt, og prøv igjen.');
  end if;
  if char_length(code) = 10 then
    select * into jc from public.join_codes where code_hash = public.code_hash(code) for update;
  end if;
  if jc.code_hash is null or jc.used_at is not null or jc.expires_at < now() then
    insert into public.code_attempts (user_id) values (uid);
    delete from public.code_attempts where at < now() - interval '1 day';
    return jsonb_build_object('ok', false, 'message', wrong);
  end if;
  if exists (select 1 from public.members where user_id = uid and family_id = jc.family_id) then
    return jsonb_build_object('ok', false, 'message', 'Du er allerede med i denne familien.');
  end if;
  select lower(email), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if coalesce(user_email, '') = '' or confirmed is null then
    user_email := null;
  end if;

  if jc.role = 'parent' then
    if user_email is null then
      return jsonb_build_object('ok', false, 'message',
        'En kode for en voksen må brukes av en konto med e-post. Logg inn med Google eller e-post, og prøv igjen.');
    end if;
    -- SEC-11: et barn som har sett koden, blir ikke forelder. Står e-posten som barn i familien, brukes
    -- ikke koden, og den kan fortsatt brukes av den voksne.
    if exists (select 1 from public.allowed_emails
               where family_id = jc.family_id and lower(email) = user_email and role = 'child') then
      return jsonb_build_object('ok', false, 'message',
        'E-posten står som barn i familien. Be en forelder endre den under Mer → Familien.');
    end if;
    insert into public.allowed_emails (family_id, email, role, display_name)
      values (jc.family_id, user_email, 'parent', '')
      on conflict (family_id, email) do update set role = 'parent', child_id = null;
    insert into public.members (user_id, family_id, email, role, display_name, via)
      values (uid, jc.family_id, user_email, 'parent', '', 'email');
    perform public.ensure_parent_profile(jc.family_id, user_email,
      (select display_name from public.allowed_emails where family_id = jc.family_id and email = user_email));
  else
    select name into kid_name from public.children where id = jc.child_id;
    if user_email is not null then
      insert into public.allowed_emails (family_id, email, role, display_name, child_id)
        values (jc.family_id, user_email, 'child', kid_name, jc.child_id)
        on conflict (family_id, email) do update set role = 'child', child_id = excluded.child_id;
      insert into public.members (user_id, family_id, email, role, display_name, child_id, via)
        values (uid, jc.family_id, user_email, 'child', kid_name, jc.child_id, 'email');
    else
      if (select count(*) from public.members where family_id = jc.family_id and via = 'code') >= 30 then
        return jsonb_build_object('ok', false, 'message',
          'Familien har 30 telefoner som har logget inn med kode. En forelder kan fjerne en under Mer → Familien.');
      end if;
      insert into public.members (user_id, family_id, email, role, display_name, child_id, via)
        values (uid, jc.family_id, '', 'child', kid_name, jc.child_id, 'code');
    end if;
  end if;
  update public.join_codes set used_at = now(), used_by = uid where code_hash = jc.code_hash;
  return jsonb_build_object('ok', true, 'family_id', jc.family_id, 'role', jc.role);
end;
$$;

-- En forelder fjerner en telefon som logget inn med kode. Telefonen mister tilgangen med en gang.
create or replace function public.remove_code_member(p_family text, p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan fjerne en telefon';
  end if;
  delete from public.members where family_id = p_family and user_id = p_user and via = 'code';
  if not found then
    raise exception 'fant ikke telefonen';
  end if;
  update public.adults set account_ref = null where family_id = p_family and account_ref = 'code:' || p_user::text;
end;
$$;

-- Paringstall, steg 1: telefonen til barnet får et tall med seks sifre (fra 1.22.0). Bare for en konto
-- uten bekreftet e-post. Et nytt tall erstatter det forrige. Høyst 5000 tall er i bruk samtidig, så det
-- alltid er lett å finne et ledig.
create or replace function public.start_pairing()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_email text;
  confirmed timestamptz;
  raw bytea;
  num text;
  until timestamptz := now() + interval '10 minutes';
  tries int := 0;
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  select coalesce(email, ''), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if user_email <> '' and confirmed is not null then
    raise exception 'en konto med e-post blir med med invitasjonen. Logg inn med e-posten, og trykk «Bli med»';
  end if;
  perform pg_advisory_xact_lock(hashtext('fugl-paring|' || uid::text));
  delete from public.pairings where user_id = uid or expires_at < now();
  if (select count(*) from public.pairings) >= 5000 then
    raise exception 'mange kobler til akkurat nå. Prøv igjen om litt';
  end if;
  loop
    -- De fire første bytene i en uuid er tilfeldige.
    raw := uuid_send(gen_random_uuid());
    num := lpad(((get_byte(raw, 0)::bigint * 16777216 + get_byte(raw, 1) * 65536
      + get_byte(raw, 2) * 256 + get_byte(raw, 3)) % 1000000)::text, 6, '0');
    begin
      insert into public.pairings (user_id, number_hash, expires_at)
        values (uid, public.code_hash(num), until);
      exit;
    exception when unique_violation then
      tries := tries + 1;
      if tries >= 20 then
        raise exception 'fikk ikke laget et tall. Prøv igjen';
      end if;
    end;
  end loop;
  return jsonb_build_object('number', num, 'expires_at', until);
end;
$$;

-- Hva telefonen venter på: none (ingen tall, eller det er gått ut), waiting (ingen har skrevet det inn)
-- eller offered (en forelder har skrevet det inn). Med offered følger familien, barnet og forelderen.
create or replace function public.pairing_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  p public.pairings%rowtype;
  fam_name text;
begin
  select * into p from public.pairings where user_id = auth.uid();
  if p.user_id is null or p.expires_at < now() then
    return jsonb_build_object('status', 'none');
  end if;
  if p.family_id is null then
    return jsonb_build_object('status', 'waiting', 'expires_at', p.expires_at);
  end if;
  select name into fam_name from public.families where id = p.family_id and deleted_at is null;
  if fam_name is null then
    return jsonb_build_object('status', 'none');
  end if;
  return jsonb_build_object(
    'status', 'offered',
    'expires_at', p.expires_at,
    'family_name', fam_name,
    'child_name', (select name from public.children where id = p.child_id),
    'parent_name', (select nullif(btrim(display_name), '') from public.members
                    where user_id = p.offered_by and family_id = p.family_id)
  );
end;
$$;

-- Paringstall, steg 2: en forelder skriver tallet og velger barnet. Returnerer { ok, message } eller
-- { ok, child_name } og kaster ikke når tallet er feil, så et feil forsøk blir lagret. Feil forsøk telles
-- sammen med kodene: høyst 10 per konto i timen og 300 til sammen på ti minutter. Et tall som en annen
-- familie har skrevet inn, er feil. Samme familie kan skrive det på nytt og velge et annet barn.
create or replace function public.offer_pairing(p_family text, p_number text, p_child text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  num text := regexp_replace(coalesce(p_number, ''), '[^0-9]', '', 'g');
  p public.pairings%rowtype;
  kid_name text;
  wrong constant text := 'Tallet er feil eller gått ut. Sjekk tallet på telefonen, eller trykk «Nytt tall» der.';
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan koble til en telefon';
  end if;
  if p_child is null or public.child_family(p_child) is distinct from p_family then
    raise exception 'velg barnet telefonen er for';
  end if;
  if (select count(*) from public.code_attempts where user_id = uid and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('ok', false, 'message', 'For mange feil forsøk. Vent en time, og prøv igjen.');
  end if;
  if (select count(*) from public.code_attempts where at > now() - interval '10 minutes') >= 300 then
    return jsonb_build_object('ok', false, 'message', 'Mange prøver tall akkurat nå. Vent litt, og prøv igjen.');
  end if;
  if char_length(num) = 6 then
    select * into p from public.pairings where number_hash = public.code_hash(num) for update;
  end if;
  if p.user_id is null or p.expires_at < now() or (p.family_id is not null and p.family_id <> p_family) then
    insert into public.code_attempts (user_id) values (uid);
    delete from public.code_attempts where at < now() - interval '1 day';
    return jsonb_build_object('ok', false, 'message', wrong);
  end if;
  if exists (select 1 from public.members where user_id = p.user_id and family_id = p_family) then
    return jsonb_build_object('ok', false, 'message', 'Telefonen er allerede med i familien.');
  end if;
  if (select count(*) from public.members where family_id = p_family and via = 'code') >= 30 then
    return jsonb_build_object('ok', false, 'message',
      'Familien har 30 telefoner som har logget inn med kode. Fjern en under Mer → Konto og personvern først.');
  end if;
  select name into kid_name from public.children where id = p_child;
  update public.pairings
    set family_id = p_family, child_id = p_child, offered_by = uid, offered_at = now(),
        expires_at = greatest(expires_at, now() + interval '5 minutes')
    where user_id = p.user_id;
  return jsonb_build_object('ok', true, 'child_name', kid_name);
end;
$$;

-- Paringstall, steg 3: på telefonen står familien og barnet. «Ja» gjør telefonen til barnet i familien
-- (via = 'code', som med en kode). «Nei» sletter tallet, og telefonen må få et nytt.
create or replace function public.confirm_pairing(p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  p public.pairings%rowtype;
  user_email text;
  confirmed timestamptz;
  kid_name text;
  gone constant text := 'Tallet er gått ut. Trykk «Nytt tall», og la en voksen skrive det inn på nytt.';
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  select * into p from public.pairings where user_id = uid for update;
  if p.user_id is null or p.expires_at < now() or p.family_id is null then
    return jsonb_build_object('ok', false, 'message', gone);
  end if;
  delete from public.pairings where user_id = uid;
  if not coalesce(p_accept, false) then
    return jsonb_build_object('ok', true, 'accepted', false);
  end if;
  if not exists (select 1 from public.families where id = p.family_id and deleted_at is null) then
    return jsonb_build_object('ok', false, 'message', gone);
  end if;
  select coalesce(email, ''), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if user_email <> '' and confirmed is not null then
    return jsonb_build_object('ok', false, 'message',
      'Kontoen har e-post. Be en forelder legge den inn under Mer, og trykk «Bli med».');
  end if;
  if not exists (select 1 from public.members where user_id = uid and family_id = p.family_id) then
    if (select count(*) from public.members where family_id = p.family_id and via = 'code') >= 30 then
      return jsonb_build_object('ok', false, 'message',
        'Familien har 30 telefoner som har logget inn med kode. En forelder kan fjerne en under Mer → Familien.');
    end if;
    select name into kid_name from public.children where id = p.child_id;
    insert into public.members (user_id, family_id, email, role, display_name, child_id, via)
      values (uid, p.family_id, '', 'child', kid_name, p.child_id, 'code');
  end if;
  return jsonb_build_object('ok', true, 'accepted', true, 'family_id', p.family_id);
end;
$$;

-- Godta en invitasjon (fra 1.11.0, SEC-06). E-posten må være bekreftet og stå i familielisten.
create or replace function public.accept_invite(p_family text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_email text;
  confirmed timestamptz;
  invite public.allowed_emails%rowtype;
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  select lower(email), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if coalesce(user_email, '') = '' or confirmed is null then
    raise exception 'logg inn med en bekreftet e-post for å godta invitasjonen';
  end if;
  select a.* into invite from public.allowed_emails a
    join public.families f on f.id = a.family_id and f.deleted_at is null
    where a.family_id = p_family and lower(a.email) = user_email for update of a;
  if invite.family_id is null then
    raise exception 'fant ikke invitasjonen. Den kan være trukket tilbake';
  end if;
  insert into public.members (user_id, family_id, email, role, display_name, child_id, via)
    values (uid, p_family, user_email, invite.role, invite.display_name, invite.child_id, 'email')
    on conflict (user_id, family_id) do nothing;
  if found and invite.role = 'parent' and invite.create_parent then
    perform public.ensure_parent_profile(p_family, user_email, invite.display_name);
  end if;
  return jsonb_build_object('family_id', p_family, 'role', invite.role);
end;
$$;

-- Si nei takk til en invitasjon. E-posten fjernes fra familielisten, så forelderen ser at den er borte.
create or replace function public.decline_invite(p_family text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  user_email text;
  confirmed timestamptz;
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  select lower(email), email_confirmed_at into user_email, confirmed from auth.users where id = uid;
  if coalesce(user_email, '') = '' or confirmed is null then
    raise exception 'logg inn med en bekreftet e-post for å svare på invitasjonen';
  end if;
  if exists (select 1 from public.members where user_id = uid and family_id = p_family) then
    raise exception 'du er allerede med i familien. Be en forelder fjerne kontoen';
  end if;
  delete from public.allowed_emails where family_id = p_family and lower(email) = user_email;
  if not found then
    raise exception 'fant ikke invitasjonen';
  end if;
end;
$$;

-- Slett et barn med alt som er barnets (fra 1.11.0). Bare en forelder. Det siste barnet slettes ikke:
-- da slettes hele familien. En felles oppgave barnet hadde tatt i en uke som ikke er stengt, blir
-- ledig for søsknene igjen.
create or replace function public.delete_child(p_family text, p_child text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan slette et barn';
  end if;
  if p_child is null or public.child_family(p_child) is distinct from p_family then
    raise exception 'fant ikke barnet';
  end if;
  perform pg_advisory_xact_lock(hashtext('fugl-slett|' || p_family));
  if (select count(*) from public.children where family_id = p_family) < 2 then
    raise exception 'familien må ha minst ett barn. Slett hele familien i stedet';
  end if;
  update public.chore_instances o
    set status = case when op.closed or o.status <> 'taken' then o.status else 'open' end, taken_by = null
    from public.periods op
    where op.id = o.period_id and o.family_id = p_family and o.taken_by = p_child and o.child_id <> p_child;
  delete from public.chore_instances
    where child_id = p_child or period_id in (select id from public.periods where child_id = p_child);
  delete from public.missions where child_id = p_child;
  delete from public.payouts where child_id = p_child;
  delete from public.duty_checks where child_id = p_child;
  delete from public.reminder_log where child_id = p_child;
  delete from public.periods where child_id = p_child;
  delete from public.chores where child_id = p_child;
  delete from public.duties where child_id = p_child;
  delete from public.allowed_emails where family_id = p_family and child_id = p_child;
  delete from public.members where family_id = p_family and child_id = p_child;
  delete from public.children where id = p_child;
end;
$$;

-- Slett hele familien (fra 1.11.0). Bare en forelder, og navnet må skrives for å bekrefte.
-- Fra 1.12.0 (DATA-03) står familien i sju dager før den slettes for godt. Medlemskapene flyttes til
-- deleted_members, så ingen har tilgang imens, kodene slettes, og de voksne får varsel. En forelder i
-- familien kan angre med restore_family. purge_deleted_families sletter for godt, med alt som har family_id.
create or replace function public.delete_family(p_family text, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  fam_name text;
  remover text;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan slette familien';
  end if;
  select name into fam_name from public.families where id = p_family for update;
  -- En annen forelder kan ha slettet familien mens vi ventet på raden.
  if not public.is_parent(p_family) then
    raise exception 'familien er allerede slettet';
  end if;
  if lower(btrim(coalesce(p_name, ''))) is distinct from lower(btrim(fam_name)) then
    raise exception 'skriv navnet på familien nøyaktig slik det står, for å slette den';
  end if;
  select nullif(btrim(display_name), '') into remover
    from public.members where user_id = auth.uid() and family_id = p_family;
  insert into public.deleted_members (user_id, family_id, email, role, display_name, child_id, via, created_at)
    select user_id, family_id, email, role, display_name, child_id, via, created_at
    from public.members where family_id = p_family
    on conflict (user_id, family_id) do nothing;
  delete from public.members where family_id = p_family;
  delete from public.join_codes where family_id = p_family;
  delete from public.pairings where family_id = p_family;
  perform set_config('fugl.family_deletion', p_family, true);
  update public.families set deleted_at = now(), deleted_by = remover where id = p_family;
  perform set_config('fugl.family_deletion', '', true);
end;
$$;

-- Angre slettingen av en familie (fra 1.12.0). Bare en konto som var forelder i familien da den ble
-- slettet, og bare de første sju dagene. Medlemskapene kommer tilbake slik de var.
create or replace function public.restore_family(p_family text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  fam public.families%rowtype;
begin
  if uid is null then
    raise exception 'logg inn først';
  end if;
  perform 1 from public.deleted_members where user_id = uid and family_id = p_family and role = 'parent';
  if not found then
    raise exception 'fant ikke familien. Bare en forelder i familien kan angre slettingen';
  end if;
  select * into fam from public.families where id = p_family for update;
  if fam.deleted_at is null then
    raise exception 'familien er allerede hentet tilbake';
  end if;
  if fam.deleted_at < now() - interval '7 days' then
    raise exception 'fristen for å angre er ute';
  end if;
  insert into public.members (user_id, family_id, email, role, display_name, child_id, via, created_at)
    select user_id, family_id, email, role, display_name, child_id, via, created_at
    from public.deleted_members where family_id = p_family
    on conflict do nothing;
  delete from public.deleted_members where family_id = p_family;
  perform set_config('fugl.family_deletion', p_family, true);
  update public.families set deleted_at = null, deleted_by = null where id = p_family;
  perform set_config('fugl.family_deletion', '', true);
  return jsonb_build_object('family_id', p_family);
end;
$$;

-- Påminnelsen kaller denne når den har kjørt (fra 1.14.0, OPS-03). Bare service-nøkkelen kan kalle den.
create or replace function public.reminder_ran()
returns void
language sql
security definer
set search_path = public
as $$
  update public.schema_version set reminder_ran_at = now() where id;
$$;

-- Sletter for godt familiene som ble slettet for mer enn sju dager siden, med alt som har family_id
-- (on delete cascade). Kalles fra claim_membership og fra påminnelsen (service-nøkkelen), aldri fra appen.
-- Kontoene i Supabase Auth blir stående.
create or replace function public.purge_deleted_families()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  fam text;
  purged int := 0;
begin
  for fam in
    select id from public.families
    where deleted_at < now() - interval '7 days'
    for update skip locked
  loop
    perform set_config('fugl.delete_family', fam, true);
    delete from public.families where id = fam;
    purged := purged + 1;
  end loop;
  perform set_config('fugl.delete_family', '', true);
  return purged;
end;
$$;

-- Bare delete_family og restore_family endrer deleted_at og deleted_by. En forelder som oppdaterer
-- familien direkte, kan ikke sette en gammel dato og få familien slettet for godt med en gang.
create or replace function public.guard_family_deletion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('fugl.family_deletion', true), '') is distinct from new.id then
    new.deleted_at := old.deleted_at;
    new.deleted_by := old.deleted_by;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_family_deletion on public.families;
create trigger guard_family_deletion
  before update on public.families
  for each row execute function public.guard_family_deletion();

-- SEC-13 (fra 1.15.0): hvem som opprettet familien og når, endres ikke fra appen. Ellers kunne en forelder
-- gi bort en familie (created_by) og opprette flere enn create_family tillater. SQL Editor og Supabase selv
-- (uten innlogget bruker) kan endre dem, for eksempel når en konto slettes og created_by blir null.
create or replace function public.guard_family_creator()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null then
    return new;
  end if;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists guard_family_creator on public.families;
create trigger guard_family_creator
  before update on public.families
  for each row execute function public.guard_family_creator();

-- Postgres lar alle (public) kalle nye funksjoner, og Supabase gir i tillegg anon rett til dem.
-- Ingen av disse skal kunne kalles uten innlogging. Triggerfunksjonene kan ikke kalles direkte.
revoke execute on function public.member_role() from public, anon;
revoke execute on function public.my_child_id() from public, anon;
revoke execute on function public.sees_child(text) from public, anon;
revoke execute on function public.is_member(text) from public, anon;
revoke execute on function public.is_parent(text) from public, anon;
revoke execute on function public.family_role(text) from public, anon;
-- Bare for funksjonene over. Ingen innlogget bruker skal kalle disse direkte.
revoke execute on function public.shared_claimer(text, text, date, date) from public, anon, authenticated;
revoke execute on function public.apply_checked(text, boolean, jsonb, date) from public, anon, authenticated;
revoke execute on function public.place_missions(text, text) from public, anon, authenticated;
revoke execute on function public.payer_for(public.periods, public.children) from public, anon, authenticated;
revoke execute on function public.child_family(text) from public, anon, authenticated;
revoke execute on function public.my_child(text) from public, anon, authenticated;
revoke execute on function public.normalize_code(text) from public, anon, authenticated;
revoke execute on function public.code_hash(text) from public, anon, authenticated;
revoke execute on function public.create_family(text, text, text) from public, anon;
revoke execute on function public.create_join_code(text, text, text) from public, anon;
revoke execute on function public.redeem_code(text) from public, anon;
revoke execute on function public.remove_code_member(text, uuid) from public, anon;
revoke execute on function public.start_pairing() from public, anon;
revoke execute on function public.pairing_status() from public, anon;
revoke execute on function public.offer_pairing(text, text, text) from public, anon;
revoke execute on function public.confirm_pairing(boolean) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.decline_invite(text) from public, anon;
revoke execute on function public.delete_child(text, text) from public, anon;
revoke execute on function public.delete_family(text, text) from public, anon;
revoke execute on function public.restore_family(text) from public, anon;
-- Bare påminnelsen (service-nøkkelen) og funksjonene i databasen sletter for godt.
revoke execute on function public.purge_deleted_families() from public, anon, authenticated;
revoke execute on function public.reminder_ran() from public, anon, authenticated;
revoke execute on function public.set_my_reminder(int, int, text) from public, anon;
revoke execute on function public.claim_membership() from public, anon;
revoke execute on function public.maintain_periods() from public, anon;
revoke execute on function public.child_action(text, jsonb) from public, anon;

-- Ett PostgREST-kall er én transaksjon. Returner bare egen synlige rad når
-- krysset er eneste skriving. Ved ukeskifte, sletting, endring hos søsken
-- eller manglende statistikk må klienten lese tabellene på nytt.
create or replace function public.child_check(action text, payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  result jsonb;
  writes_before bigint;
  writes_after bigint;
begin
  if action is null or action not in ('set_checked', 'set_criterion') then
    raise exception 'ukjent avkryssing';
  end if;
  -- Mål differansen. En gjenbrukt forbindelse kan ha tidligere skrivinger i tellerne.
  select sum(n_tup_ins + n_tup_upd + n_tup_del) into writes_before
    from pg_catalog.pg_stat_xact_user_tables where schemaname = 'public';
  perform public.child_action(action, payload);
  select sum(n_tup_ins + n_tup_upd + n_tup_del) into writes_after
    from pg_catalog.pg_stat_xact_user_tables where schemaname = 'public';
  if current_setting('track_counts') <> 'on' or writes_after - writes_before is distinct from 1 then
    return null;
  end if;
  select to_jsonb(i) into result from public.chore_instances i
    where i.id = payload->>'instance_id' and i.child_id = payload->>'child_id';
  return result;
end;
$$;
revoke execute on function public.child_check(text, jsonb) from public, anon;
grant execute on function public.child_check(text, jsonb) to authenticated;
revoke execute on function public.approve_week(jsonb, text[]) from public, anon;
revoke execute on function public.send_back(text, text[], text) from public, anon;
revoke execute on function public.add_one_off_chore(text, text, text, int, text, jsonb) from public, anon;
revoke execute on function public.delete_one_off_chore(text, text) from public, anon;
revoke execute on function public.give_bonus(text, text, text, int, text, text) from public, anon;
grant execute on function public.member_role() to authenticated, service_role;
grant execute on function public.my_child_id() to authenticated, service_role;
grant execute on function public.sees_child(text) to authenticated, service_role;
grant execute on function public.is_member(text) to authenticated, service_role;
grant execute on function public.is_parent(text) to authenticated, service_role;
grant execute on function public.family_role(text) to authenticated, service_role;
grant execute on function public.set_my_reminder(int, int, text) to authenticated;
grant execute on function public.claim_membership() to authenticated;
grant execute on function public.maintain_periods() to authenticated, service_role;
grant execute on function public.child_action(text, jsonb) to authenticated;
grant execute on function public.approve_week(jsonb, text[]) to authenticated;
grant execute on function public.send_back(text, text[], text) to authenticated;
grant execute on function public.add_one_off_chore(text, text, text, int, text, jsonb) to authenticated;
grant execute on function public.delete_one_off_chore(text, text) to authenticated;
grant execute on function public.give_bonus(text, text, text, int, text, text) to authenticated;
grant execute on function public.create_family(text, text, text) to authenticated;
grant execute on function public.create_join_code(text, text, text) to authenticated;
grant execute on function public.redeem_code(text) to authenticated;
grant execute on function public.remove_code_member(text, uuid) to authenticated;
grant execute on function public.start_pairing() to authenticated;
grant execute on function public.pairing_status() to authenticated;
grant execute on function public.offer_pairing(text, text, text) to authenticated;
grant execute on function public.confirm_pairing(boolean) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.decline_invite(text) to authenticated;
grant execute on function public.delete_child(text, text) to authenticated;
grant execute on function public.delete_family(text, text) to authenticated;
grant execute on function public.restore_family(text) to authenticated;
grant execute on function public.purge_deleted_families() to service_role;
grant execute on function public.reminder_ran() to service_role;
-- Varsler på telefonen (fra 1.30.0). En innlogget bruker kan bare lagre, slette og teste sine egne telefoner.
-- Bare sendefunksjonen (service_role) tømmer køen og sletter telefoner som er borte. Ingen kan legge noe i
-- køen direkte.
revoke execute on function public.push_kr(int) from public, anon, authenticated;
revoke execute on function public.queue_parent_push(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.queue_child_push(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.queue_mission_push() from public, anon, authenticated;
revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
revoke execute on function public.forget_push_subscription(text) from public, anon;
revoke execute on function public.push_test() from public, anon;
revoke execute on function public.push_take(int) from public, anon, authenticated;
revoke execute on function public.push_ack(bigint[]) from public, anon, authenticated;
revoke execute on function public.push_forget(text[]) from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.forget_push_subscription(text) to authenticated;
grant execute on function public.push_test() to authenticated;
grant execute on function public.push_take(int) to service_role;
grant execute on function public.push_ack(bigint[]) to service_role;
grant execute on function public.push_forget(text[]) to service_role;
-- Påminnelsene (fra 1.32.0). Bare påminnelsesjobben (service_role) legger dem i køen.
revoke execute on function public.queue_reminders(jsonb) from public, anon, authenticated;
grant execute on function public.queue_reminders(jsonb) to service_role;
-- Listene for tilgangsreglene (DB-01, fra 1.20.0).
revoke execute on function public.member_families() from public, anon;
revoke execute on function public.parent_families() from public, anon;
revoke execute on function public.visible_children() from public, anon;
grant execute on function public.member_families() to authenticated, service_role;
grant execute on function public.parent_families() to authenticated, service_role;
grant execute on function public.visible_children() to authenticated, service_role;
-- Triggerfunksjonene kjøres av databasen, aldri direkte (DB-05, fra 1.20.0). Et direkte kall feilet også
-- før, men Supabase meldte at alle kunne kalle dem. Retten trengs ikke for at triggeren skal kjøre.
revoke execute on function public.guard_family() from public, anon, authenticated;
revoke execute on function public.guard_family_creator() from public, anon, authenticated;
revoke execute on function public.guard_family_deletion() from public, anon, authenticated;
revoke execute on function public.guard_family_size() from public, anon, authenticated;
revoke execute on function public.guard_instance() from public, anon, authenticated;
revoke execute on function public.guard_mission() from public, anon, authenticated;
revoke execute on function public.guard_own_account() from public, anon, authenticated;
revoke execute on function public.guard_period() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_allowed_member() from public, anon, authenticated;
-- Kodene og forsøkene er bare for funksjonene over. Det samme gjelder medlemskapene i slettede familier.
revoke all on public.join_codes, public.code_attempts, public.deleted_members, public.pairings from anon, authenticated;

-- Fra 1.20.0 (PERF-07) ligger bildet bare på oppgaven i katalogen. Appen viser det derfra. Kopiene i ukene
-- tømmes, så de ikke lastes ned ved hver innlasting. Bare rader som har et bilde, endres.
update public.chore_instances set instruction_image = null where instruction_image is not null;

-- Fra 1.29.0 er ntfy fjernet: databasen sender ingen varsler. Funksjonene som sendte, fjernes her, til slutt,
-- når funksjonene som kalte dem, er byttet ut. pg_net blir stående hvis det er slått på, men brukes ikke.
drop function if exists public.notify_parent_removed();
drop function if exists public.notify_adults(text, text, text, text);
drop function if exists public.send_ntfy(text[], text, text, text);
drop function if exists public.format_kr(int);
drop function if exists public.format_range(date, date);

-- Fra 1.59. Én rad per uke. Behold alle oppgaver, også oppdrag og oppgaver
-- flyttet fra andre uker. RLS på begge tabeller gjelder for den som leser.
create or replace view public.week_tasks with (security_invoker = true) as
select i.family_id, i.period_id,
  jsonb_agg(
    case when p.closed and p.end_date < (now() at time zone 'Europe/Oslo')::date
              and i.status in ('approved', 'missed')
      then jsonb_strip_nulls(jsonb_build_object(
        'id', i.id, 'child_id', i.child_id, 'chore_id', i.chore_id, 'mission_id', i.mission_id,
        'origin_period_id', i.origin_period_id, 'title', i.title, 'amount_kr', i.amount_kr,
        'choice_group', i.choice_group, 'sort_order', i.sort_order, 'status', i.status,
        'submitted_on', i.submitted_on, 'checked', i.checked, 'shared', i.shared,
        'taken_by', i.taken_by, 'eget_omrade', i.eget_omrade, 'one_off', nullif(i.one_off, false)))
      else to_jsonb(i) - 'period_id' - 'family_id'
    end order by i.id
  ) as tasks
from public.chore_instances i
left join public.periods p on p.id = i.period_id and p.family_id = i.family_id
group by i.family_id, i.period_id;

revoke all on public.week_tasks from public, anon, authenticated;
grant select on public.week_tasks to authenticated;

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
create index if not exists feedback_pending_idx
  on kryssav_private.feedback (created_at, id)
  where notified_at is null;
create index if not exists feedback_created_idx
  on kryssav_private.feedback (created_at);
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

-- Til slutt: versjonen. Den settes bare når resten av filen har gått gjennom.
insert into public.schema_version (id, version)
  values (true, '1.76.0')
  on conflict (id) do update set version = excluded.version, updated_at = now();

