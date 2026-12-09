---
schemaVersion: 1
status: active
currentGoal: "Sipdeck-kopplingen (ADR 0001) är live i båda apparna sedan 2026-10-06, ägar-QA återstår."
nextAction: "Ägar-QA med riktiga inloggningar, sju punkter under rubriken 2026-10-06. Workern deployad 2026-11-03 med nattjobbets stämpling vid serverfel (`bef05ba`, version a4d5f029, `/health` 200); att nattjobbet inte fastnar syns först efter nästa körning."
blockers: []
reviewedAt: 2026-12-09
---
**2026-12-09, nattpass 4 (worktree `C:/dev/_wt/flaskor-1209c`, gren `natt9/2026-12-09`).** Ingen öppen punkt i BACKLOG som en agent kan bygga ensam, så passet läste formulären och detaljvyn. Fyra rättningar, en commit var, belägg i BACKLOG §Nattpass 4, 2026-12-09: Ändra och Skriv in själv stoppar orimliga år, betyg, alkohol och baklänges drickfönster (också i Lägg till), ett tryck på "Antal" i Köpt-arket tar inte bort en flaska, drucken-loggen nekar framtida datum, och detaljvyns datum heter "Tillagd" i stället för "Köpt". Bara klientkod, Workern orörd. **Val tagna åt Patrik:** år räknas som giltiga från 1000 till 9999 och som hela tal; betyget 1 till 5 tar decimaler (4,5); "Tillagd" i stället för ett riktigt köpdatum, som kräver en kolumn och en migrering mot molnets D1. `npm run check` grönt (304 + 113 tester med `--testTimeout=30000`, torrdeploy).

**2026-12-09, nattpass 3 (worktree `C:/dev/_wt/flaskor-1209a`, gren `natt7/2026-12-09`).** Ingen öppen punkt i BACKLOG som en agent kan bygga ensam. Passet avbröts av en Windows-omstart kl. 01.29 efter tre commits; de verifierades i sin helhet vid återupptagningen (skripten röda mot koden före, gröna efter). Fem rättningar, en commit var, belägg i BACKLOG §Nattpass 3, 2026-12-09: sorteringsväljaren visar tabellkolumnens nyckel, Källarens Slut följer sök och filter, Ändra-formuläret följer inte med till nästa flaska, Önskelistan sorterar och visar tabellens pris på dagspriset, och tidslinjens "i dag" står före eller efter fönstret när vinet ska vänta eller har passerat. Bara klientkod, Workern orörd. **Val taget åt Patrik:** en önskad rad räknas på dagspriset med det inskrivna priset som reserv, en ägd rad som förut på inköpspriset. `npm run check` grönt (304 + 113 tester med `--testTimeout=30000`, torrdeploy). Pushad till `main` (`795e067`), Pages-körning 48258105962 grön, live-bundeln `index-YaQlKiQv.js`; de fem skripten gröna mot buildapp.se/flaskor i Chromium på 390 px, tidslinjen också i WebKit på 1 440 px (skriver bara i den huvudlösa webbläsarens `localStorage`). Klar.

**2026-12-08, nattpass 2 (worktree `C:/dev/_wt/flaskor-1208q`, gren `natt5/2026-12-08`).** Ingen öppen punkt i BACKLOG som en agent kan bygga ensam, så passet läste Barskåpet, detaljvyn och drucken-loggen. Fyra rättningar, en commit var, belägg i BACKLOG §Nattpass 2, 2026-12-08: Barskåpets Slut syns när allt är slut, en önskad sprits brödsmula och Ta bort leder till Önskelistan, Köpte fler på en önskad rad flyttar den hem, och en ny avsmakning syns på raden direkt. Bara klientkod, Workern orörd. **Val taget åt Patrik:** Köpte fler på en önskad rad sätter den som ägd utan att fråga efter pris (alternativet var att dölja knapparna på önskade rader). `npm run check`: klienttesterna gröna, två Worker-tester (strypningstesterna i `auth.test.ts`) föll på vitests 5 s-tak under maskinens last och gick gröna med `--testTimeout=30000` (113 av 113); Workerns kod är oförändrad. Pushad till `main` (`8ca366a`), Pages-körning 48180737365 grön, live-bundeln `index-CObhpLS8.js`; de tre skripten gröna mot buildapp.se/flaskor på 390 och 1 440 px (skriver bara i den huvudlösa webbläsarens `localStorage`). Klar, worktree och gren borttagna efter push.

**2026-12-08, nattpass (worktree `C:/dev/_wt/flaskor-1208m`, gren `natt2/2026-12-08`).** Ingen öppen punkt i BACKLOG som en agent kan bygga ensam, så passet letade buggar i koden från 2026-12-03 och i filtren. Fyra rättningar, en commit var, belägg i BACKLOG §Nattpass 2026-12-08: AI-importen räknar tumregelns fönster på listans årgång, valda land- och kategorichips står kvar när sista flaskan gått (Källarens landfilter låg annars kvar osynligt och tömde listan), och dubblettvarningen kallar inte en öppnad sprit slut. Bara klientkod, Workern orörd. `npm run check` grönt (303 + 113 tester, torrdeploy). Pushad till `main` (`3c32f42`), Pages-körning 48170549516 grön, live-bundeln `index-DlwG9mn_.js`; de fyra skripten gröna mot buildapp.se/flaskor på 390 px (skriver bara i den huvudlösa webbläsarens `localStorage`, importens Systembolagssvar stubbat). Klar, worktree och gren borttagna efter push.

**2026-12-03, godkända förslag (worktree `C:/dev/_wt/flaskor-1203c`, gren `ja/2026-12-03`).** Klar, worktree och gren borttagna efter push. Tre av de fyra förslag Patrik godkände 2026-12-02 byggda, ett per commit: tumregeln läser druva och region och fönstret följer med vid årgångsbyte (`000f7a5`, förslag `e6edaffb8606f3be`), AI-importen tar med kategori, producent, fönster, anteckning, betyg och öl (`bfcfaa5`, `b37f702a7b5e12e8`), dubblettvarning i Lägg till (`341e71c`, `8c369ac48541d4b4`). Belägg och det som inte är provat står i BACKLOG §Godkända förslag 2026-12-03, modellen i CONTEXT §Tumregeln och §Flöden. `npm run check` grönt (302 + 113 tester, torrdeploy). Pushad till `main`, Pages-körning 47084077503 grön, bundeln `index-N8cBE1Xa.js`. Workern deployad kl. 11:15 (version `84bc0426`, förra `47adda43` återställs med `npx wrangler rollback`): `/health` 200, `/api/drinks` utan konto 401, ett Barolo- och ett Beaujolais-uppslag live ger undantagens fönster. Gästflödet kört live i Chromium på 390 och 1 440 px (`e2e.mjs` i lanens temp-mapp `ja-flaskor`; skriver bara i den huvudlösa webbläsarens `localStorage`). **Inte byggt:** förslag `9390c162add76a31` (prissänkt eller tillbaka på Önskelistan) kräver en migrering mot molnets D1, som bara Patrik kör; står som öppen punkt i BACKLOG. **Inte provat:** kontovägen med en riktig inloggning, en riktig årgångsväxling i molnet, och importprompten mot en riktig AI. **Iakttaget:** live-skriptets första körning på 1 440 px väntade förgäves på Vin-chipset i Lägg till; tre körningar efteråt gick gröna, orsaken är inte utredd.

**2026-12-02, mutationspass (worktree `C:/dev/_wt/flaskor-1202b`, gren `compute/2026-12-02`).** Klar. CONTEXT har ingen `## Compute`, så passet mätte mutationer: `src/local.ts` 89,74 till 99,63 %, `worker/src/systembolaget.ts` 86,56 till 98,81 %, `src/importParse.ts` kvar på 89,12 % (alla överlevande likvärdiga eller onåbara). 18 nya tester, bara testfiler och docs, ingen bugg hittad, inget att deploya. `npm run check` grönt (290 + 113 tester, torrdeploy). Detaljer i BACKLOG §Mutationspass 2026-12-02; `worker/src/scan.ts` är fortfarande omätt.

**2026-12-02, funktionspass (worktree `C:/dev/_wt/flaskor-1202a`, gren `feat/2026-12-02`).** Klar. Cockpitens `proposals.json` har elva förslag för Flaskor, alla utan svar, så inget av dem är byggt. Backloggen har ingen öppen funktion som går att bygga utan beslut (samma läge som 2026-11-25). Byggt: kontoimporten tar långa drucken-loggar (BACKLOG §Funktionspass 2026-12-02). Förut tappades allt över 39 avsmakningar per flaska i JSON-importen, i Ångra efter massborttagning och i gästens uppladdning; nu ryms 975 per flaska, och dagstaket räknar skrivna rader. På vägen: `wrangler dev` startade inte alls på grund av en exporterad konstant, rättat. `npm run check` (272 + 113 tester, torrdeploy) grönt. Workern deployad kl. 10:00 (version `47adda43`, förra återställs med `npx wrangler rollback`): `/health` 200, sök 200, `/api/drinks` och importen utan konto 401. Workern gick ut före klienten, eftersom den nya klienten skickar bitar den gamla Workern nekar; den gamla klienten fungerar mot den nya. Pushad till `main` (`4f18a79`), Pages-körning 46846765965 grön; live-bundeln `index-B-dWo3nZ.js` bär den nya bitningen, och gästläget laddar Källaren och Konto utan sidfel (`live.mjs`). **Inte provat:** importen mot molnets D1 med en riktig inloggning (inga produktionsskrivningar i passet); lokalt kördes kontovägen i Chromium mot `wrangler dev`. **Iakttaget, inte ändrat:** Cloudflares gränssida säger att en `db.batch()` räknas som en fråga mot taket på 50 per anrop, så `IMPORT_WEIGHT_MAX` 40 är snävare än D1 kräver; taket står kvar som gräns för hur mycket ett anrop får skriva. `wrangler dev` under Claude Code svarade 200 med `--var SERVICE_TOKEN:test-kod` utan att agentvariablerna stängdes av (§Fällor säger 401).

**2026-11-25, preferenspass (worktree `C:/dev/_wt/flaskor-1125t`, gren `prefs/2026-11-25`).** Mörkt läge, minskad rörelse, 200 % text och tvingade färger i headless Chromium mot byggd `dist`, plus en genomläsning av alla gränssnittssträngar. Rättat: 200 % text på 390 px (navigeringen gav sidscroll, knappar och väljare klipptes), den fyllda knappen syns som knapp i tvingade färger, pilen i Slut animeras inte vid minskad rörelse, tre textfel. Mörkt: inget mörkt läge, sidan ritas identiskt. Detaljer i BACKLOG §Preferenspass 2026-11-25. `npm run check` (271 + 112 tester, torrdeploy) grönt. Workern orörd. Pushad till `main` (`92fcb5f`), Pages-körning 45626122400 grön; live-bundeln `index-B2MBPKWr.js` bär texterna och `prefs.mjs` går grön mot buildapp.se/flaskor.

**2026-11-25, webbläsarpass (worktree `C:/dev/_wt/flaskor-1125x`, gren `xb/2026-11-25`).** Huvudflödena i WebKit (Playwright, iPhone 13-profil) och Firefox 1 440 px mot Chromium, lokalt och läsande live. En skillnad som skadar: fälten var 13 till 15 px, och iOS Safari zoomar in vid fokus under 16 px; på pekskärm nu 16 px (BACKLOG §Webbläsarpass 2026-11-25). Allt annat lika i de tre motorerna. Inte provat på en riktig iPhone. `npm run check` (271 + 112 tester, torrdeploy) grönt. Workern orörd.

**2026-11-25, P3-funktionspass (worktree `C:/dev/_wt/flaskor-1125p`, gren `p3/2026-11-25`).** Inget byggt: ingen öppen P3 eller oprioriterad punkt i BACKLOG är en funktion en agent kan bygga ensam utan beslut. Engelska (beslut 18) väntar på Patriks ja (§Vad som är kvar); streckkod i kameran på iPhone kräver ett nytt WASM-beroende på cirka 1 MB och en riktig iPhone; kontoimporten med 40 eller fler avsmakningar har beslutet "lös om någon stöter på det" (gäller också Ångra efter massborttagning, som kapar loggen till 39 mot kontot); uppladdningen från gäst kräver en riktig inloggning; `listAllDrinks`, nattjobbets batchning och beroendena syns inte för användaren; Fitts-chipsen, cache-regeln, läskvotens tak och egen underdomän är Patriks. Bara den här posten ändrad.

**2026-11-25, scenariojakt (worktree `C:/dev/_wt/flaskor-1125c`, gren `scen/2026-11-25`).** Klar. Sex flerstegsscenarier i gästläge (vecka komprimerad, två flikar, 600 rader, export och återimport, uppgradering från gårdagens bygge med service worker, breddbyte). Rättat: Ångra efter massborttagning gav tillbaka raderna utan drucken-logg; massåtgärderna ritade om tabellen per rad (200 rader 10 s till 0,3 s); ett nytt bygge väntade som `waiting` tills alla flikar stängts, nu `skipWaiting` och `clientsClaim`. Batch 8:s parkerade punkt gjord: typsnitten i bundeln i stället för Google Fonts (renderingsblockerande 2 till 1, 1 440 px LCP median 204 till 138 ms, mobil oförändrad). Detaljer i BACKLOG §Scenariojakt 2026-11-25. Inte provat: utgången session (kräver riktigt konto). `npm run check` (271 + 112 tester, torrdeploy) grönt. Workern orörd.

**2026-11-25, fart och tillgänglighet (worktree `C:/dev/_wt/flaskor-1125s`, gren `speed/2026-11-25`).** Klar, pushad till `main` (`ca96d30`), Pages-körning 45523012399 grön. CLS på mobil Slow 4G högst 0,237 till 0,0001 (reservtypsnitt med webbtypsnittens mått, gästlistan direkt), LCP mobil cirka 2,0 till 1,7 s (Firebase-SDK:n förhämtad med SRI, `registerSW.js` med defer), OG-bilden ur förcachen, sidtitel per vy. axe 0 fel på åtta vyer i två bredder före och efter. Siffror och det som inte ändrades i BACKLOG §Fart och tillgänglighet 2026-11-25. `npm run check` (269 + 112 tester, torrdeploy) och `npm run build` gröna. Workern orörd.

