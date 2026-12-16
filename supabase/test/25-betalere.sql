-- Samme tilfeller som i scripts/betalere.test.mjs. Bruk de voksne fra test 08.
begin;
create temp table tilfeller (navn text, modus text, utvalg text, uke int, overstyring text, forventet text);
\copy tilfeller from 'supabase/test/fixtures/betalere.csv' with (format csv, header true)
do $$
declare
  rad tilfeller;
  per public.periods;
  barn public.children;
begin
  per.family_id := 'f-5';
  for rad in select * from tilfeller loop
    per.period_index := rad.uke;
    per.payer_override := rad.overstyring;
    barn.payer_mode := rad.modus;
    barn.payer_ids := string_to_array(rad.utvalg, '|');
    perform test.ok(public.payer_for(per, barn) = rad.forventet, rad.navn);
  end loop;
end $$;
rollback;
