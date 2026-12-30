# Kodekart for KryssAv

Søk etter funksjonsnavnet i riktig fil. Kjør for eksempel `node --test js/storage.test.js` ved endring av lagring.

| Område | Start i | Test eller oppslag |
|---|---|---|
| Oppstart og konto | `js/app.js` → `boot`, `refreshMemberBody`, `js/login.js`, `js/account-view.js`, `js/starter-packs.js` | `js/login.test.js`, `js/starter-packs.test.js`, [familie](oppslag/familie.md) |
| Sanntid, lagring og eksport | `js/app.js` → `commit`, `refreshData`, `downloadFamily`, `js/live.js` | `js/live.test.js`, `js/storage.test.js` |
| Leserader og konvertering | `js/storage.js` → `loadActiveTables`, `loadCloud`, `planCloudSave`, `js/map.js` | `js/storage.test.js` |
| Ukeskifte, bonus, penger og rekorder | `js/logic.js` → `materialize`, `approvalPreview`, `walletFor`, `streakInfo` | `js/logic.test.js`, [regler](oppslag/regler.md) |
| Barnets oppgaver og Meg | `js/render.js` → `childTasks`, `childMine` | `js/render.test.js`, [barn](oppslag/barn.md) |
| Fuglen og plagg | `js/bird.js`, `js/wardrobe.js`, `js/wardrobe-view.js`, `js/logic.js` → `wardrobeProgress` | `js/wardrobe.test.js`, [garderoben](fuglegarderoben.md) |
| Oppgaveskjema | `js/task-form.js` → `createTaskForm`, `readChoreForm`, `updateTask` | `npm run test:browser` |
| Foreldre og redigering | `js/render.js` → `parentView`, `choresTab`, `approveTab`, `moneyTab`, `weeksTab`, `settingsTab` | `js/render.test.js`, [foreldre](oppslag/foreldre.md) |
| Visuell utforming | `css/app.css`, `js/render.js` → `createAppView` | [Designprofil](designprofil.md) |
| Database, roller og RPC | `supabase/schema.sql`, `supabase/migrations/`, `supabase/test/` | `npm run test:db`, [sikkerhet](oppslag/sikkerhet.md) |
| Varsler og påminnelser | `worker/remind.js`, `scripts/remind.mjs`, `supabase/functions/send-push/` | `scripts/remind.test.mjs`, `scripts/push.test.mjs` |
| Tilbakemeldinger | `js/render.js` → `feedbackCard`, `js/app.js` → `submitFeedback`, `scripts/feedback.mjs` | `js/render.test.js`, `scripts/feedback.test.mjs`, `supabase/test/27-feedback.sql`, [drift](tilbakemelding.md) |
| Offline og cache | `sw.js`, `scripts/assets.mjs`, `index.html` | `scripts/sw.test.mjs`, `scripts/assets.test.mjs`, `scripts/csp.test.mjs` |
| Dokumentasjon | `scripts/docs.test.mjs` | `node --test scripts/docs.test.mjs` |
| Oppstartstid | `scripts/benchmark-mobile.mjs`, `scripts/history-fixture.mjs` | [Målinger](ytelse.md) |
| Status, bygg og produksjon | `scripts/project.mjs`, `scripts/build-site.mjs`, `scripts/verify-production.mjs` | `scripts/project.test.mjs`, [publisering](publisering.md) |

[Detaljert filkart](oppslag/teknikk.md) · [Arkitektur](arkitektur.md) · [Prosjektstatus](status.md)