**2026-11-24, användarjakt 2 (worktree `C:/dev/_wt/flaskor-1124k`, gren `hunt2/2026-11-24`).** Klar. Gick det jakt 1 inte gick: tomlägen, inloggningskortet, Konto med export, rensning och import, massborttagning med Ångra, okänd flaska och okänd adress, andra besöket utan nät via service workern, och länkarna. Rättat: decimalkomma i karaffering och tusentalsmellanslag i Vivino-röster, CSV-källan på svenska, h1 på okänd flaska (BACKLOG §Användarjakt 2). `npm run check` (269 klienttester, 112 Worker-tester, torrdeploy) och `npm run build` gröna. Workern orörd.

**2026-11-24, användarjakt (worktree `C:/dev/_wt/flaskor-1124h`, gren `hunt/2026-11-24`).** Gästläget genomgånget i Chromium på 390 och 1 440 px. Tre rättningar, detaljer i BACKLOG §Användarjakt 2026-11-24: gästens sparpåminnelse klipptes på mobil, Köpt nollade inköpspriset på egna rader, och formulären tog negativa tal och text över serverns tak. `npm run check` (267 klienttester, 112 Worker-tester, torrdeploy) och `npm run build` gröna. Workern orörd.

**2026-11-24, funktionspass (worktree `C:/dev/_wt/flaskor-1124f`, gren `feat/2026-11-24`).** Inga öppna P0 till P2 som en agent kan bygga ensam. Rättat: sifferfälten i Ändra och Köpt-arket läser svenska tal ("1 299" blev NaN och priset försvann), Pages-deployen i eget jobb mot artefaktflaket, och ett strypningstest som föll en gång under last. Detaljer och belägg i BACKLOG §Funktionspass 2026-11-24. `npm run check` (267 klienttester, 112 Worker-tester, torrdeploy) och `npm run build` gröna. Workern orörd. Pushad till `main` (`d9270a3`): Pages-körning 45485205553 grön med jobben build och deploy var för sig, live-bundeln `index-xYyrq7OQ.js` bär den nya feltexten.

**2026-11-24, OWASP-granskning (worktree `flaskor-owasp-1124`, gren `owasp/2026-11-24`).** Neon (Gemini 4 Neon High) gav 9 fynd, alla kontrollerade mot `origin/main`: 7 rättade med test som var rött före rättningen där det går (strypning av alla inloggade anrop, hushållens turordning i nattjobbet, villkorat kodbyte vid inträde, Caviste bara på två värdnamn, Geminis feltext ekas inte; källarcachen rensas vid kontoborttagning och spegeldumpen har tak, båda utan test), `Cache-Control` avfärdat, läskvotens dagstak och delat ursprung väntar på Patrik (BACKLOG §OWASP review, 2026-11-24). Ett medel öppet. `tsc -b`, 215 + 112 tester gröna. Pushad till `main` (`08822b9`). Workern deployad 15:26 (version 711432fc), `/health` 200 och `intern.caviste.se` nekas live med 400; Pages byggd om (första körningen föll på GitHubs artefakt-API, omkörd grön), live-bundeln rensar cachen före `deleteUser`.

**2026-11-24, djuppass (worktree `flaskor-deep-1124`, gren `deep/2026-11-24`).** Klart. Öppna P3: ingen som en agent kan göra ensam (resten väntar på Patrik, ägar-QA eller uppströms). UX-audit (`ux-checks.mjs --interact`, gäst, 390 och 1 440 px): importens utkast överlever omladdning, med rotorsaken i `usePersisted` (skrev i en state-uppdatering som aldrig körs om komponenten avmonteras), och tomlägena i Källaren och Barskåpet säger vad man gör; Fitts-varningarna på 34 till 36 px väntar på Patriks designbeslut (BACKLOG §UX-audit 2026-11-24). Mutationstest på Workerns parsers: caviste 45,85 till 93,36 %, systembolaget 58,50 till 86,56 %, vivino 59,17 till 85,80 %, bara testfiler, ingen bugg. `npm run check` grönt (264 + 112 tester, torrdeploy). Workern orörd. Pushad till `main` (`332d536`), Pages-körning 45470776229 grön, bundeln `index-BW1Br8JS.js`; live i gästläge i Chromium: importens utkast kvar efter omladdning, båda tomlägestexterna syns.

**2026-11-24, backlogsweep (worktree `flaskor-sweep-1124`, gren `sweep/2026-11-24`, pushad till `main`).** Inga öppna P0 till P2 som en agent kan göra ensam: resten är ägar-QA, dagspris från fler källor (väntar på Patriks val av källa) och picomatch utan fix. Gjort: `Bottle` visar platshållaren när en bild svarar 404 även efter png-bytet (`7a9bc54`, BACKLOG §Sweep 2026-11-24; löser sidofyndet om 516 nedan i klienten). Inköpshjälpens P3 stängd: Systembolagets sök hittar nu "Kaffelikör" och tål diakriter (live-sök). Utrullnings-P1:an bockad, den var gjord 2026-10-06. Headers-raden (fail, CSP utan skriptbegränsning) går inte att rätta här: auditen läser HTTP-headern, som sätts av zonens Transform Rule för hela buildapp.se, inte av repot. `npm run check` (214 + 108 tester, torrdeploy) och `npm run build` gröna. Workern orörd.

**2026-11-18, auditrader (aifabriken-sviten med `--write`).** Headers, npm audit, Secrets, Actions, Markup och WCAG som `(automated)`-rader i CONTEXT. Secrets föll först på tre fynd: mains historik är omskriven, så fingeravtrycken i `.gitleaksignore` pekade på gamla hashar (finns kvar på `feat/sipdeck-koppling`). Samma tre fynd tillagda med nya hashar plus arbetsträdets fingeravtryck för Firebase-nyckeln; sedan pass. Headers fail (CSP saknar skriptbegränsning, känt) och npm audit fail (13 high, 2 moderate, känt).

**2026-11-17, uppdateringsrunda (pushad till `main`).** `npm audit fix` plus minor/patch (wrangler 4.164, vite 8.3.8, @vitejs/plugin-react 6.3, jose 6.2.17, @types/node 26.6.6). Audit 13 high/2 moderate före och efter: en picomatch-advisory utan fix (BACKLOG §Beroenden). vitest 5 väntar fortfarande på pool-workers. pool-workers-overriden stannar på wrangler 4.153.0, nyare miniflare bryter `test:worker`. `npm run check` (214 + 108 tester, worker dry-run) och build gröna. Workern är inte omdeployad.

**2026-11-02:** kontaktadressen är nu `kontakt@buildapp.se` (förut `kontakt@orgutveckling.se`). Gäller integritetstexten i src/strings.ts.

**2026-10-17, beroendeuppdatering (lokalt committad, inte pushad).** `npm audit` 9 till 0. Majors: typescript 5.9 till 7.0, vite-plugin-pwa 1.3 till 2.0 (samma manifest och sw.js), @types/node 24 till 26, `@cloudflare/vitest-pool-workers` 0.20 till 0.23 med en `overrides` som ger den rotens wrangler 4.151.1 och miniflare (annars sårbara sharp och undici). Minor: react 19.3, vite 8.3, wrangler 4.151, vitest 4.1.12. vitest 5 väntar på pool-workers (BACKLOG §Beroenden). `npm run check` (119 + 106 tester, worker dry-run), `npm run build` och `npm ci` gröna. En push till main bygger och deployar Pages via `deploy.yml`; Workern deployas bara med `worker:deploy`.

**2026-09-24, audits från aifabriken (`tools/audit-run.mjs`).** Actions: `persist-credentials: false` på checkout i deploy.yml och assortment.yml (zizmor artipacked). Nya auditrader Secrets (pass, tre granskade publika fynd i `.gitleaksignore`) och Actions (pass). Mutation-batch över format, sort, export och local (tester av Antigravity, granskade av Claude): en export-kandidat som raderade fem testfiler i `test/` underkändes vid granskningen och bara dess `src/export.test.ts` togs, med `vi.stubGlobal` i stället för globala tilldelningar. Sorteringsbugg med serveringstemperatur utan siffror rättad (BACKLOG §Mutation). 97 tester, `tsc -b` rent. WCAG-rad: axe 0 fel på buildapp.se/flaskor.

# Handoff: Flaskor

## 2026-11-04: mergat och deployat

PR #2, #3, #4 och #5 mergade till main (23f0a6c, 15f34a4, fda9a23, a929520). Workern deployad med `wrangler deploy`, version 4e64c783, så valideringen från #2 (400 i stället för 500) gäller nu. Pages byggs av pushen. Vid mergen föll två fall i #3:s `shared/sanitize-fields.test.ts` mot #2:s strängare `sanitize`; rättade i 7ed15e4. Valideringen är inte provad mot den deployade Workern med en riktig inloggning.

## 2026-11-04: förbättringsrunda (PR #2, grenen `claude/forbattringar-2026-11-04`)

Bara förbättringar, inga nya funktioner. Inget deployat, ingen D1 rörd, ingen migrering. Grönt före: `npm run check` (188 klienttester, 107 Worker-tester, torrdeploy) och `npm run build`.

- **Beroenden:** `npm audit` 17 till 10, de tre höga borta (wrangler 4.153.0, overriden i pool-workers med miniflare 5.20261023.0-beta och zod 4.6.7, `npm audit fix`). Kvar: workbox-build under vite-plugin-pwa (BACKLOG §Beroenden).
- **Tillgänglighet och 390 px:** axe mot byggd `dist` i gästläge med påhittade rader, tio vyer på 390 och 1 280 px. Före: `label` (tabellens kryssrutor), `scrollable-region-focusable` (prompten i Importera), `page-has-heading-one` (inloggningen) och 6 px horisontell scroll i Barskåpet. Efter: 0 fel, ingen scroll. Namnen i Barskåpet, Önskelistan och tabellen är länkar, så detaljvyn nås med tangentbordet. Gästremsans stängknapp har 44 px tryckyta.
- **Workern:** `sanitize` nekar med 400 det som databasens CHECK och NOT NULL förut nekade med 500 (t.ex. `count: -1`, `name: null`, okänd `kind`). `sanitizeTasting` kräver en riktig kalenderdag. Testerna röda före ändringen. **Kräver `npm run worker:deploy` för att gälla live.**
- Efter: 193 klienttester, 108 Worker-tester, torrdeploy, `npm run build`, `npm ci`.
- **Inte gjort:** CSP via `<meta>` (inloggningen med Google och e-post går inte att prova utan riktiga konton), inloggat läge inte axe-kört, ingen skärmläsare.

## 2026-11-04: mutationstest (PR #3, grenen `claude/mutation-2026-11-04`)

Audit-kolumnen Mutation på de rena logikfiler som inte körts förut. Bara testfiler och `.gitignore` (Stryker-rapporter) ändrade, inget deployat.

- Stryker 9 med command runner mot vitest på `shared/sanitize.ts`, `shared/retry.ts`, `shared/assortment.ts`, `src/sipdeck.ts`: 53,97 % till 99,16 % (239 mutanter). Två kvar, båda likvärdiga (`typeof ... !== 'number'` bredvid `Number.isFinite`/`Number.isInteger`).
- Nya: `shared/sanitize-fields.test.ts` (eget namn, PR #2 lägger till `sanitize.test.ts`), `shared/assortment.test.ts`, två fall i `shared/retry.test.ts`. Ingen bugg hittad.
- TypeScript 7 saknar API:t Stryker skriver om tsconfig med: peka `tsconfigFile` på en fil som inte finns.
- `npm run check`: 209 klienttester, 107 Worker-tester, torrdeploy.
- Vid merge efter #2: två fall i `sanitize-fields.test.ts` antog att null och fri text gick igenom i alla fält; de följer nu #2:s NOT NULL och värdelistor.

## 2026-11-04: backlogrunda (PR #4, grenen `claude/backlog-2026-11-04`)

Från `main`, bredvid #2 och #3 (`git merge-tree` mot båda utan konflikt i koden; posten här och #2:s och #3:s poster ligger på samma ställe, behåll alla). Inget deployat, bara frontend. Backloggens öppna punkter är ägarkontroller, väntande beroenden eller kandidater som refuserats med skäl (sökord per ingrediens, kontoimporten med 40 avsmakningar, taket på `listAllDrinks`), så rundan tog i stället fynd från axe och 390 px i lägen som #2 inte körde.

- Detaljvyn med Ändra öppen saknade h1 (axe `page-has-heading-one`): rubriken står kvar ovanför formuläret.
- Köpt-arket i Önskelistan: prisrutan gick utanför arket på 390 px och "kr" syntes inte (`minmax(0, 1fr)` i rutnätet).
- Plus och minus i Köpt-arket och på den öppnade flaskan i Barskåpet hette "−" och "+" för skärmläsare; nu säger de vad de gör.
- Verifierat: `npm run check` (188 klienttester, 107 Worker-tester, torrdeploy), `npm run build`, axe 0 fel i lägena ovan på 390 och 1 280 px, skärmbilder granskade. Inte provat med skärmläsare.

## 2026-10-27: mutation-tester

Mutation-lanes under dygnet (Gemini 3.8 Flash och Gemini 4 Argon skrev tester, Stryker 10 mätte, Claude granskade): bara testfiler ändrade om inget annat sägs, inga tester borttagna, repots kontrollkedja grön. Poängen per fil står på Mutation-raden i CONTEXT.

## 2026-10-17: Workern och authhost deployade, nattjobbets tester och SRI

- **Worker deployad** på Patriks klartecken: version `2b9301db-942f-49cd-b32a-1703a2f5f08c` (förra `1ff6ff2c`, återställning `npx wrangler rollback`). Kontroll efteråt: `/health` 200, `/api/sipdeck/bottles` 401 utan inloggning, sök 200, `nosniff` på svaren. **Authhost** deployad till Firebase Hosting, `nosniff` syns på `flaskor-d3762.web.app`. Live-sidan laddar Firebase-SDK:n 12.19.0 med SRI (200, inga konsolfel i Chrome). Ägar-QA med riktiga inloggningar är inte gjord.

- `6a5def9` Tre Worker-tester för 2026-10-16:s overifierade delar: produktsidorna äldst kontrollerade först, ett tillfälligt Vivino-fel stämplat 29 dagar bakåt, och en omköad rad efter aldrig kollade viner. Var och en röd när sin rad i `refreshAll` tas bort. Vivino-mocken svarar 503 för vin 503. Ingen bugg i det som testades; ett närliggande fynd (5xx på Systembolagsrader stämplas inte) står i BACKLOG §OWASP-granskning 2026-10-16.
- `c26ddb8` SRI på Firebase-SDK:n via import-mappens `integrity` i `index.html`. Verifierat i Chromium mot byggd `dist`: rätt hash laddar, ändrad hash nekas.
- `npm run check`: 119 klienttester, 106 Worker-tester, torrdeploy. **Workerns källkod är oförändrad sedan `0e7f24c`** (bara tester och testkonfig).

## 2026-10-16: OWASP-rättningarna (Workern deployad 2026-10-17)

Alla fynd från OWASP-granskningen 2026-10-16 rättade (BACKLOG §OWASP-granskning 2026-10-16), gjort i en worktree från `origin/main` och pushat till `main`. Pages bygger frontenden (utloggningen rensar localStorage). Ingen migrering.

- Verifierat: `npm run check` (118 klienttester, 103 Worker-tester, torrdeploy). Tolv skydd prövade ett i taget med en mutant, alla fällde testerna.
- **Val tagna åt Patrik:** dagstak 2 000 skrivningar per konto (en import väger 40, så högst 50 importanrop om dagen), högst 2 000 rader per hushåll, inbjudningskoden byts vid varje inträde och när någon lämnar. En JSON-import större än cirka 1 900 rader stannar nu på 429 och kan fortsättas nästa dygn med Fortsätt importen (inom samma sidladdning).
- SRI på Firebase Auth: gjord 2026-10-17 utan buntning, se ovan.

## 2026-10-06, natt: batchgrenen `batch/2026-10-06` (mergad till `main` och deployad 2026-10-07)

Nattbatch i en egen worktree från `origin/main` (`a1fe068`). **Mergad till `main` och deployad 2026-10-07 på Patriks order** (Pages byggde frontenden, och nattens Actions-körning läser nu skriptet från `main`). Ingen migrering. Workerns beteende är oförändrat (`sanitize` flyttad till `shared/`, samma kod), så ingen Worker-deploy behövs för något på grenen.

- `1fd15c8` **Tillgängligheten i detaljvyn** (BACKLOG §Tillgänglighet P3). `availabilityText` i `src/format.ts` delas av Önskelistan och detaljvyn; priskortet visar raden Tillgänglighet för Systembolagsrader med känd status. Verifierat: `tsc -b`, enhetstest, och i Chromium mot `vite` i gästläge på 1 280 och 390 px (rätt text, ingen rad på en egen rad, Önskelistans text oförändrad).
- `edc1739` **Omförsök i spegelskriptet** (BACKLOG §Spegeln P3). `shared/retry.ts`: tre försök per anrop vid nätavbrott, 429 och 5xx, aldrig vid 4xx; gäller både dumphämtningen och varje `POST /api/assortment`. Verifierat: enhetstest, och skriptet kört mot en lokal låtsasserver som bröt ett anrop och svarade 503 på ett (94 anrop, 92 lyckade, `ok: 27295 rader`). **Overifierat:** en körning i Actions.

- `d4d6f68` **JSON-importen** (BACKLOG §Gästläge och export P2). Skriver användardata, därför granskad av en separat granskare före commit: nej i runda 1, godkänd i runda 3, `npm run check` omkörd före commit (118 klienttester, 100 Worker-tester, torrdeploy). Knappen Importera JSON i exportkortet under Konto, för gäst och konto. `sanitize` och `sanitizeTasting` flyttade oförändrade från `worker/src/db.ts` till `shared/sanitize.ts` så klienten kör samma kontroll (Workerns 100 tester gröna efter flytten). Verifierat: `npm run check`, enhetstester för filen, gästvägen och bitningen till kontot, och i Chromium i gästläge på 390 px: export, rensning, import gav samma tre rader, en fil med `javascript:`-länk nekades och listan stod orörd. **Overifierat:** kontovägen mot en riktig Worker (klienten är testad mot en låtsad `api.importDrinks`, routen har sina egna Worker-tester). **Efter granskningens nej (rättat i runda 2):** bitarna delas också på byte (60 kB, Workern läser 64 kB), 429 väntas ut i stället för att fälla importen, ett avbrott säger hur många flaskor som kom fram och Fortsätt importen skickar bara resten, en flaska som inte ryms i ett anrop nekar hela filen innan något skickats (i stället för att tyst tappa avsmakningar), avsmakningar hängs bara på ett numeriskt och unikt id, och gästen får ett eget felmeddelande. Verifierat: `tsc -b`, 118 klienttester och 100 Worker-tester; de nya testerna för bytedelningen och id-kontrollen faller när respektive rad tas bort. Fortfarande overifierat mot en riktig Worker, och knappen Fortsätt är inte körd i en webbläsare. Kända gränser: samma fil två gånger ger dubbletter; biten som faller på ett nätfel kan ha hunnit fram, så Fortsätt kan dubblera högst den biten (40 rader); raderna att fortsätta med ligger i minnet och försvinner om sidan laddas om; en stor import över 60 bitar tar minuter eftersom taket är 60 anrop per minut.

**Val tagna åt Patrik:** importen lägger till och slår aldrig ihop eller skriver över; en dålig rad fäller hela filen; en flaska med 40 eller fler avsmakningar nekar kontoimporten hellre än att kapas (ny P3 i BACKLOG). Raden visas för alla Systembolagsrader, också ägda (texten säger om flaskan går att köpa igen). `.fl-line` högerställer nu ett värde som bryts på flera rader. Omförsöket byggdes fast punkten sa "om det händer igen": det var litet och ofarligt.

**Hoppat över, med skäl:** inköpshjälpens sökord (ändringen ligger i Sipdecks `drinks.json`, annat repo), dagspris från fler källor och engelska (väntar på ditt ja enligt §Vad som är kvar), streckkod i kameran på iPhone (nytt WASM-beroende, kräver en riktig iPhone), `listAllDrinks` (villkoret "tusentals rader" är inte uppfyllt, och det ändrar nattjobbet), id:n i importsvaret för flaskor med 40 eller fler avsmakningar (punkten skapades av batchen själv och ingen har stött på det), och allt märkt Patrik eller ägar-QA. Backloggen är därmed slut för batchen.

## 2026-10-06: Sipdeck-kopplingen live, ägar-QA återstår

ADR 0001 byggdes i båda repona i chunkläge och **rullades ut 2026-10-06 kl. 17:38 till 18:20 på Patriks ja**, i ordningen nedan. Teknikvalen står i [ADR 0001 §Genomförande](docs/adr/0001-sipdeck-hemma.md), Sipdecks sida i dess `HANDOFF.md`. Den här rubriken är den enda platsen för den gemensamma utrullningsplanen.

**Utrullningen, steg för steg, med kontrollen som kördes:**

1. Säkerhetspunkt. Flaskors Time Travel-bokmärke före migreringen: `000000bd-00000000-000050fc-c8753c7d69268ce4471f571eef342c6a`. Sipdecks D1 exporterad till `C:/dev/sipdeck-backup-fore-hemma.sql` (tre tabeller, 14 rader). Förbrukning före, rullande dygn: Flaskor 221 skrivna och 47 455 lästa rader, Sipdeck 0 och 199.
2. Migrering 0010 körd av Patrik: `sipdeck_code`, `sipdeck_link` och `sipdeck_link_household` finns i molnet.
3. Flaskors Worker `1ff6ff2c` (efter `npm run check`, 100 + 100 tester): `/health` 200, `/api/sipdeck/bottles` 401.
4. Sipdecks Worker `909cc820`: `/state` utan token 401, bindningarna `DB` och `MAIL` oförändrade.
5. Sipdecks frontend, PR #25 squash `cfce434`: `app.js?v=1.28` live, och i Chrome på 390 px öppnar `#/skafferi` Hemma med ett gammalt state, `pantry` och favoriter orörda, inga konsolfel eller 4xx.
6. Flaskors frontend, PR #1 squash `509ac91`, Pages-körning 37494584929 grön, bundeln `index-BlbbYlYs.js`. Gästflödet över de skarpa apparna (`sipdeck/img-src/flaskorshot.cjs` mot buildapp.se) gav `PASS` på 390 och 1 280 px.

Mergarna körde Patrik själv med `!`: klassificeraren nekar Claude `gh pr merge` ("Merge Without Review").

**Flaskors del:** migrering `0010_sipdeck_link.sql` (två nya tabeller, bara tillägg), `worker/src/sipdeck.ts` (engångskod, inlösen, flaskkontrakt v1, frånkoppling, återkallelse), städning i `household.ts` vid hushållsbyte, utträde och raderat konto, kortet Sipdeck under Konto, länken "Se drinkar med det här i Sipdeck" i detaljvyn, `#/lagg-till?q=` för inköpshjälpen, en rad i integritetstexten.

**Verifierat 2026-10-06:** `npm run check` (tsc, 100 enhetstester, 100 Worker-tester varav 15 nya med riktigt signerade token för båda Firebase-projekten, torrdeploy). Migrering 0010 körd mot lokal D1 med riktiga rader. I Chrome mot `vite` + `wrangler dev`, gästläge, 390 och 1 280 px (`sipdeck/img-src/flaskorshot.cjs`, sista raden `PASS`): inköpslänken kör söket, inget sparas före produktvalet, vald produkt hamnar på önskelistan, en önskad flaska saknar Sipdeck-länk, en ägd har den, och länken öppnar rätt drinkar i den lokala Sipdeck.

**Overifierat även efter utrullningen, kräver riktiga konton:** kortet Sipdeck under Konto i en inloggad webbläsare (koden, kopieringen, listan, Koppla från), och hela kedjan med riktiga Firebase-token från båda projekten. Det är ägar-QA nedan.

### Utrullningsordningen (genomförd, kvar som mall för en ny utrullning efter en återställning)

Varje steg är ofarligt för det som redan är live, och ordningen gör att ingen klient någonsin möter en server som saknar det den behöver. Kvotkostnad: migreringen skriver inga rader; en kopplad användare kostar ett Worker-anrop och tre små D1-läsningar per gång Hemma öppnas, högst var femte minut.

1. **Säkerhetspunkt.** Flaskor: notera Time Travel-läget, `npx wrangler d1 time-travel info flaskor` (export går inte, databasen har virtuella tabeller). Sipdeck: `cd C:/dev/sipdeck/worker && npx wrangler d1 export sipdeck --remote --output C:/dev/sipdeck-backup-fore-hemma.sql` (utanför repot: hela Sipdeck-repot publiceras).
2. **Flaskor, migrering 0010.** Patrik kör `! npm run db:migrate:remote` i `C:/dev/flaskor` (klassificeraren stoppar Claude). Kontroll: `npx wrangler d1 execute flaskor --remote --command "SELECT name FROM sqlite_master WHERE name LIKE 'sipdeck_%'"` ger tre namn (två tabeller, ett index).
3. **Flaskor, Worker.** `npm run worker:deploy`. Kontroll: `curl -s -o /dev/null -w "%{http_code}" https://flaskor-api.buildapp.se/api/sipdeck/bottles` ger 401, `/health` ger 200. Gamla frontenden märker inget.
4. **Sipdeck, Worker.** `cd C:/dev/sipdeck/worker && npx wrangler deploy`. Kontroll: `GET /state` utan token ger 401. Inget schema ändras. **Måste ut före Sipdecks frontend**, annars kan en gammal flik radera `home`.
5. **Sipdeck, frontend.** Granska PR:n, vänta in CI (fem webbläsarprojekt), merga till `main`. Kontroll live: `app.js?v=1.28`, `#/skafferi` öppnar Hemma, det gamla skafferiets markeringar finns kvar.
6. **Flaskor, frontend.** Merga PR:n till `main` (Pages). Sist, eftersom dess länkar pekar på Sipdecks nya adresser.
7. **Ägar-QA** nedan.

### Återställning

- **Sipdecks frontend:** revert av mergen på `main`. Gamla appen läser `pantry`, som aldrig rörts. Det som lagts till under Hemma i nya versionen syns inte i den gamla men ligger kvar i `home` och kommer tillbaka vid ny utrullning. Inget raderas.
- **Sipdecks Worker:** låt den ligga. Den är bakåtkompatibel, och rullas den tillbaka medan nya klienter finns kan en gammal klient radera `home`. Måste den bort: frontenden först, sedan `npx wrangler rollback`.
- **Flaskors frontend:** revert av mergen.
- **Flaskors Worker:** `npx wrangler rollback`. Sipdeck-klienten får då 404 utan felkod, behandlar det som ett tillfälligt fel och visar senast hämtade flaskor som inaktuella.
- **Flaskors tabeller:** får ligga kvar, de stör inget. Att ta bort dem (`DROP TABLE sipdeck_link`, `sipdeck_code`) är destruktivt och kräver ett eget ja.
- **Nödbroms utan deploy:** `DELETE FROM sipdeck_link` kopplar från alla; klienterna städar sin cache vid nästa hämtning.

### Ägar-QA efter utrullning

1. Logga in i Flaskor, Konto, **Koppla Sipdeck**, öppna länken i en webbläsare där du är inloggad i Sipdeck, bekräfta. Hemma ska visa hushållets namn och flaskorna.
2. Flaskorna som "Behöver ditt val": välj, och se att bara den flaskan flyttar.
3. Sätt en ginflaska till 0 i Flaskor, tryck Uppdatera i Sipdeck. Finns en till är gin kvar; annars bara om du bockat i gin själv.
4. Koppla från i Sipdeck: flaskorna försvinner, dina egna markeringar står kvar. Koppla igen, och återkalla sedan från Flaskors Konto.
5. partnern kopplar sitt eget Sipdeck-konto till samma hushåll.
6. Telefonen: Hemma i Safari och i hemskärmsappen.
7. Läs relationerna och produktreglerna (nedan) och säg till om något ska ändras.

### Val tagna åt Patrik, 2026-10-06

- **Klassificeringen ligger i Sipdeck, inte i Flaskor.** En ägare av ingrediensbegreppen; Flaskor lämnar bara rader.
- **Ingen bekräftad e-post krävs på Sipdeck-kontot.** Koden från en inloggad, bekräftad Flaskor-medlem är behörigheten.
- **Kopplingen hänger på medlemmen som gav den.** Lämnar hen hushållet försvinner kopplingen, även om andra medlemmar är kvar. De skapar en egen kod.
- **Koppla från är ett tryck utan dialog.** Det går att koppla igen med en ny kod.
- **Öl skickas med i kontraktet men får ingen Sipdeck-länk i detaljvyn.** Ingen drink i katalogen använder öl.
- **Sipdecks e-postadress visas för hushållet** under Konto, så man ser vem som kopplats. Står i integritetstexten.
- **Inköpshjälpens sökord är ingrediensens svenska namn**, se BACKLOG P3.
- **Granskade relationer, min bedömning som du bör läsa:** bara Cointreau uppfyller triple sec. Ersättningar (visas, räknas inte): triple sec för Cointreau; Grand Marnier eller Cointreau för apelsincuraçao; annat torrt bubbel eller prosecco för champagne och tvärtom; rye, Tennessee och bourbon sinsemellan; rökig för skotsk whisky; blanco och reposado; socker eller sockerlag för sockerbit. Vermouth, Chartreuse, romstilar, gin, vodka och crème de cacao hålls isär och det testas.

## 2026-10-04: Sipdeck-kopplingen beslutad, byggöverlämning

Patrik godkände analysens riktning och bad om docs samt en byggprompt till Claude. [ADR 0001](docs/adr/0001-sipdeck-hemma.md) är gemensam specifikation; beslut 7 är reviderat och arbetsstegen finns i BACKLOG. Endast dokumentation ändrad. Befintlig ägar-QA nedan kvarstår. Nästa session behöver tillgång till båda repona och använder lokal testdata; läsning av Sipdecks produktions-D1 är ingen byggförutsättning. Ingen produktionspublicering är godkänd av denna docs-beställning.

**2026-09-24, mutation-lane från aifabriken.** Stryker på `src/importParse.ts`: 61,33 % till 74,00 %. Testerna i `src/importParse.test.ts` skrevs av Antigravity (Gemini 3.1 Pro High) i en worktree, granskade av Claude; en testrad som låste en bugg (pris "abc" blir 0) togs bort och buggen står i BACKLOG §Mutation 2026-09-24. Buggen rättad samma dag (`num` i `importParse.ts` kräver en siffra, test sett rött före). `npm test` 74/74, check och build gröna.

**2026-09-24, före länkar på vinforum.** Genomgång av vad som krävs: inloggningen (§2026-09-23 steg 3 och 4, plus gäst till konto), nattens skrivningar och integritetstexten. Engelska, Sipdeck-synk, iPhone-streckkod och JSON-import väntar. Byggt i chunkläge:

- `562f688` **Natten skriver bara ändringar.** `refreshAll` gjorde en `UPDATE` per rad och natt även utan ändring (`price_checked_at`); vid 200 användare med 50 flaskor 10 % av kontots D1-skrivkvot, som Sipdeck delar. Nu hoppas en rad över när bara datumet skiljer och det är yngre än 7 dagar (`unchanged`). Returen har `written`. Testet bevisat rött utan rättningen. Worker `bebf126f`.
- `6f1bc44` **Integritetstexten** har personuppgiftsansvarig och kontakt, samma som buildapp.se/integritet: Patrik Löfgren, Umeå, kontakt@orgutveckling.se. Live i bundeln.
- **Overifierat:** hur en cron-körning klarar tusentals rader (en D1-fråga per ändrad rad i följd). Titta på förbrukningen (`npx wrangler d1 info flaskor`) och Worker-anropen samma kväll som länken går ut; 100 000 anrop per dygn delas av kontot.

**2026-09-23, mot en publik dörr på buildapp.se.** Tre steg före dörren: egen authDomain, SDK-bytet, gäst till konto provat på riktigt.

- **SDK 12.19.0** (`14c15dd`, Pages grön, live-bundeln `index-61NdqnYw.js` bär `firebasejs/12.19.0`). Verifierat: `npm run check` grönt, lokalt i Chromium laddas båda modulerna och en påhittad inloggning ger "Fel e-post eller lösenord.". **Overifierat:** en lyckad inloggning.
- **authDomain `flaskor.buildapp.se`, halvvägs.** `authhost/` (Beefcake-mönstret) deployad till Firebase Hosting, `https://flaskor-d3762.web.app`. Registreringen av custom domain via Hosting-API:t stoppades av klassificeraren (kräver firebase-tools token). Kvar, i ordning:
  1. **Patrik:** Add custom domain `flaskor.buildapp.se`: https://console.firebase.google.com/project/flaskor-d3762/hosting/sites/flaskor-d3762 . Ge Claude CNAME- och TXT-värdena konsolen visar.
  2. ~~Claude: DNS~~: gjort 2026-09-23. Patrik lade till domänen i konsolen, som bara bad om en CNAME `flaskor` → `flaskor-d3762.web.app` (DNS only, inlagd via Cloudflare-API:t). Certifikatet var klart kl. 19:01 (handlern svarar 200). Fälla: lokala resolvern cachade NXDOMAIN från en tidigare uppslagning, testa med `curl --resolve flaskor.buildapp.se:443:199.36.158.100`.
  3. **Patrik:** `flaskor.buildapp.se` under Authorized domains: https://console.firebase.google.com/project/flaskor-d3762/authentication/settings , och `https://flaskor.buildapp.se/__/auth/handler` under Authorized redirect URIs på webbklienten: https://console.cloud.google.com/apis/credentials?project=flaskor-d3762
  4. ~~Claude: authDomain och dörren~~: gjort kl. 19:10. Patrik lade till domänen, redirect URI:n och JavaScript origin `https://flaskor.buildapp.se`. `authDomain` bytt, Pages grön, live-bundeln bär domänen. Klick på Google live öppnar `flaskor.buildapp.se/__/auth/handler` och sedan Googles inloggningssida med `redirect_uri` godtagen och `context_uri=buildapp.se`. Dörren pushad (`27d4dc5`), live på buildapp.se, Flaskor i sitemappen. **Overifierat:** en fullständig Google-inloggning.
- **Gäst till konto** med ett riktigt nytt konto: BACKLOG P3, Patriks.

**2026-09-16 kl. 18:10, förstainloggningens race rättat** (`2384e1f`, Worker `3cbae156`): klienten laddar konto och flaskor parallellt, båda anropen såg inget medlemskap och skapade var sitt hushåll; medlemsraden vann bara en av dem, det andra hushållet blev föräldralöst (rad 2 och 3 i molnet från Patriks inloggning). Nu raderar förloraren sitt eget hushåll när `INSERT INTO member` skrev 0 rader. Testet anropar `householdOf` två gånger i `Promise.all` (HTTP-anrop via `SELF.fetch` körs i tur och ordning i testmiljön och visar aldrig racet); bevisat rött utan rättningen, grönt med. Hushåll 2 och 3 raderade i molnet på Patriks ja med skyddad DELETE (bara utan medlem och flaskor); kvar: hushåll 1, en medlem, 60 flaskor.

**2026-09-16 kl. 16:10, OG-bilden:** Första raden bytt: Moët & Chandon Brut Impérial (Okänt, 559 kr) ersatt med Barolo Bussia 2021 (Poderi Colla, Vänta · 2028–2036, 429 kr), så bilden visar en av varje pilltillstånd (Vänta/Drick/Snart) i stället för två okända. Bytt genom att rendera bara den nya raden i en headless webbläsare (samma typsnitt/toner) och klistra in pixel-exakt på originalbilden (`public/og-image.png`), resten orörd. Titeln i sidopanelen länkar sedan tidigare på kvällen till Källaren (commit 8d3e5dd). Verifierat: `npm run check` (tsc, 72 + 85 tester, torrdeploy), zoomad pixelkoll av fogen mellan rad 1 och rad 2 (ingen synlig skarv), `og-image.png` fortfarande 1200×630 RGB PNG.

**2026-09-16 kl. 16:10, grindkodsgrenen borta och titeln klickbar** (`8d3e5dd`, Pages via CI, Worker `8c940b75`): `joinHousehold` tar bara inbjudningskod, klientens autoinloggning med sparad grindkod ersatt av `clearGate()`, testet vänt (grindkoden ger 404). Titeln i sidnavigeringen är `<a href="#/">`: ändringen låg ocommittad i arbetsträdet sedan okänd session, därför "fortfarande inte klickbar" live. Verifierat live med Playwright: `<a>` i appen, klick från Konto ger `#/`. **Omdöpt 2026-09-16 kl. 16:30: `GATE_CODE` heter `SERVICE_TOKEN`** (Worker, tester, skript, workflow `FLASKOR_SERVICE_TOKEN`, `.dev.vars`), **roterad kl. 17:40 av Patrik** (`SERVICE_TOKEN` i Workern, `FLASKOR_SERVICE_TOKEN` i Actions, `.dev.vars`, gamla Actions-hemligheten borta), Worker deployad `27a4d7cc`, verifierat live: ny nyckel 200 på `/api/drinks`, fel eller ingen 401. Workerns gamla `GATE_CODE` raderad kl. 17:50 (`wrangler secret delete` utan `--force`, flaggan finns inte i 4.132). Kommandot som kördes:

```
NEW=$(openssl rand -hex 16); printf '%s' "$NEW" | npx wrangler secret put SERVICE_TOKEN; gh secret set FLASKOR_SERVICE_TOKEN -R buildapp-se/flaskor --body "$NEW"; sed -i "s/^SERVICE_TOKEN=.*/SERVICE_TOKEN=$NEW/" .dev.vars; npx wrangler secret delete GATE_CODE --force; gh secret delete FLASKOR_GATE_CODE -R buildapp-se/flaskor
```

**2026-09-16 kl. 15:40, Patrik i hushåll 1:** Google-inloggningen skapade hushåll 2 (tomt) eftersom webbläsaren saknade grindkoden. Medlemsraden flyttad till hushåll 1 med `wrangler d1 execute --remote` (Cloudflare-MCP:n stoppades av klassificeraren), verifierat: 60 rader synliga. Hushåll 2 ligger kvar tomt. partnerns konto återstår.

**2026-09-16, granskningsbatchen (chunkläge):** tak per textfält och på
kroppen (`readJson`), dagstak på Gemini-foton i `sb_meta` (`countScan`),
500-svar utan detaljer, produkt-id bara siffror, Caviste bara https utan
omdirigering, CSV-formeltecken neutraliserade, localhost-ursprungen flyttade
till `.dev.vars`, 44 px på textknapparna och en primär knapp på grinden,
wrangler 4.132. Fyra commits `7727340` till `32e7505`, `npm run check` grönt
(72 + 85 tester). Pages via CI, Workern deployad för hand. **Inte gjort:**
grindkodens tre roller (medlemstabellen är tom, rotationen kräver ditt ja) och
Firebase SDK-bytet (kräver inloggningstest).

Senast uppdaterad: 2026-09-15, tredje omgången. **Gästläge och export** (Patrik: leka runt utan konto, spara lokalt, logga in för det som kräver synk, med förklaring och påminnelser; plus export i JSON och CSV). Commits `c0df8e0` Worker och `891feea` klient, Worker `a8d81a81`, Pages 34985232885 grön, bundeln `index-Dg_xJSRg.js`.

- **Worker:** uppslagen `/api/systembolaget`, `/api/search`, `/api/caviste`, `/api/vivino` svarar utan `Authorization`, med `LOOKUP_LIMIT` per IP. `POST /api/drinks/import` (en gästs rader med avsmakningar, högst 40 per anrop, allt kontrolleras innan något skrivs) och `GET /api/export`.
- **Klient:** `src/local.ts` är en backend med samma metoder som `api`; `StoreProvider` tar `guest`. Kortet `Locked` på skanning, lagersaldo (detaljvyn och Önskelistan) och uppdatera-knappen. Rad överst i varje vy, påminnelse efter sparning 1, 5, 10 och så vidare, Konto-flik för gäst med jämförelse, export och "Rensa lokal data". Vid inloggning laddas lokala rader upp om hushållet är tomt, annars frågar Konto. Export JSON och CSV (semikolon, decimalkomma, BOM) för både gäst och konto.

Verifierat: `npm run check` (tsc, 71 enhetstester varav nya för CSV och uppladdningens bitar, 83 Worker-tester varav nya för uppslag utan konto, tak per IP, import och export, torrdeploy), och i Chromium mot `vite dev` + `wrangler dev`: Prova utan konto, artikelnummer 7562401 slaget utan konto och sparat till källaren, påminnelsen visad, plus och en avsmakning sparade lokalt och kvar efter omladdning, låsen på skanning, lager och uppdatera öppnas på tryck, båda exporterna med rätt innehåll (JSON 1 rad och 1 avsmakning, CSV med BOM som byte EF BB BF), "Logga in eller skapa konto" visar att flaskan följer med, tillbaka till gäst med datan kvar, 390 px. Live: uppslag utan konto 200, `/api/drinks` och `/api/scan` utan konto 401, bundeln bär texterna. **Overifierat:** uppladdningen vid en riktig inloggning (bitningen är enhetstestad, routen Worker-testad).

Tidigare samma dag: **Öppen för fler hushåll** (batch-läge, Patrik: "Jag har tänkt att dela den på ai-forum och i framtiden vinälskar-forum"). Tre commits plus docs, **live 2026-09-15 kl. 14:45 utom själva inloggningen** (den väntar på webbappens nycklar, se §Nästa steg 00):

1. `6e61858` **Worker.** Firebase ID-token verifieras mot Googles nycklar med `jose` (som Beefcake), bekräftad e-post krävs. `member` knyter uid till hushåll; ett nytt konto får ett eget tomt hushåll vid första anropet. `GET /api/me`, `PATCH /api/household`, `POST /api/household/join` (inbjudningskod, eller den gamla grindkoden för hushåll 1; 409 om det egna hushållet har rader), `DELETE /api/me` (hushållet med rader och loggar försvinner när ingen annan är kvar, aldrig hushåll 1). Grindkoden är kvar som tjänsteåtkomst till hushåll 1, och `refresh-all` och `assortment` nekar nu konton (403). Rate Limiting-bindningen: 10 per minut på skanning och gå med, 60 per minut på uppslag och nya rader. Listfrågan och loggaggregatet begränsas till hushållet så sidladdningen inte läser andras rader.
2. `fafc1ee` **Klient.** Inloggningskort (Google först, e-post med registrering, glömt lösenord, bekräftelsevy), kontovy `#/konto` (femte platsen i navigeringen) med hushållsnamn, medlemmar, inbjudningskod, gå med, logga ut, radera konto, integritetstext. **Inloggningen är av tills `apiKey` står i `src/config.ts`**; tom nyckel ger grindkoden som förut, så en push utan nyckel ändrar bara att Konto finns. En webbläsare med sparad grindkod går med i hushåll 1 vid första inloggningen utan klick och glömmer koden. Firebase-SDK:n cachas av service workern, annars startar PWA:n inte utan nät.
3. `62730d7` **FTS5 i spegeln** (migrering 0009). Contentless, `columnsize=0`, `detail=none`, artikelnumret som rowid, triggers för insert, delete och ändrad söktext. Lokalt mot 27 035 rader: cirka 300 skuggrader, "barolo" 386 träffar som LIKE, "glenlivet 12" rätt flaska. Ordstart i stället för delsträng. `upsertAssortment` räknar via `RETURNING` eftersom `meta.changes` nu tar med indexets rader.

Verifierat: `npm run check` (tsc, 65 enhetstester, 79 Worker-tester varav 12 nya i `worker/test/auth.test.ts` med riktigt RS256-signerade token mot en testnyckel, torrdeploy), migrering 0008 och 0009 mot lokal D1 med riktiga data, och i Chromium mot `vite dev` + `wrangler dev`: kontovyn i grindläge på 1 280 och 390 px, och inloggningskortet med en tillfällig nyckel (SDK:n laddades, ingen användare, kortet visades; nyckeln återställd). **I molnet samma eftermiddag** (Patrik: "om du är säker på att det bara kommer att bli 27% så kör"): kostnaden mättes först i molnet med ett tillfälligt index över 1 000 rader (1 000 skrivna, samma som lokalt, indexet borttaget), dygnets skrivningar lästa för alla sju databaser (cirka 1 400), säkerhetskopia `backup-before-0008.sql` i sessionens scratchpad (26 810 rader, 60 drink), `migrations apply --remote` gav 0008 och 0009 ✅. Kontroll: hushåll 1 har inbjudningskod, 3 triggers, "barolo" 380 träffar i indexet, 60 rader kvar. `rows_written_24h` för flaskor gick från 1 025 till 27 781, alltså cirka 26 750 för fyllningen. Worker `20fd7bc3` deployad (Rate Limiting-bindningarna godtogs på gratisplanen), live: `/api/me` med grindkoden ger hushåll 1, `/api/drinks` 60 rader, falsk token 401, sök 10 träffar. Pages-körning 34970846664 grön, bundeln `index-9qwUTQcI.js` bär kontovyn. **Overifierat:** en riktig inloggning, och spegelsöket via Workern live (bara via SQL, eftersom Systembolagets sök svarade).

**Rättat på vägen:** integritetstexten sa först att Google får träna på etikettfotona. Googles villkor säger motsatsen för EES även på gratisnivån (kollat 2026-09-15), texten säger nu det.

Tidigare samma dag: **Minus och plus i tabellens Antal-kolumn** (Patriks P0 under BACKLOG §Captured). `CellarTable` fick propen `onPatch`; skickas den visar Antal `[−] 3 [+]`, samma patch som listans `CountStepper`. Källaren och Barskåpet skickar den, Önskelistan har ingen Antal-kolumn. Radklick ignorerar nu knappar, så minus öppnar inte detaljvyn. Verifierat: `npm run check` (tsc, 65 enhetstester, 67 Worker-tester, torrdeploy) och i Chromium mot `vite dev` + `wrangler dev`: plus gav 3 till 4, minus tillbaka till 3, sparat i lokal D1, adressen oförändrad, radhöjden 49 px; 19 steppers i Barskåpets tabell. Ikonerna: Patrik 2026-09-15, "ikonerna är lösta".

**Nattens spegelkörning 2026-09-14 kl. 08:34 bekräftar D1-fixen (§Nästa steg 0c):** "ok: 26737 rader speglade (2 ändrade, 166 utgångna borttagna) på 33 s". D1-panelens Rows written är inte avläst.

Tidigare: Senast uppdaterad: 2026-09-13. **Tillgängligheten i Önskelistan** (commits `7fa58a7` kod, `7ea35d3` ikoner, pushade; Pages-bygget går på push). Patrik: "Tillfälligt slut" går inte att tolka. Fyndet: alla 19 Systembolagsrader stod som `temporarily_out` eftersom dumpen har `isTemporaryOutOfStock: true` på samtliga 26 903 rader (produktsidan säger `false` för samma vara). Byggt: spegeln ignorerar flaggan, `sb_assortment` på raden, `availability` vidgad med `supplier_out` och `sold_out`, Önskelistan skriver "sortiment · status". Migrering `0007_availability.sql` bygger om `drink` (vidgad CHECK) **och** `tasting`, se §Fällor. Verifierat: `npm run check` (tsc, 65 enhetstester, 66 Worker-tester, torrdeploy) och migreringen mot en lokal D1 med en seedad rad plus avsmakning: båda kvar, inga spår av `drink_old`, båda indexen, kaskadraderingen fungerar. **Klart kl. 17:30 samma dag:** Patrik körde migrering 0007 i molnet (11 kommandon, 60 drink-rader och 0 tasting-rader före och efter, samma som säkerhetskopian), Worker `be3892f7` deployad, spegeln körd om, refresh-all gav `refreshed 19, mirrored 19, failed 0`. **Fälla på vägen:** första körningen gav `sb_assortment` null på alla 19 trots att koden skrev kolumnen. Nattskriptet slimmar varje dumprad till `DUMP_FIELDS` i `shared/assortment.ts` innan den postas, och listan fick aldrig `assortment` och `isSupplierTemporaryNotAvailable` i går, så Workerns `fromDump` såg dem inte. Testet fångade det inte eftersom det matade `fromDump` med råa fält. Fix `c2258fa`: fälten i listan, `slim` flyttad till `shared/`, testet kör `fromDump(slim(rad))` och bevisat att det faller utan fixen. Efter ny spegelkörning: 11 FS, 5 BS i lager, 2 BS slut hos leverantören, 1 TSLS. Live-bundeln `index-BNSW87ti.js` bär texterna; webbläsarkontrollen är Patriks. Säkerhetskopia av molndatabasen före migreringen ligger i sessionens scratchpad (`backup-before-0007.sql`, 26 975 rader).

Tidigare: 2026-09-12. **Spegeln av Systembolagets sortiment** (commits `8890ca7`, `558e67d`, `d344980`, migrering `0006_sb_product.sql` körd i molnet, Worker `4fadb2e4`). Bakgrund: Systembolaget sa nej till officiell API-åtkomst, så de inofficiella vägarna (frontendnyckeln, produktsidan) är de enda, och de ska tåla både att nyckeln dör och många användare. Chunk-läge på "kör".

- **Spegeln** är tabellen `sb_product` (artikelnummer, söktext, hela produkten som vår `Product`-JSON, körningsstämpel) plus `sb_meta` med `imported_at`. Källa: tredjepartsdumpen `susbolaget.emrik.org/v1/products` (C4illin/systembolaget-data, 27 035 rader, förnyad 03:00). **Workern läser inte dumpen själv**: första versionen strömmade 100 MB i cronen och dog på Cloudflares fel 1102 efter 2 s CPU och 9 000 rader. Kontot är på gratisplanen (bekräftat av Cloudflares kvotmail samma dag). I stället laddar `scripts/assortment.ts` dumpen i GitHub Actions (`.github/workflows/assortment.yml`, 01:30 UTC) och postar 300 rader åt gången till `POST /api/assortment`, sist `done` som rensar äldre körningar och stämplar spegeln. Kört mot molnet för hand: 27 035 rader på 9 s, 92 anrop, högst 15 ms CPU per anrop.
- **Reserv:** `GET /api/search` och skanningens sök går till Systembolaget först och till spegeln när nyckeln svarar 401/403/429/5xx (`searchOrMirror`, `scanSearchOrMirror` i `worker/src/index.ts`). `GET /api/systembolaget` och alla produktuppslag går till spegeln när produktsidan svarar 5xx eller inte nås; en 404 förblir 404 så spegeln aldrig återupplivar en utgången vara (`productOrMirror`). Lagersaldo har ingen reserv, bara Systembolaget vet det.
- **Cache API** (`worker/src/cache.ts`): sök 30 minuter (Systembolagets egen `max-age`), lager 10 minuter. Live: 361 ms, sedan 98 och 69 ms. Lokalt lasttest: 200 samtidiga sökningar på 10 frågor, alla 200, kall cache 86 ms i snitt, varm 5 ms.
- **Natten** (beslut 23): `refreshAll` läser pris, årgång och tillgänglighet ur spegeln när den är yngre än 36 timmar, och hämtar produktsidan bara för nummer spegeln saknar; taket på 50 gäller bara sidhämtningarna. Live: `POST /api/refresh-all` gav `refreshed 19, mirrored 19, failed 0` på 0,98 s. Cronen kör oförändrat 04:00 svensk sommartid.

Verifierat: `npm run check` (tsc, 65 enhetstester, 65 Worker-tester varav 13 nya i `worker/test/assortment.test.ts`, torrdeploy), `wrangler dev` med riktig dump lokalt, och i molnet enligt ovan: `sb_product` 27 035 rader med en enda körningsstämpel, `sb_meta.imported_at` satt. **Ovanpå gratisplanen:** D1 har 100 000 skrivna och 5 miljoner lästa rader per dygn för hela kontot. Nattens import kostade 54 000 skrivningar med `INSERT OR REPLACE` (två per rad), sedan `fd88043` (2026-09-13) bara de rader som ändrats, se §Nästa steg 0c. Spegelns LIKE-sök läser alla 27 035 rader per fråga, så 185 reservsökningar på ett dygn tömmer läsbudgeten: därför BACKLOG §Spegeln P2 om FTS5.

Tidigare: 2026-09-09, femte omgången. **Senast drucken i listan och som sortering** (commit `7438253`, Worker `e84feecd`, Pages-körning 34358196558 grön, bundeln `index-g4ZeS_U2.js`; ingen migrering, ingen schemaändring). Backloggens sista fria punkt: loggen syntes bara i detaljvyn, och den byggdes i morse med noteringen att ett flöde kräver att loggen följer med i `GET /api/drinks`.

- **Listfrågan bär aggregatet.** En LEFT JOIN ger `last_drunk_on`, `last_rating` och `tasting_count` per rad, alltså ett anrop för hela listan i stället för ett per rad. Fälten är läsfält: de finns inte som kolumner på `drink` och går inte att skriva.
- **Raden visar "Drucken 30 aug 2026 ★★★★★ · 2 ggr"** i Källaren och Barskåpet. Tabellen har kolumnen Drucken, dold från start. Önskelistan har egen radmarkup och visar inget: en vara du inte äger har sällan en logg.
- **Flödet blev sorteringen.** "Senast drucken" fallande *är* "vad drack vi sist", och kostade varken route, vy eller plats i navigeringen.
- **Betyget hör till rätt rad.** `MAX(drunk_on)` med `rating` som naken kolumn ger SQLite-garanterat betyget från just den raden. Verifierat med två anteckningar på samma vin: 3 den 5 januari och 5 den 30 augusti gav 5, inte 3.
- **Cronen är verifierad i molnet** (beslut 23, öppen sedan 2026-09-05): 19 rader bär `price_checked_at` kl. 04:00 och 04:01 svensk tid i dag (02:00 UTC), vilket är schemat `0 2 * * *`. Ingen kodändring, bara belägget.
- **Ändra-formulärets Vivino-länk och bildlänk är nu kontrollerade i webbläsaren**, det som stod som ogjort efter förmiddagens omgång: bildlänken ändrades i formuläret och lästes tillbaka ur databasen.

Verifierat: `npm run check` (tsc, 65 enhetstester, 52 Worker-tester, torrdeploy), hela flödet i Chromium på 1 280 och 390 px mot `vite dev` + `wrangler dev` med två riktiga anteckningar, och efter deploy mot molnet: en anteckning skriven på rad 1, sedd på raden i Källaren live under sorteringen "Senast drucken", och borttagen igen tillsammans med testraden på rad 22. Databasen är tillbaka utan avsmakningar.

**Sidofynd, inte åtgärdat:** ett 404 i konsolen live på `product-cdn.systembolaget.se/productimages/516/516_200.webp`. En seedad rad bär en gissad bildadress för en produkt utan bild. Samma klass av fel som `Product.hasImage` löste för skanningen 2026-09-08, men på en gammal rad. Rättas med en bildlänk i Ändra, eller genom att nollställa `image_url` på rader vars bild svarar 404.

Tidigare samma dag: fjärde omgången. **Kolla lagret för hela Önskelistan i vald butik** (commit `7a45a81`, Pages-körning 34353704189 grön, bundeln `index-CD0y5EKs.js`; ingen Worker-ändring, ingen migrering). Det är hela poängen med lagersaldot: vad av det jag vill ha kan jag köpa i dag. Punkten låg som P3 i morse med motiveringen att ett anrop per rad vid varje sidladdning var för mycket. Invändningen gällde automatiken, inte funktionen: nu sker det på en knapp, fyra åt gången, samma mönster som bulkimportens uppslag av artikelnummer, och utan ny route.

- Önskelistan har en butiksrad (samma sparade butik som detaljvyn), knappen "Kolla lagret för alla N", en summering ("3 av 5 finns i butiken") och en saldorad med hyllplats per vara.
- **Resultatet lever i minnet, inte i databasen.** Saldot åldras på timmar och ska inte se ut som ett faktum efter en omladdning.
- En rad som misslyckas hoppas över i stället för att sänka hela körningen.
- Verifierat i Chromium mot skarpa Systembolagsdata: fem varor, tre i lager med hyllplats, två som butiken inte för.

Tidigare samma dag: tredje omgången. **Caviste-import via produktlänk (beslut 6) och drucken-logg (beslut 16)**, båda byggda, verifierade och live (commits `358f532` och `d8e7e74`, migrering 0005 körd i molnet, Worker `ab709a53`, Pages-körning 34340681913 grön, bundeln `index-DUDPN5ca.js`). Båda stod som "senare" i backloggen, ingendera var bortvald.

1. **Caviste-import.** Klistra in lådans länk i Lägg till, välj vinet, spara. Sidan bär hela raden per vin i en tabell längst ner, så antal, årgång, namn, pris, typ, ursprung, druvor, alkohol, drickfönster, serveringstemperatur, karaffering, smaknot och matförslag kommer med. Det är samma fält som Excel-raderna hade, utan att någon skriver av dem. Varje vin får sin egen flaskbild ur radens cell, så bildvalsgissningen från i morse (`scripts/caviste.ts`) behövs inte här.
   - **Sidformatet varierar mellan lådor.** CAV0143 har en extra `<em>` runt faktarutan, CAV0179 inte. Första versionen läste den inre taggen och gav tomma fält på CAV0179. Nu plockas fälten ur hela specen. Båda sidorna är verifierade mot skarpa anrop, och CAV0143 ligger som fixtur.
   - **"Direkt till källaren" sparar lådans antal** (2 flaskor Brouilly blir 2), inte alltid 1 som förut. Övriga vägar ger fortfarande 1.
2. **Drucken-logg.** Detaljvyn har ett block "Drucket": datum, betyg 1 till 5 och kommentar, senast druckna först. Egen tabell (migrering 0005) eftersom en rad kan drickas många gånger.
   - **"Drack en" är oförändrad.** Beslut 16 säger uttryckligen ingen ruta och inget betyg vid nedräkningen. Friktion vid fel tillfälle är precis varför loggar slutar användas, så anteckningen skrivs när man faktiskt har en åsikt, gärna i efterhand.
   - Loggen syns bara i detaljvyn. Att visa den i listan eller som ett "senast druckna"-flöde kräver att den följer med i `GET /api/drinks`; backlog P3.

Verifierat: `npm run check` (tsc, 64 enhetstester, 51 Worker-tester, torrdeploy), Caviste-importen mot två riktiga sidor i `wrangler dev`, hela flödet i Chromium (klistrade in CAV0179, valde Brouilly, sparade till källaren med 2 flaskor, antecknade betyg 4 med kommentar och såg den i listan), och efter deploy mot molnet: CAV0143 gav lådans tre viner med druvor och pris, och en anteckning skrevs, lästes och togs bort igen på rad 22.

## Val tagna åt Patrik, 2026-09-09 (senast drucken)

- **Sorteringen i stället för en egen vy.** Backloggen skrev "ett senast druckna-flöde över hela källaren"; Källaren har redan sök, chips och sortering, så flödet är en nyckel till i selecten. En vy till hade betytt en nav-plats till för något som visas en gång i veckan.
- **Aggregat i listfrågan, inte hela loggen.** Listan får senaste raden och antalet, inte varje anteckning. Hela loggen är fortfarande detaljvyns, och `GET /api/drinks` svarar lika snabbt som förut.
- **Tre läsfält på `Drink`, inga nya kolumner.** De räknas fram vid läsning, så de kan aldrig bli inaktuella, och `DrinkInput` utesluter dem så ingen kan råka skriva dem.
- **Kolumnen Drucken är dold från start.** Tabellen har redan tolv kolumner; den som vill se loggen slår på den, som Region och Druvor.
- **Önskelistan fick inget.** Den har egen radmarkup, och en vara man inte äger har sällan druckits.

## Val tagna åt Patrik, 2026-09-09 (Caviste-import och drucken-logg)

- **En låda visas som en vallista, inte som en rad.** Lådorna innehåller olika viner i olika antal, och en sammanslagen rad hade varit fel i källaren. Ett vin i taget, med lådans antal.
- **Loggen kopplas inte till "Drack en".** Se ovan; beslut 16 är uttryckligt.
- **Loggen hämtas per rad när detaljvyn öppnas**, inte i den globala listan. Den syns bara där.
- **Betyget är ett heltal 1 till 5**, inte halvor, och kontrolleras i Workern. Vivinos snitt är decimaltal, men ett eget betyg satt med fem knappar ska inte vara det.
- **Fältet `taste` heter "Smak enligt Caviste"** på caviste-rader. Etiketten sa "Smak enligt Systembolaget" på allt, vilket blev synligt fel så fort importen fanns.

Tidigare samma dag: andra omgången. **Backloggens två sista P3-punkter byggda och live** (commit `fc396b5`, migrering 0004 körd i molnet, Worker `676db653`, Pages-körning 34338316835 grön, bundeln `index-DHb9O-IJ.js`). Båda stod som blockerade av att Systembolagets frontendnyckel inte gick att få tag på. Den kom in i repot 2026-09-08 för skanningen och räcker till båda; den behövde aldrig grävas ur deras JS-bundle.

1. **Lagersaldo i vald butik, med hyllplats.** `GET /api/stock?drink=&store=` svarar `{store, stock, shelf, in_assortment}`, och detaljvyn visar "5 st, hylla 18-03-02". Butiken väljs en gång med en sökruta över alla 455 butiker och sparas i `localStorage`; saldot hämtas på knapptryck.
   - **Fällan, och varför migrering 0004 finns:** uppslaget sker på Systembolagets interna `productId`, inte artikelnumret. Artikelnumret svarar 200 med `stock: 0` och `isInStoreAssortment: false` på varje butik, alltså ett tyst fel svar. Raden bär nu `sb_product_id`, satt vid import, vid nattens uppdatering och vid första lagerfrågan på en gammal rad.
   - **Butikslistan** genereras med `npm run stores` ur `sitemap-butiker.xml` (butiksnumret står sist i sökvägen) plus varje butikssidas titel, eftersom slugen tappat å, ä och ö ("umea"). 455 butiker, 27 kB, i bundeln: appen är en PWA. Skriptet gör 455 sidhämtningar, åtta i taget, och tar ett par minuter. Kör om det när en butik öppnar eller stänger.
2. **Sök på namn hos Systembolaget.** `GET /api/search?q=` ger samma kandidatlista som skanningen, utan omrankning. I Lägg till delar namnet ruta med artikelnummer, streckkod och länkar: rena bokstäver går direkt till söket, en fråga med siffror provar artikelnumret först och faller tillbaka på söket när det svarar 400.

Verifierat: `npm run check` (tsc, 52 enhetstester, 44 Worker-tester, `wrangler deploy --dry-run`), båda routerna mot skarpa Systembolagsdata i `wrangler dev`, hela flödet i Chromium på 390 och 1 280 px mot `vite dev` (sökte "Kahlua", valde kandidat, sparade, valde butiken Umeå Rådhusesplanaden, fick 5 st och hyllplats), och efter deploy mot molnet: `/api/search?q=Barolo` gav 10 träffar, `/api/stock` gav 9 st och hylla 08-12-01 och sparade `sb_product_id` på raden.

**Medvetet inte byggt:** lagersaldo per rad i Önskelistan. Det hade blivit ett anrop per rad mot Systembolaget vid varje sidladdning, och kräver köhantering eller cache först. Backlog P3.

## Val tagna åt Patrik, 2026-09-09 (lager och namnsök)

- **Butiken sparas per webbläsare, inte i databasen.** hushållet handlar inte nödvändigtvis i samma butik, och det är ett vyval som allt annat i `localStorage`.
- **Saldot hämtas på knapptryck**, inte när detaljvyn öppnas. Ett anrop när du faktiskt undrar, i stället för ett per sidvisning.
- **Hela butikslistan följer med**, inte bara Umeås fyra. Samma kod, och den är rätt även när ni är någon annanstans.
- **Namnsöket rankar inte om träffarna.** Skanningen rankar för att den gissar åt användaren; här har användaren skrivit frågan själv, och då är sökmotorns ordning bättre än vår.
- **`sb_product_id` fylls i vid behov i stället för genom en engångsbackfill.** Nattens uppdatering tar ändå alla Systembolagsrader inom några dygn, och en rad du frågar om fyller i sig direkt.

Tidigare samma dag: Två fixar byggda, verifierade och live (commits `57e2fc9` och `9288665`, Worker `bddd8cb2`, Pages-körning 34334402505 grön):

1. **Vivino-länken är pinnad.** En rad med sparad `vivino_url` hämtar betyget från just den vinsidan; bara rader utan länk söker på namnet. Förut sökte nattens cron alltid om på namnet och kunde skriva tillbaka fel vin över en länk rättad för hand. `refreshVivino()` i `worker/src/vivino.ts`, använd av både `refreshDrink` och `refreshAll`. Vinsidan är dessutom en bråkdel av söksidans 1,7 MB. Verifierat live: `POST /api/drinks/1/refresh` behöll länken och svarade på 1 sekund, `id 2` (Buondonno) gav 3,9 av 3 350 röster.
2. **Vivino-länk och bildlänk går att ändra i Ändra.** Ändrad Vivino-länk hämtar betyget direkt i stället för att vänta till natten. Förut krävdes ett PATCH-anrop för hand.
3. **Caviste-bilderna rättade.** Seeden tog sidans första `CAV<nr>`-bild, vilket blev den liggande bannern eller gruppbilden på hela paketet. `pickCavisteImage()` i `scripts/caviste.ts` rankar på ord ur vinnamnet i filnamnet (diakriter borttagna, så "Forêts" hittar `-Forets`) och därefter på höjd genom bredd, läst ur WordPress storlekssuffix. `npm run fix:caviste` (torrkörning som standard, `--write` sparar) ändrade alla 21 rader i molnet via API:t, utan att röra något annat fält. **18 av 21 fick rätt flaska.** De tre kvarvarande går inte att härleda, Caviste förkortar dem:

   | Vin | Rätt bildlänk |
   |---|---|
   | Buondonno Chianti Classico | `https://www.caviste.se/wp-content/uploads/2021/09/CAV0139-webb-CC.jpg` |
   | Domaine de Marcoux Côtes du Rhône | `https://www.caviste.se/wp-content/uploads/2021/09/CAV0140-webb-CDR.jpg` |
   | Patrick Piuze Chablis La Butte 'O' | `https://www.caviste.se/wp-content/uploads/2021/12/CAV0144-webb-ButteO.jpg` |

   Klistra in dem i Ändra, fältet Bildlänk. Alla tre svarar 200 (kontrollerat), men vilken flaska de visar är tolkat ur Cavistes förkortningar, inte sett: titta på bilden innan du sparar. (Chianti Classico Riserva, Châteauneuf du Pape och de andra på samma sidor är redan rätt.)

4. **`npm run seed -- --remote` kräver nu `--force`.** Seeden raderar alla caviste-rader och skriver om dem, så antal, kommentarer och rättade länkar i molnet försvann utan varning. `fix:caviste` finns just för att slippa den vägen.
5. **Ölkategorin verifierad**, ingen kodändring: Systembolagets `categoryLevel1` är exakt `"Öl"` (sök på "Norrlands Guld" mot deras sök-API). Gissningen från 2026-09-07 stämde.

Verifierat: `tsc -b`, 46 enhetstester, 38 Worker-tester, `wrangler deploy --dry-run`, torrkörning av `fix:caviste` mot molnet före skrivningen, `/health` 200 efter deploy, två riktiga refresh-anrop mot molnet, och de nya strängarna i den live-byggda bundeln `index-EHr9hNLi.js`. **Ogjort:** ingen webbläsarkontroll av Ändra-formulärets två nya fält, bara typcheck och bundelsträngar.

Tidigare: 2026-09-08 (andra omgången), matchningen mot Systembolaget rättad efter Patriks första skanning: streckkod träffade 2 av 3, foto 0 av 3, och en träff saknade flaskbild. Fyra rotorsaker, alla belagda med riktiga anrop och fixade i `worker/src/scan.ts` (commit `c4e1149`, Worker `eb848030`):

1. **Söket kräver att alla ord matchar.** Ett fullständigt etikettnamn ger därför noll träffar ("Jack Daniel's Old No. 7 Tennessee Whiskey": 0, "Jack Daniel's": 13). Nu körs tre frågor samtidigt, från hela namnet till bara märket, och träffarna slås ihop. En ratad fråga (429, vanligt när flera flaskor skannas tätt) sänker inte längre hela skanningen.
2. **Diakriter bryter söket.** "Kahlúa" ger noll träffar, "Kahlua" ger åtta. Sökfrågan skickas utan dem.
3. **Rankningen belönade längd.** Fler matchade ord vann, så "Jack Daniel's Tennessee Honey" slog originalet. Nu vägs likheten åt båda håll (Dice på unika ord) och produkttypsord räknas inte (`STOP` i `scan.ts`). Ensiffriga och tvåsiffriga tal räknas däremot: "The Glenlivet 12 Years" och "21 Years Old" skiljs bara av dem.
4. **`images` är tom för en del varor.** Den gissade bildadressen blev en trasig ruta i stället för designens platshållare. Gäller både kandidatlistan och den sparade raden (`toPreview` via `Product.hasImage`).

Mätt på tolv riktiga spritflaskor mot skarpa data: rätt produkt bland de tre i 12 av 12, överst i 10 av 12 (Kahlúa och Cointreau hamnar tvåa). Verifierat: `tsc -b`, 40 enhetstester, 38 Worker-tester, `wrangler deploy --dry-run`, foto- och streckkodsflödet i Chromium mot `vite dev`, och alla tre vägarna mot molnets Worker efter deploy. Fixen rör bara `worker/`, så frontendbundeln är oförändrad sedan `6ac1350`.

Första omgången samma dag, streckkod och etikettfoto (backlog 37, beslut 15 återöppnat): `POST /api/scan` tar foto och/eller streckkod, svarar med en gissning och upp till tre Systembolagskandidater. Verifierat lokalt: `tsc -b`, 40 enhetstester, 30 Worker-tester, `wrangler deploy --dry-run`, och i Chromium på 390 och 1 280 px mot `vite dev` + `wrangler dev`: streckkod i rutan gav tre Absolut-kandidater, ett tryck hämtade hela raden med pris, ursprung, mat och smak; foto på ett vin gav Blanc före Rosé och Rouge; "Ingen av dessa" gav formuläret förifyllt med namn, producent, årgång och kategori ur etiketten. Live: Worker deployad (version `768e938a`, `/health` 200) och de tre vägarna körda mot molnet med riktiga foton, 1 till 2,3 sekunder per anrop. Commit `6ac1350`.

Tidigare: 2026-09-07, öl som tredje kind, eget betygsfält (`rating`, `rating_url`) för sprit och öl, Önskelistan ombyggd i samma stil som Källaren/Barskåpet. Verifierat lokalt: `tsc -b`, 40 enhetstester, 17 Worker-tester (migrering 0003 mot lokal D1), `wrangler deploy --dry-run`, och manuellt i Chromium mot `vite dev` + `wrangler dev`: lade till ett öl med eget betyg och länk, såg det landa i Källaren (inte Barskåpet) utan drickfönster-piller, betyget synas på raden och i detaljvyn, Önskelistans nya tabell/lista-växel, sedan borttaget igen. Live: migrering 0003 körd i molnet, Worker deployad (version `569ce9a6`, `/health` 200), GitHub Pages-workflowkörningen grön, commit `729f884`.

Tidigare: bulkimport, massåtgärder, visa slut och sorteringens plats live (Worker `bfc28ed5`, commit `00e2531`).

## Läge

v1 (commits `ca195ed` till `4583af4`) plus önskelistan 2026-09-06 (`1e76ee3` till `99021cc`, en commit per punkt) finns i `main` och är live. Verifierat lokalt: `tsc -b`, 33 enhetstester (piller, tumregel, format, sortering, Systembolaget-parsern, Vivino-parsern mot en fixtur klippt ur den riktiga söksidan), 14 Worker-tester i workerd med lokal D1, och Källaren (lista och tabell), Önskelistan och Vindetalj i Chromium på 1 280 och 390 px mot `vite dev` (5180) och `wrangler dev` (8787).

Molnet 2026-09-06: migrering `0002_vivino.sql` körd (fyra nya nullbara kolumner), Workern deployad som version `2f9dc058` (`/health` 200), Pages-workflowkörningen kl. 08:42 grön och bundeln `index-CaUE-K5e.js` bär de nya strängarna. `POST /api/refresh-all` kördes live: 5 Systembolagsrader uppdaterade, 20 viner fick Vivino-svar på 22 sekunder, 19 av dem med betyg (ett vin har under fem röster). Databasen hade 26 rader, så Patrik har redan lagt till fem sedan i går. Resten av vinerna får betyg i natt (tak 20 per natt).

Layout: `src/` (React, `app.css` ovanpå `tokens.css`; `sort.ts` är den enda sorteringen för lista och tabell, `persist.ts` sparar vyval i `localStorage`, `views/CellarTable.tsx` är tabellvyn, `components/Rating.tsx` och `Highlight.tsx`), `shared/` (typer, fel, piller- och tumregellogik), `worker/` (routes i `src/index.ts`, D1 i `src/db.ts`, Systembolaget i `src/systembolaget.ts`, Vivino i `src/vivino.ts`, migreringar, tester, fixturer), `scripts/seed.ts`, `design/` (facit).

## Nästa steg

00. **Få inloggningen live (2026-09-15).** I den här ordningen, varje steg förutsätter det förra:
    1. **Patrik, Firebase:** registrera en webbapp och kopiera `apiKey` och `appId` (inte hemliga, de hamnar i bundeln): https://console.firebase.google.com/project/flaskor-d3762/settings/general. Lägg `buildapp.se` under Authorized domains: https://console.firebase.google.com/project/flaskor-d3762/authentication/settings. Kontrollera att Google och Email/Password är på: https://console.firebase.google.com/project/flaskor-d3762/authentication/providers.
    2. **Claude:** nycklarna in i `src/config.ts`, commit.
    3. ~~Säkerhetskopia, migrering 0008 och 0009, Worker, push~~: gjort 2026-09-15 kl. 14:40 till 14:47, se överst.
    4. ~~Nycklarna in och live~~: gjort 2026-09-15 kl. 16:30 (commit efter `ef5cbee`, Pages 34981793922, bundeln `index-D619rDzc.js`). Kontrollerat: Firebase listar `buildapp.se` bland authorized domains, Google och Email/Password är på (Patrik), inloggningskortet visas live i en ren webbläsare, och en inloggning med påhittat konto gav "Fel e-post eller lösenord.", alltså svarar Firebase på nyckeln. **Overifierat:** en lyckad inloggning, den kräver ett riktigt konto.
    6. **hushållet:** logga in i de webbläsare där appen redan är upplåst. Kontot hamnar i hushåll 1 av sig självt. Kontrollera under Konto att båda står som medlemmar.
    7. Sedan: byt grindkoden (BACKLOG §Öppen för fler hushåll P1), den har legat i två webbläsare och ger fortfarande hushåll 1.
0. **Migrering 0007 körd och allt efter den klart (2026-09-13 kl. 17:30).** Öppna Önskelistan live: två rader ska säga "Ordervara · Slut hos leverantören", resten sitt sortiment plus "Finns hos Systembolaget". Mönstret när en migrering behövs igen: Patrik kör `! npm run db:migrate:remote` i sessionen (klassificeraren stoppar Claude), sedan deployar Claude Workern.
0b. **Nattens spegelimport var i drift (2026-09-12 kl. 10:43).** Patrik skapade Actions-hemligheten `FLASKOR_GATE_CODE` och körde workflowen för hand: körning 1 grön på 41 s, loggen "ok: 27035 rader speglade (27035 skickade, 0 gamla borttagna) på 34 s", och `sb_meta.imported_at` i molnet bär körningens stämpel `2026-09-12T08:43:06Z`. Från och med i natt kör den själv 01:30 UTC. Byts grindkoden måste hemligheten bytas med: https://github.com/buildapp-se/flaskor/settings/secrets/actions.
0c. **D1-skrivkvoten sprängd 2026-09-13 kl. 17:28, fix live kl. 18:35.** Kontot fick 100 000 skrivna rader per dygn passerade (162 950): spegeln kördes tre gånger den dagen (08:25 schemalagd, 17:18 och 17:23 för hand efter `DUMP_FIELDS`-fixen) och `INSERT OR REPLACE` kostar två skrivningar per rad (delete plus insert), 3 × 26 903 × 2 = 161 418. Alla D1-skrivningar på kontot (alla sju databaser) gav fel till kl. 02:00 den 14:e; läsning och data opåverkade, spegeln hel. Fix `fd88043`, Worker `d081549e`: upsert med `ON CONFLICT DO UPDATE ... WHERE excluded.json <> sb_product.json` så oförändrade rader inte skrivs alls, och `done` bär alla artikelnummer så utgångna rader hittas som skillnad i JS och raderas i satser om 100 (`updated_at` stämplas inte längre om på oförändrade rader). Bevis: lokalt `changes()` 1 mot 2; Worker-test "samma dump igen kostar noll"; och en handkörning kl. 18:35 mot molnet med kvoten fortfarande spärrad gav 90 × 200 på bitarna och 500 bara på stämpeln i `sb_meta` (observability), alltså skrev bitarna inget. **Kvar att läsa av efter nattens körning:** https://github.com/buildapp-se/flaskor/actions/workflows/assortment.yml (loggen "ok: 26903 rader speglade (N ändrade, M utgångna borttagna)") och https://dash.cloudflare.com/?to=/:account/workers/d1 (Rows written för dygnet). Blir N tiotusentals trots fixen är json-jämförelsen bruten, inte kvoten.
1. **Barskåpet är seedat** (kl. 09:05): 18 sorter ur Sipdecks skafferi, antal 1 oöppnad, utan pris och bild, kommentaren "Från Sipdecks skafferi (id)". Tryck "Öppna en" på de som är öppnade. Sipdecks D1 lästes av Patrik själv (Claude Codes klassificerare stoppar D1-läsning i molnet), och kontot var id 1 av sex; de två största skafferierna (id 7 och 8) är testkonton.
2. **Prova live:** tabellvyn (knappen Lista/Tabell i Källaren), klicka på en kolumnrubrik, bocka i Kommentar och Källa, sök "fisk", öppna önskelistans artikelnummer, se betyget i detaljvyn. Fortfarande ogjort från i går: installera som app på telefonen, ge partnern koden, kolla att cron gått (fältet Kollat i detaljvyn).
3. **Nyckeln till lager per butik** (backlog P3) om du vill ha det: skriptet som gräver nyckeln ur Systembolagets JS-bundle ligger i sessionens scratchpad som `sbkey.mjs` och får inte köras av Claude Code. Säg till så skrivs det in i `scripts/` för dig att köra själv.

Byta grindkod: ändra raden i `.dev.vars` och kör `npx wrangler secret bulk .dev.vars` själv i terminalen. Inte `secret put` via `!`-prefixet: den läser tom stdin och sparar en tom sträng (hände 2026-09-05).

## Val tagna åt Patrik, 2026-09-12 (spegeln)

Chunk-läge på "kör". Säg till om något ska ändras.

- **GitHub Actions i stället för Workern** för nedladdning och parsning, efter att Workern dog på CPU-taket. Alternativet, att spegla via många småcron i Workern, hade blivit två timmars körning per natt. Kostnaden: en Actions-hemlighet som bara du får skapa.
- **300 rader per anrop** (`shared/assortment.ts`), 92 anrop per natt. Mättes till högst 15 ms CPU per anrop i molnet.
- **En 404 från produktsidan går aldrig till spegeln.** Spegeln får inte återuppliva en vara Systembolaget tagit bort; däremot får en gammal spegelrad svara när sidan ligger nere.
- **Spegeln räknas som färsk i 36 timmar**, så en missad natt inte skickar hela natten tillbaka till produktsidor.
- **LIKE-sök med kortast namn först**, inte FTS5, med ponytail-kommentar. Gratisplanens läskvot gör FTS5 mer motiverat än jag trodde när valet togs, se BACKLOG §Spegeln.
- **Rate limiting-bindningen hoppad**: alla delar en grindkod, så det finns ingen nyckel att räkna per användare förrän Firebase Auth. Cachen och spegeln skyddar nyckeln i stället.
- **Ingen nyckelgrävning ur Systembolagets JS** vid 401: det steget är ditt enligt vaultnoten.

## Val tagna åt Patrik

Chunk-läge 2026-09-06 (önskelistan). Säg till om något ska ändras.

- **Sorteringen** är en select (Pris, Årgång, Fönsterslut, Antal, Namn, Vivino) plus en pil som växlar riktning. Väljs en ny nyckel får den sin naturliga riktning: pris, antal, totalt och Vivino fallande, resten stigande. Tabellens kolumnrubriker delar samma tillstånd, klick på samma rubrik vänder riktningen.
- **Vyval i `localStorage`** (`flaskor.cellar`, `flaskor.columns`), inte i adressen: hash-routingen har inga sökparametrar och ingen behöver länka till ett filter.
- **Totalpriset** räknar antal gånger inköpspris, annars dagspris; rader utan pris räknas som noll utan markering (alla 21 seedrader har pris). Källarens huvud och kategorisummorna räknar bara viner med flaskor kvar; sidofoten räknar allt ägt, sprit inräknad.
- **Grundchipsen** Rött, Vitt, Rosé, Bubbel syns alltid, gråa och oklickbara när kategorin är tom. "Mousserande" heter "Bubbel" i chips och rubriker.
- **Tabellen** visar alla ägda viner, även de med noll flaskor (gråa), platt utan kategorigrupper, med summarad. Dolda från start: Region, Druvor, Karaff, Kommentar, Källa. Namnkolumnen står fast vid sidscroll. Mobilen får tabellen kant i kant.
- **Sökträffen** i mat, kommentar eller smak visas som en extra rad under vinnamnet med ordet markerat, i lista och tabell. Träff i namn, land eller druva markeras bara i tabellen.
- **Vivino**: söksträngen är producent plus namn (inte dubblerad). Första träffen tas när minst hälften av sökorden (tre tecken eller längre, årtal borträknade) finns i träffens namn; annars sparas bara hämtdatumet så raden inte frågas igen i morgon. Betyget är vinets snitt över alla årgångar, inte årgångens. Snittet 0 (under fem röster) sparas som inget betyg men med länk. Fel träff rättas inte i appen än: sätt `vivino_url` med ett PATCH-anrop eller vänta på en redigerbar Vivino-länk i detaljvyn (inte byggd).
- **Uppdatera-knappen** finns nu på alla viner, "Uppdatera från Systembolaget" för Systembolagsrader (gör båda), "Uppdatera Vivino-betyg" för övriga.
- **`POST /api/refresh-all`** bakom grindkoden kör nattens jobb på begäran. Finns för att fylla på betyg direkt och för att kunna verifiera cronen utan att vänta till natten.
- **Länkfält** (`source_url`, `image_url`, `vivino_url`) tar bara `http(s)://`, annars 400. Kom ur commit-granskningens XSS-fynd på `Rating.tsx`: fälten renderas som `href`.
- **Streckkod och etikett** uppskjutet (backlog P3) med motivering i `CONTEXT.md` §Datakällor.
- **Ta bort** är två tryck på samma knapp ("Säkert? Tryck igen"), ingen dialogruta: webbläsarens `confirm()` blockerar allt annat och ser olika ut per telefon. Knappen ligger längst ner i detaljvyn, grå, röd vid hover. Ingen ångra: raden är borta när servern svarat.
- **Vivino-länken** ger källa `manual` (inte en ny `source_kind`, det hade krävt en ny CHECK-constraint och tabellbygge i SQLite) med Vivino-länken i betygsfältet. Vivinos matförslag kommer på svenska tack vare `accept-language`. Landsnamn översätts för de 17 vanliga, resten behåller Vivinos engelska. Namnet blir producent plus vinnamn ("Colombera & Garella Cascina Cottignano Bramaterra"), längre än Excel-namnet.
- **Skriv in själv** återanvänder Ändra-formuläret (nu exporterat ur `Detail.tsx`) och matar den vanliga förhandsvisningen, så sparknapparna är desamma. Namn är obligatoriskt (webbläsarens `required`). Kategori förifylls "Rött vin" för vin.
- **Bulkimporten** slår upp artikelnummer i klienten via `GET /api/systembolaget` fyra åt gången, ingen ny Worker-route. Raderna sparas en och en med vanliga `POST /api/drinks`, så varje vin får Vivino-betyg på vägen (cirka en sekund per rad). Rader utan nummer blir källa `manual` med kategori "Rött vin" för vin. Prompten ligger i `strings.ts` och ber om `nr, namn, argang, pris, antal, typ`; läsaren `importParse.ts` tål kodstaket, text runt om och tal som strängar.
- **Ångra** lever i minnet i tio minuter (`store.setUndo`), inte i databasen: en omladdning tar bort raden. Ångrad borttagning återskapar raderna som nya id:n med samma innehåll. Vald hellre än en papperskorg i databasen (mer schema, mer kod) för ett hushåll med två användare.
- **Massåtgärderna** i tabellen är Ta bort och Lägg på önskelistan igen, inte Drack en eller Köpte fler (de är ett tryck per rad ändå). Markeringen nollställs när vyn byts.
- **Tabellen utan slut** är standard (`showZero: false`), motsatt listvyn som har Slut-sektionen ihopfälld. Knappen "Visa slut (N)" står först i kolumnraden.
- **Barskåpsseeden** går via API:t med grindkoden ur `.dev.vars` (`scripts/seed-bar.ts`), inte via wrangler, och hoppar över sprit som redan finns med samma namn. Kategorierna (Whisky, Rom, Gin, Likör, Bitterlikör, Bitter) är satta för hand i `seed/barskap.tsv`, Sipdeck har bara grupperna spirits, liqueurs och pantry.

## Val tagna åt Patrik, 2026-09-07 (öl och betyg)

- **Öl hamnar i Källaren, inte ett eget nav-läge.** Samma resonemang som i researchsvaret: källaren är "det man samlar/väntar på att dricka", barskåpets öppen-flaska-logik (fjärdedelar) passar inte öl som dricks upp på en gång. Ingen ny flik i navigeringen.
- **Kategorin (Systembolagets nivå 1) styr kind vid import**: `"Öl"` antas vara den exakta strängen Systembolaget använder, ograverifierat mot en riktig ölrad (ingen testades live, bara gissat av samma mönster som `"Sprit"`). Om en importerad öl landar som vin: kolla `categoryLevel1` i en riktig Systembolagsrespons och justera `systembolaget.ts`.
- **Betygsfältet (`rating`, `rating_url`) är manuellt, ingen automatisk hämtning.** Research visade inget gratis öppet API som täcker whiskey/rom/gin och öl (Distiller: ingen API, bara oofficiella scrapers; Whiskybase/Whiskystats: bara whisky, betal-API; Untappd: registrering för nya appar verkar stängd). `Rating`-komponenten föredrar `vivino_rating` (vin), annars `rating`, samma stjärnformat och länk.
- **`Rating` syns nu även i Barskåpets kort och tabell** (ny `vivino`-kolumn i `BAR_COLUMNS`, döpt om till "Betyg" i UI:t eftersom den nu bär både Vivino- och egna betyg).
- **CellarTable fick två nya valfria props** (`onShowZero`, `onRewish`) i stället för required: Önskelistan återanvänder samma tabellkomponent för sin tabellvy men har varken "Visa slut" (allt där har alltid 0 flaskor) eller "Lägg på önskelistan igen" (det är redan listan). Utelämnas propen döljs kontrollen.
- **Migrering 0003 bygger om `drink`-tabellen** (SQLite kan inte ändra en `CHECK`), inte bara `ALTER TABLE ADD COLUMN`. Kör `npm run db:migrate:remote` innan Workern deployas, annars svarar `POST /api/drinks` med `kind: beer` 500 (CHECK-krock) mot molnets gamla schema.
- **Distiller-skrapningen är medvetet inte byggd än**, väntar på ett uttryckligt ja (se BACKLOG §Öl och betyg 2026-09-07 och research-svaret i chatten): ToS-risk och underhållsbörda för en scraper mot en sajt utan officiellt API.

## Val tagna åt Patrik, 2026-09-09 (Vivino-länk och Caviste-bilder)

- **En sparad `vivino_url` vinner alltid över namnsökningen**, inte bara en som satts för hand. Att skilja "manuell" från "hittad" hade krävt en kolumn till, och att hämta om från en redan hittad länk är ändå det rätta: det är samma vin, och vinsidan är mycket billigare än söksidan. Går länken inte att läsa loggas det och namnsökningen tar över.
- **Bildlänk och Vivino-länk som vanliga fält i Ändra**, inte egna knappar. Formuläret är generiskt, så det kostade två rader; en "rätta Vivino-träffen"-dialog hade kostat en vy.
- **`fix:caviste` är ett skript, inte en Worker-route.** Det är en engångsrättning av gamla rader, och den ska inte gå att råka trigga från appen. Torrkörning som standard.
- **Ingen gissning på Cavistes förkortningar.** `CC`, `CDR`, `CNP`, `VDF` går inte att härleda ur vinnamnet ("CNP" är inte ens initialerna i Châteauneuf du Pape), och en aliaslista hade varit tre rader data som ruttnar. De tre rättas för hand i stället, en gång.
- **Bilden hämtas aldrig för att mätas.** Formatet läses ur WordPress storlekssuffix i filnamnet, så valet kostar en sidhämtning per produkt och noll bildhämtningar.

## Val tagna åt Patrik, 2026-09-08 (streckkod och etikett)

- **Gemini i stället för Workers AI.** Google AI Pro är en konsumentprenumeration utan API-åtkomst, men AI Studios gratisnivå räcker (cirka 1 500 anrop per dygn). Nyckeln ligger under Firebase-projektet `flaskor-d3762`, samma projekt som Auth ska använda senare. En backend mindre än Workers AI, och tydligt bättre etikettläsning än Gemma 4.
- **Flash-Lite, inte de stora Flash-modellerna.** Att läsa bokstäver från en etikett behöver ingen tankekedja: `gemini-3.5-flash-lite` svarar på cirka en sekund och läste båda testflaskorna rätt, medan 3.8 Flash tog 10 till 25 sekunder på samma bild och lade till fel (den tappade "Absolut" ur namnet). `gemini-flash-lite-latest` är reserv när kvoten tar slut eller modellen är överbelastad.
- **Kandidatval, inte automatisk matchning.** Systembolaget säljer samma vodka i tre volymer och samma vin i tre färger, och etiketten säger inte alltid vilken. Tre kandidater med flaskfoto, volym och pris, ett tryck väljer. Automatik hade gissat fel tyst.
- **Kategorin väger tyngre än årgången i rankningen** (+2 mot +1). Kom ur ett riktigt fel: Excellence Rosé rankades före Blanc för att Gemini läst 2024 på en Blanc-flaska som Systembolaget listar som 2023, och rosén råkade ha 2024. Färgen syns säkert på etiketten, årgången inte.
- **Open Food Facts som brygga för streckkoden.** Systembolagets API känner inte till EAN alls (verifierat: `barcode=` och `gtin=` ignoreras, `textQuery` med en kod ger noll träffar). Open Food Facts är gratis och nyckelfritt, täcker sprit och öl bra, vin dåligt. Okänd kod med foto faller tillbaka på etiketten, utan foto blir det 404 och texten ber om ett foto.
- **`BarcodeDetector` bara där den finns.** Android Chrome läser koden ur fotot direkt i webbläsaren, iPhone saknar den (trasig i WebKit sedan iOS 18) och får i stället Geminis läsning av siffrorna, eller inskrivning i rutan. Ingen WASM-läsare på 1 MB för det.
- **Fotot krymps till 1 280 px JPEG i webbläsaren** innan det skickas, roterat enligt EXIF. En telefonbild på 4 MB blir cirka 200 kB, och Workern avvisar allt över 3 MB base64.
- **`SB_API_KEY` är Systembolagets publika frontendnyckel**, hittad i klartext i det publika repot `oliverlevay/barcode-to-kcal`, inte utgrävd ur deras bundle. Den ligger som secret eftersom repot är publikt. Saknas den svarar skanningen ändå, men utan kandidater.

## Vad som är kvar

Historisk restlista; aktuell byggöverlämning finns överst och i BACKLOG §Flaskor och Sipdeck. Sipdeck-kopplingen är beslutad 2026-10-04:

- **Ditt:** Actions-hemligheten `FLASKOR_GATE_CODE` (§Nästa steg 0), ägar-QA av 2026-09-09:s fem omgångar, de tre Caviste-bildlänkarna, PWA-installation på telefonerna, koden till partnern.
- **Byggt 2026-09-15 på Patriks ja, väntar på molnet:** Firebase Auth (beslut 2), FTS5 i spegeln, tak per konto (§Nästa steg 00).
- **Väntar på ett ja:** dagspris från fler källor (beslut 4), engelska (beslut 18), Distiller-importen. Sipdeck-kopplingen följer ADR 0001 och kräver inte produktions-D1 för utveckling. Sortimentsdumpen (beslut 23) är byggd 2026-09-12.
- **Kvar som blockerad, prövad på nytt 2026-09-09:** streckkodsläsning i kameran på iPhone. Den kräver ett WASM-bibliotek på cirka 1 MB i bundeln eftersom WebKit saknar `BarcodeDetector`, och det går inte att pröva om härifrån: det kräver en riktig iPhone. Skälet står kvar tills du testat skanningen på din telefon, vilket ändå ligger i ägar-QA:n.

## Fällor

- **`wrangler d1 export` vägrar databaser med virtuella tabeller** (Cloudflares dokumentation, 2026-09-15). Efter migrering 0009 tas säkerhetskopian med Time Travel. Släpp inte `sb_product_fts` för att exportera: triggerna pekar på den och varje spegelskrivning skulle ge fel.
- **`meta.changes` räknar trigger-skrivningar** i D1 (4 produkter gav 14 efter 0009). Räkna egna rader med `RETURNING`.
- **Deploya inte Workern före migrering 0008 och 0009**: `/api/me` saknar `invite_code` och spegelsöket saknar `sb_product_fts`, båda ger 500.
- **`ALTER TABLE drink RENAME` skriver om `tasting`'s främmande nyckel** till det nya namnet (SQLite, 2026-09-13). Ombyggnaden i 0003-stil hade lämnat loggen pekande på `drink_old`, och `DROP drink_old` hade kunnat radera den via `ON DELETE CASCADE`. `PRAGMA legacy_alter_table` hjälper inte i D1. Lösningen i 0007: bygg om `tasting` mot nya `drink` innan `drink_old` släpps. Bevisa varje tabellombyggnad lokalt med en seedad rad plus barnrad innan den körs i molnet.
- **`wrangler dev` under Claude Code svarar 401 på allt.** Starta med agentvariablerna avstängda, metoden står i vaultnoten `Browser Automation`. För kontroll i webbläsaren utan att grindkoden hamnar i chatten: `--var SERVICE_TOKEN:test-kod` och skriv `test-kod` i grinden.
- **Lokal D1 kan vara tom** även om migreringarna står som körda (2026-09-06). `npm run seed` fyller på från Excel-raderna.
- **Kontot är på Cloudflares gratisplan** (bekräftat 2026-09-12 av kvotmailet om Durable Objects). Workern dör på fel 1102 när ett anrop drar mer än ungefär 2 s CPU (mätt: 2 020 ms), och D1 har 100 000 skrivna och 5 miljoner lästa rader per dygn för hela kontot. Ingen tung parsning i Workern, och räkna rader lästa innan en fråga får skanna hela `sb_product`. **`INSERT OR REPLACE` kostar två skrivna rader per rad** (delete plus insert): tre fulla speglingar 2026-09-13 stängde D1-skrivningar för hela kontot till midnatt UTC. Skriv bara det som ändrats (upsert med `WHERE`), och en skenande skrivning i ett projekt stänger alla sju databaserna.
- **Skurtester mot Systembolaget stoppas av Claude Codes klassificerare** (40 parallella anrop, 2026-09-12). Mät lasten mot `wrangler dev` med cachen varm i stället.
- **Vivinos söksida är 1,7 MB** per vin. Nattens tak på 20 håller cronen kort; höj inte utan att kolla körtiden i `wrangler tail`.
- **Caviste-bilden är en liggande banner**, inte en flaska. Backlog P2.
- **Skärmbilder av utvecklingsservern visar cachad lista** tills sidan laddas om; `location.hash`-byten hämtar inte om.

## Granskning 2026-09-16

Cross-project audit run from elwyn-dash (session 5 in the daily note). Results written to `## Audits` in CONTEXT.md, findings appended to BACKLOG.md under `## Granskning 2026-09-16`. Headers on buildapp.se and the TLS grade are zone-level and are fixed once in Cloudflare, not here. OWASP by a read-only subagent, 17 live requests, findings in BACKLOG P2 and P3.
