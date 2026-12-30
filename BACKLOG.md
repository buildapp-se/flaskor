# Backlog

Öppet arbete, prioriterat `[P0]` till `[P3]`. Besluten bakom står i [GRILL-STATUS.md](GRILL-STATUS.md), modellen i [CONTEXT.md](CONTEXT.md). En punkt bockas när koden är verifierad, inte när den tros klar.

## Flaskor och Sipdeck, beslutat 2026-10-04

Specifikation: [ADR 0001](docs/adr/0001-sipdeck-hemma.md). Byggt och live 2026-10-06 (PR #1, squash `509ac91`). Ägar-QA med riktiga inloggningar återstår, punkterna står i `HANDOFF.md`.

- [x] `[P1]` (byggt 2026-10-06, 15 Worker-tester i `worker/test/sipdeck.test.ts`) Säker valfri kontokoppling till hushåll, tillgänglighet från relevanta flaskor och återkallelse enligt ADR. Klassificeringen ägs av Sipdeck.
- [x] `[P1]` (byggt 2026-10-06, `src/sipdeck.test.ts`, gästflödet kört i Chrome på 390 och 1 280 px) Kontextlänk till Sipdecks recept; integrationstester för flera flaskor, sista slut, hushållsbyte, raderat konto, två hushåll och fel projekt-token.
- [x] `[P2]` (byggt 2026-10-06) Svensk inköpsväg: `#/lagg-till?q=` kör söket, produkten väljs före önskelistan.
- [x] `[P1]` (2026-10-06) Migrering 0010 körd mot lokal D1 med riktiga rader, utrullnings- och återställningsplan i `HANDOFF.md`.
- [x] `[P1]` (utrullad 2026-10-06 kl. 17:38 till 18:20 på Patriks ja, steg och kontroller i `HANDOFF.md` §2026-10-06) **Patrik:** godkänn utrullningen och kör den i ordningen i `HANDOFF.md`.
- [x] `[P1]` **Patrik:** ägar-QA av Sipdeck-kopplingen med riktiga inloggningar, sju punkter i `HANDOFF.md` §Ägar-QA efter utrullning. **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [x] `[P3]` (reproduceras inte 2026-11-24: live-sök via `flaskor-api.buildapp.se/api/search` gav 10 träffar på "Kaffelikör", 8 på både "Kahlúa" och "Kahlua", 10 på "Glögg", "Moët", "Smögen" och "Côtes du Rhône". Systembolagets sök tål nu diakriter och hittar ingrediensnamnet; ingen kodändring) Inköpshjälpens sökord är ingrediensens svenska namn. "Kaffelikör" ger noll träffar hos Systembolaget; användaren får skriva om frågan. Ett eget sökord per ingrediens (fältet `buy` i Sipdecks `drinks.json` läses redan) om det stör. Kandidat refuserad 2026-10-31: den tog bort diakriter ur användarens sökning, men bara Kahlúa är verifierat; å, ä och ö hos Systembolaget är inte provat och kan förstöra svenska sökningar.

## Topplistan i butiken, 2026-12-25

Patriks idé: stå i en butik och se vilka högt betygsatta viner som finns där. Byggt på grenen `feat/topplistan-i-butiken`, hur det fungerar står i CONTEXT §Flöden, val av källor i [docs/VINBETYG.md](docs/VINBETYG.md).

- [x] `[P1]` Vyn, två Worker-vägar, migrering 0012 och `npm run ratings`. Kört lokalt med riktiga betyg och riktigt sortiment, i Chrome på 390 och 1 280 px. Saldot var påhittat i den körningen, eftersom `SB_API_KEY` saknas lokalt.
- [x] `[P1]` Första trycket utgår från vad butiken för (databolagets listor): 40 av 40 frågor gäller viner i butikens lista, mot 13 till 23 förut. Siffrorna står i docs/VINBETYG.md. Genväg till vyn på appikonen.
- [ ] `[P1]` Ta i drift, i den här ordningen: `npm run db:migrate:remote`, `npm run worker:deploy`, `npm run ratings` med tjänstenyckeln, sedan push till `main` för klienten.
- [x] `[P1]` Prova i en riktig butik att saldo och hylla stämmer, och att 40 frågor per tryck går bra hos Systembolaget (de stängde av nyckeln för en skur 2026-09-11). **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [x] `[P2]` Munskänkarna skriver att deras material bara får användas inom föreningen. Patriks besked 2026-12-25: ingen annan använder appen, så vyn begränsas inte till hushållet. Ta upp frågan igen om appen delas.
- [ ] `[P3]` Kör `npm run ratings` ungefär en gång i månaden. Inget schema, med flit.

## Byggt

v1 byggd 2026-09-05 i chunk-läge (commits `ca195ed` till `c1de427`): tsc, 23 enhetstester, 11 Worker-tester i workerd, `vite build`, Chromium 1 280 och 390 px mot `vite dev` och `wrangler dev`. Samma kväll i molnet: D1, Worker på `flaskor-api.buildapp.se` med secret, GitHub Pages på `buildapp.se/flaskor`, 21 seedade rader. Grinden svarar 401 på fel kod live.

Patriks önskelista 2026-09-06 (GRILL-STATUS 31 till 35) byggd i chunk-läge, commits `1e76ee3` till `99021cc`: tsc, 33 enhetstester, 14 Worker-tester, Chromium 1 280 och 390 px. Migrering 0002 körd i molnet, Worker-version `2f9dc058`, Pages-bygget grönt, `refresh-all` live gav Vivino-betyg på 19 av 20 viner.

## Designrunda (före kod)

- [x] `[P0]` Designbrief skriven: `docs/DESIGN-BRIEF.md` (beslut 19, 26).
- [x] `[P0]` Claude Design körd 2026-09-05, leveransen ligger i `design/Flaskor.dc.html`.
- [x] `[P0]` Tokens, ikon och regler lyfta ur leveransen till `src/tokens.css`, `public/`, `design/README.md`.

## v1

- [x] `[P0]` Repo-skelett: React + Vite + TS strict, handskriven CSS, Worker + D1, Pages-workflow, `base: '/flaskor/'` (beslut 10, 21).
- [x] `[P0]` D1-schema `drink` och `household` enligt CONTEXT.md (beslut 3, 22).
- [x] `[P0]` Grindkod: klient sparar i localStorage, Worker jämför Bearer mot secret (beslut 2).
- [x] `[P0]` Lägg till via Systembolagets artikelnummer eller länk: Worker läser `__NEXT_DATA__`, tumregeln fyller fönstret (beslut 6, 13).
- [x] `[P0]` Källaren: gruppering, sortering, sök, chips, piller, "Dags att dricka: N" (beslut 12, 24, 28).
- [x] `[P0]` Önskelistan med Köpt-rutan (beslut 29).
- [x] `[P0]` Barskåpet med fjärdedelar och plus/minus (beslut 14).
- [x] `[P0]` Drack en, Slut-sektionen och "lägg på önskelistan igen" (beslut 16, 30).
- [x] `[P1]` Vindetalj med alla fält redigerbara, temp, karaffering, mat, kommentar (beslut 17).
- [x] `[P1]` Startdata: 21 Excel-rader inlästa, Caviste-bilder hämtade (beslut 25). Verifierat mot lokal D1; molnet väntar på databasen.
- [x] `[P1]` Nattligt cron och uppdatera-knapp: pris, årgång, tillgänglighet (beslut 23). Cron testad i workerd, inte i molnet än.
- [x] `[P1]` PWA: manifest, service worker, cache av senaste listan (beslut 11, 27). Listan cachas i localStorage, skalet av service workern. Installation på telefon overifierad.
- [x] `[P1]` Ordbok för alla strängar, svenska (beslut 18): `src/strings.ts`.
- [x] `[P1]` Cockpit: `gh repo edit --homepage https://buildapp.se/flaskor` gjort, HANDOFF har frontmatter.

## Önskelistan 2026-09-06

- [x] `[P1]` Filtret syns som filter, sortering med riktning, val överlever sidbyte (31).
- [x] `[P1]` Totalpris i Källaren, per kategori och i sidofoten (32).
- [x] `[P1]` Tabellvy med Excel-fälten, sorterbara rubriker, valbara kolumner (33).
- [x] `[P1]` Sök på mat, kommentar och smak med markerad träff; Bubbel-chip (34).
- [x] `[P1]` Vivino-betyg och länkat artikelnummer på önskelistan (35).
- [x] `[P1]` Barskåpet från Sipdecks skafferi (36): 18 sorter seedade i molnet 2026-09-06 med `npm run seed:bar` (`seed/barskap.tsv`, skript mot API:t, hoppar över namn som redan finns).
- [x] `[P1]` Lägg till från Vivino-länk (38): producent, namn, typ, region, land, druvor, alkohol, bild, betyg och mat ur vinsidan, årgång ur `?year=`.
- [x] `[P1]` Skriv in själv (39): formuläret från Ändra i Lägg till, vin eller sprit, sedan samma förhandsvisning och sparknappar.
- [x] `[P1]` Bulkimport via egen AI (40): "Importera lista" under Lägg till, prompt att kopiera, JSON klistras in, artikelnummer slås upp hos Systembolaget, granskningstabell med mål och antal per rad, ångra i tio minuter. Kryssrutor i tabellvyn med Ta bort och Lägg på önskelistan igen, båda med ångra.
- [x] `[P1]` Tabellen döljer viner med noll flaskor tills "Visa slut" trycks (42), så en sökning på "skaldjur" bara ger det som finns hemma.
- [x] `[P2]` Sorteringen flyttad bredvid sökrutan, Lista/Tabell längst till höger på samma rad (43).
- [x] `[P1]` Streckkod eller etikett för att lägga till (37, byggd 2026-09-08 på Patriks begäran, beslut 15 återöppnat): EAN-källan dök upp (Open Food Facts) och etikettläsningen blev billig (Gemini Flash-Lite på gratisnivån). Foto eller streckkod ger en gissning, Systembolagets sök ger tre kandidater att välja bland, sedan hela raden med pris och bakgrund som vanligt.
- [x] `[P3]` Lager i vald butik: byggt 2026-09-09. Blockeringen föll när nyckeln kom in i repot för skanningen 2026-09-08, den behövde aldrig grävas ur deras bundle. Svaret ger både saldo och hyllplats.

## Efter första molndeployen

- [ ] `[P1]` Verifiera live som användare: logga in på https://buildapp.se/flaskor, lägg till ett Systembolagsvin, PWA-installation på hushållets telefoner. (D1, Worker, secret, Pages och seed gjorda 2026-09-05; grinden ger 401 på fel kod.) **Cronen är avbockad 2026-09-09**: 19 rader i molnet bär `price_checked_at` 2026-09-09 kl. 04:00 och 04:01 svensk tid (02:00 UTC), vilket är exakt schemat `0 2 * * *`. Beslut 23 är därmed inte längre overifierat i molnet.
- [x] `[P2]` Caviste-bilden: rätt flaska väljs nu ur sidan (2026-09-09). `scripts/caviste.ts` rankar på ord ur vinnamnet i filnamnet och därefter på höjd genom bredd ur WordPress storlekssuffix; `npm run fix:caviste` rättade alla 21 rader i molnet. 18 blev rätt flaska, 3 (Chianti Classico, Côtes du Rhône, La Butte 'O') fick fel eftersom Caviste förkortar dem `CC`, `CDR` och `CNP`. De rättas för hand i Ändra, som nu har både bildlänk och Vivino-länk.
- [x] `[P2]` Grindkoden ligger i localStorage i klartext på delad dator; räcker tills Firebase Auth (beslut 2). Löst av inloggningen 2026-09-15: en sparad kod används en gång och tas bort.
- [x] `[P2]` Ta bort en rad: knapp längst ner i detaljvyn, två tryck utan dialogruta (2026-09-06, Patrik saknade den efter en felinläggning).

## Öl och betyg 2026-09-07

- [x] `[P1]` Öl som tredje `kind`: går att lägga till (Lägg till, Systembolagets nivå 1 "Öl") och äger plats i både Källaren och Önskelistan, inget drickfönster, ingen öppen-flaska-logik.
- [x] `[P1]` Eget betygsfält (`rating`, `rating_url`) för sprit och öl, som Vivino inte täcker; `Rating`-komponenten visar det när Vivino-betyget saknas, samma stjärnformat.
- [x] `[P1]` Önskelistan ombyggd i samma stil som Källaren/Barskåpet: sök, sortering (billigast först som standard), kind- och kategorichips, lista/tabell-växel.
- [x] `[P2]` Distiller-import utredd och avfärdad som helautomatisk lösning (2026-09-07): Cloudflares utmaningssida blockerar all vanlig HTTP-hämtning, bara en riktig webbläsarflik tar sig igenom, så en Worker/cron kan aldrig göra det. Att först hämta "alla vanligaste spritprodukter" från Systembolaget är dessutom redan blockerat (se P3-raden om sortimentsdumpen nedan). Byggt istället: en "Sök på Distiller"-länk i detaljvyn för sprit och öl (`distiller.com/search?term=<namn>`), samma mönster som "Sök på Vivino" för vin. Manuell, en i taget, men funkar för alla flaskor för alltid utan skrapningsrisk.

## Vivino och bilder 2026-09-09

- [x] `[P1]` Vivino-länken går att rätta i Ändra, och en rad med sparad `vivino_url` hämtar betyget från just den vinsidan i stället för att söka om på namnet. Förut skrev nattens cron tillbaka fel vin. Bildlänken är också redigerbar.
- [x] `[P2]` Caviste-bilden, se ovan.
- [x] `[P2]` `npm run seed -- --remote` kräver nu `--force`: den raderar alla caviste-rader och skriver om dem, så antal och kommentarer i molnet försvann utan varning.
- [x] `[P3]` Ölkategorin verifierad mot skarpa data: Systembolagets `categoryLevel1` är exakt `"Öl"`, som gissat 2026-09-07. Ingen kodändring behövdes.

## Lager och namnsök 2026-09-09

- [x] `[P1]` Lagersaldo i vald butik, med hyllplats. `GET /api/stock?drink=&store=`, butiken vald en gång och sparad i `localStorage`, saldot hämtat på knapptryck i detaljvyn. Migrering 0004 lade till `sb_product_id`: lagret slås upp på Systembolagets interna produkt-id, och artikelnumret ger tyst 0 på varje butik.
- [x] `[P1]` Butikslistan, 455 butiker, genererad ur Systembolagets sitemap med `npm run stores`. Namnen tas ur varje butikssidas titel eftersom slugen tappat å, ä och ö. Ligger i bundeln (27 kB), inte hämtad vid körning: appen är en PWA.
- [x] `[P1]` Kolla lagret för hela Önskelistan i vald butik: butiksrad, knappen "Kolla lagret för alla N", summering ("3 av 5 finns i butiken") och en saldorad med hyllplats per vara. Fyra anrop i taget via den vanliga routen, ingen ny Worker-route, inget automatiskt.
- [x] `[P1]` Sök på namn i Lägg till. Samma ruta som artikelnummer och länkar: rena bokstäver går direkt till söket, en fråga med siffror provar artikelnumret först och faller tillbaka på söket. Träffarna visas i skanningens kandidatlista.
- [x] `[P3]` Lagersaldo för hela Önskelistan, byggt 2026-09-09 senare samma dag. Invändningen gällde automatiska anrop vid sidladdning, inte funktionen: nu sker det på en knapp, fyra åt gången, och resultatet lever i minnet.

## Caviste-import och drucken-logg 2026-09-09

- [x] `[P1]` Caviste-import via produktlänk (beslut 6). En CAV-låda innehåller flera viner, och sidan bär hela raden för vart och ett: antal, årgång, namn, pris, typ, ursprung, druvor, alkohol, drickfönster, serveringstemperatur, karaffering, smaknot och matförslag. Klistra in lådans länk i Lägg till, välj vinet, spara. Varje vin får sin egen flaskbild ur radens cell. Verifierat mot CAV0143 och CAV0179, som har olika taggning.
- [x] `[P1]` Drucken-logg per rad (beslut 16), migrering 0005: datum, betyg 1 till 5 och kommentar, senast druckna först, i detaljvyns block "Drucket". **"Drack en" är oförändrad**, beslut 16 säger uttryckligen ingen ruta och inget betyg vid nedräkningen.
- [x] `[P3]` Loggen syns i listan, byggt 2026-09-09 (femte omgången). `GET /api/drinks` bär senaste avsmakningens datum och betyg samt antalet, hämtade i samma fråga med en LEFT JOIN, så inget anrop per rad behövs. Raden visar "Drucken 30 aug 2026 ★★★★★ · 2 ggr", tabellen får kolumnen Drucken (dold från start) och sorteringen nyckeln "Senast drucken". **Flödet blev sorteringen**, inte en ny vy: fallande på senast drucken är samma sak, och kostade ingen route och ingen nav-plats.

## Senare, beslutat uppskjutet

- [x] `[P2]` Firebase Auth som Beefcake, användare kopplade till `household_id` (beslut 2). Byggd 2026-09-15, se §Öppen för fler hushåll.
- [x] `[P2]` Caviste-import via produktlänk (beslut 6): byggd 2026-09-09, se nedan.
- [ ] `[P2]` Dagspris från fler källor än Systembolaget, inköpspris mot dagspris (beslut 4).
- [ ] `[P3]` Streckkodsläsning i kameran på iPhone: `BarcodeDetector` finns inte i WebKit, ett WASM-bibliotek på cirka 1 MB krävs. Tills dess läser Gemini siffrorna ur fotot, eller så skrivs de i rutan.
- [x] `[P3]` Drucken-logg per rad: byggd 2026-09-09, se nedan.
- [ ] `[P3]` Engelska som andra språk (beslut 18).
- [x] `[P3]` Byt sidläsning mot Systembolagets sortimentsdump om användarantalet växer (beslut 23): byggd 2026-09-12 som spegeln, se nedan.
- [x] `[P3]` Namnsökning hos Systembolaget: byggt 2026-09-09, samma nyckel och samma sök som skanningen redan använde.

## Spegeln 2026-09-12

Systembolaget sa nej till officiell API-åtkomst. Workaround: spegel av sortimentet i D1, reserv och cache, så frontendnyckeln får dö och många användare får dela den.

- [x] `[P1]` Spegel av sortimentet (beslut 23), migrering 0006: `sb_product` med 27 035 rader fylld av GitHub Actions varje natt via `POST /api/assortment` i bitar om 300. Workern dog på CPU-taket när den försökte själv (fel 1102 efter 2 s och 9 000 rader), därför skriptet.
- [x] `[P1]` Reserv: söket och skanningen faller till spegeln vid 401/403/429/5xx från Systembolaget; produktuppslag vid 5xx från produktsidan (404 förblir 404). Natten läser ur spegeln, taket på 50 gäller bara sidhämtningar.
- [x] `[P1]` Cache API på sök (30 min) och lager (10 min). Lokalt lasttest: 200 samtidiga sökningar, kall cache 86 ms, varm 5 ms, alla 200.
- [x] `[P1]` **Patrik:** Actions-hemligheten `FLASKOR_GATE_CODE` skapad 2026-09-12, nattens körning 2026-09-13 grön.
- [x] `[P0]` Spegeln skriver bara ändrade rader (`fd88043`, 2026-09-13): `INSERT OR REPLACE` kostade två D1-skrivningar per rad, 54 000 per natt, och tre körningar samma dag sprängde kontots kvot på 100 000 så alla sju databaserna gav skrivfel till midnatt UTC. Utgångna rader hittas nu via dumpens nummerlista i `done`. Kvar att läsa av: nattens logg, se `HANDOFF.md` §Nästa steg 0c.
- [x] `[P3]` (byggt 2026-10-06: `shared/retry.ts`, tre försök per anrop vid nätavbrott, 429 och 5xx, aldrig vid 4xx; test i `shared/retry.test.ts`, och skriptet kört mot en lokal låtsasserver som bröt ett anrop och svarade 503 på ett: 94 anrop, 92 lyckade, `ok: 27295 rader`. Inte kört i Actions än) `scripts/assortment.ts` har inget omförsök. Nattkörningen 2026-10-06 föll på `fetch failed, other side closed` (ett nätavbrott, fem gröna nätter före), omkörd för hand samma kväll: 27 295 rader, 20 ändrade, 31 borttagna. Lägg till ett omförsök per anrop om det händer igen.
- [x] `[P2]` FTS5 i spegeln i stället för LIKE, byggd 2026-09-15 (migrering 0009, cirka 300 skuggrader). Fyllningen kostar cirka 27 000 skrivna rader en gång, se `HANDOFF.md` §Nästa steg. Gratisplanens D1-kvot är 5 miljoner lästa rader per dygn för hela kontot, och LIKE läser alla 27 035 rader per fråga: 185 reservsökningar på ett dygn tömmer kvoten. FTS5 (som D1 stöder) läser bara träffarna. Blir akut först när reserven används på riktigt, alltså när nyckeln dör eller lasten ger 429.
- [x] `[P3]` Rate Limiting-bindningen per användare, byggd 2026-09-15 (`SCAN_LIMIT` 10/min, `LOOKUP_LIMIT` 60/min per konto).

## Tillgänglighet 2026-09-13

Patrik: "Tillfälligt slut i butiken" i Önskelistan går inte att tolka. Utredningen visade fel data: dumpens `isTemporaryOutOfStock` är true på varje rad, så natten satte `temporarily_out` på alla 19 Systembolagsrader.

- [x] `[P1]` Spegeln ignorerar dumpens `isTemporaryOutOfStock`; `sb_assortment` (sortimentskoden) på raden; `availability` vidgad med `supplier_out` och `sold_out`; Önskelistan skriver "sortiment · status" ("Ordervara · Slut hos leverantören", "Fast sortiment · Finns hos Systembolaget", "Slutsåld", "Utgått ur sortimentet"). Migrering 0007 bygger om `drink` och `tasting`. Commit `7fa58a7`.
- [x] `[P1]` Migrering 0007 körd i molnet av Patrik 2026-09-13, Worker `be3892f7`, spegeln körd om, refresh-all 19 av 19. På vägen: `DUMP_FIELDS` saknade `assortment` och `isSupplierTemporaryNotAvailable` så första spegelkörningen gav null; fix `c2258fa` med test genom `slim`.
- [x] `[P3]` (byggt 2026-10-06, `availabilityText` i `src/format.ts` delas av Önskelistan och detaljvyn, test i `src/format.test.ts`, sett i Chromium på 1 280 och 390 px i gästläge) Samma text i detaljvyn: raden Tillgänglighet i priskortet för Systembolagsrader.

## Öppen för fler hushåll 2026-09-15

Patrik vill dela appen på AI-forum och senare vinforum. Byggt i batch-läge, tre commits: `6e61858` Worker, `fafc1ee` klient, `62730d7` FTS5.

- [x] `[P0]` Firebase-inloggning (Google, e-post med bekräftelse), ett hushåll per konto, inbjudningskod, radera konto. Migrering 0008. 12 Worker-tester med riktigt signerade token.
- [x] `[P0]` Nattjobbet och spegelimporten bara för grindkoden. Före 2026-09-15 kunde vem som helst med koden trigga dem; med konton hade varje användare kunnat skriva om spegeln.
- [x] `[P1]` Kontovy (`#/konto`, femte platsen i navigeringen) och integritetstext på inloggningen och under Konto.
- [x] `[P0]` **Patrik:** registrera en webbapp i Firebase-projektet `flaskor-d3762`, lägg `buildapp.se` under Authorized domains, klistra in `apiKey` och `appId` i `src/config.ts`. Migreringarna, Workern (`20fd7bc3`) och Pages är gjorda 2026-09-15; nycklarna inlagda och live samma dag kl. 16:30.
- [x] `[P1]` (roterad 2026-09-16 kl. 17:40, Worker `27a4d7cc`, verifierad 200/401; gamla `GATE_CODE` i Workern raderad kl. 17:50) **Patrik kör rotationen** (klassificeraren stoppar hemlighetsskrivning 2026-09-16, kommandot står i HANDOFF): sätt den nya `SERVICE_TOKEN` (Worker), `FLASKOR_SERVICE_TOKEN` (Actions) och `.dev.vars`, ta bort gamla `GATE_CODE` och `FLASKOR_GATE_CODE`, sedan Worker-deploy. Den har legat i två webbläsare och ger fortfarande hushåll 1.
- [x] `[P2]` (klar 2026-09-23: authhost på Firebase Hosting, CNAME DNS only, certifikat, båda konsollistorna plus JavaScript origin, `authDomain` bytt; live-popupen går till `flaskor.buildapp.se/__/auth/handler` och Google visar buildapp.se utan redirect-fel) Egen authDomain (`flaskor.buildapp.se`).
- [x] `[P2]` Dygnstak på skanningen per konto: `SCAN_DAILY` i `worker/src/index.ts`, 50 foton per konto och 1 200 totalt per dygn, räknat i `sb_meta` (`countScan`, granskningsbatchen 2026-09-16, test i `worker/test/scan.test.ts`). Punkten stod öppen av misstag till 2026-09-24.
- [x] `[P1]` Natten skriver bara ändrade rader, datumet högst en gång i veckan (`562f688`, 2026-09-24): D1-skrivkvoten före forumlänkarna.
- [x] `[P1]` Personuppgiftsansvarig och kontakt i integritetstexten (`6f1bc44`, 2026-09-24).
- [ ] `[P3]` Nattens `listAllDrinks` läser alla hushålls rader. Linjärt med användarna; tak eller uppdelning när det blir tusentals rader. Kandidat refuserad 2026-10-31: tak på 1 000 sorterat på `price_checked_at` låter rader som aldrig stämplas (egna flaskor, NULL först) tränga ut resten, och kräver migrering. Behövs inte förrän raderna är tusentals.

## Gästläge och export 2026-09-15

Patrik: "Jag vill att man ska kunna leka runt i appen och att det ska sparas i localdata, men dom som kräver databas-sync ska få en logga in med konto för att använda och förklaring." Plus export som JSON och CSV. Commits `c0df8e0` (Worker) och `891feea` (klient), Worker `a8d81a81`.

- [x] `[P1]` "Prova utan konto": allt som bara rör den egna listan sparas i `localStorage`, uppslag utan konto med tak per IP.
- [x] `[P1]` Lås med förklaring för skanning, lagersaldo, uppdatering och hushåll.
- [x] `[P1]` Påminnelser: rad överst, rad efter sparning (1, 5, 10 ...), jämförelse under Konto.
- [x] `[P1]` Lokala rader följer med till kontot vid inloggning, eller valet "lägg till eller släng" när kontot redan har rader.
- [x] `[P1]` Exportera JSON och CSV under Konto, för gäst och konto.
- [x] `[P2]` (byggt 2026-10-06 på gren: `parseExport` i `src/export.ts`, `importItems` i `src/local.ts`, knappen Importera JSON under Konto; enhetstester, och export, rensning och import körd i Chromium i gästläge. Kontovägen overifierad mot en riktig Worker) Importera en exporterad JSON-fil tillbaka (flytt mellan webbläsare utan konto, återställning). Lägger till, skriver aldrig över: samma fil två gånger ger dubbletter.
- [x] `[P3]` (rättad 2026-12-02 utan id:n i svaret: avsmakningarna går in 25 per fråga, så en flaska rymmer 975 i ett anrop; se §Funktionspass 2026-12-02. Kvar som gräns: en flaska med över 975 avsmakningar eller över 60 kB text) Kontoimporten nekar en fil där en flaska har 40 eller fler avsmakningar (eller över 60 kB text): `POST /api/drinks/import` svarar inte med id:n, så resten av loggen kan inte skickas efteråt. Lös med id:n i svaret om någon stöter på det. Mistral-försök 2026-10-30 refuserat: skickar resten av loggen mot nya id:t, men ett fel mitt i den ger dubblett vid nytt försök, och 429 hanteras inte där.
- [ ] `[P3]` Uppladdningen till kontot är overifierad med en riktig inloggning: bitningen och Worker-routen är testade var för sig. Prova: lägg in en flaska som gäst, skapa konto, se att den finns kvar.

## Captured

- [x] `[P0]` Minus och plus i tabellens Antal-kolumn, minus före siffran och plus efter (2026-09-15), i Källaren och Barskåpet. Tryck på knapparna öppnar inte detaljvyn. Önskelistan har ingen Antal-kolumn.
- [x] `[P0]` Nya ikoner för minus och plus. Patrik 2026-09-15: "ikonerna är lösta".

## Granskning 2026-09-16

Fynd från cockpitens granskningskolumner (Lighthouse mobil, W3C, UX-skript, headers, TLS, OWASP). Mätvärdena står under `## Audits` i CONTEXT.md.

- [x] `[P2]` (rättad 2026-09-16, `7727340`: 200/4 000/500 tecken per fält, `readJson` med 64 KB, foto 3 MB, spegel 2 MB) OWASP A04, granskning 2026-09-16: inga längdtak på textfält i `sanitize` (`worker/src/db.ts`) och inget tak på kroppen före `request.json()` (`index.ts`). Ett verifierat konto kan fylla den delade D1-kvoten. Fix: tak per fält (namn 200, anteckning 4 000), avvisa content-length över 64 KB utom `/api/scan` (3 MB).
- [x] `[P3]` (rättad 2026-09-16, `2384e1f`, Worker `3cbae156`) Förstainloggningens race gav två hushåll per nytt konto, ett föräldralöst. Förloraren raderar nu sitt eget; hushåll 2 och 3 raderade i molnet.
- [x] `[P2]` (grenen borttagen 2026-09-16, `8d3e5dd`, Worker `8c940b75`, testet vänt till 404; rotationen kvar i P1 ovan) **2026-09-16 kl. 15:40: Patrik inloggad med Google och flyttad till hushåll 1 för hand** (`wrangler d1 execute`, en rad i `member`; kontot hade fått det tomma hushållet 2, som ligger kvar utan medlemmar). partnern är inte inloggad än, så grindkodsgrenen i `joinHousehold` är fortfarande hennes väg in i hushåll 1; rotationen är en secret och kräver ditt ja. Ordning: du och din partner loggar in, sedan rotera, sedan ta bort grenen. OWASP A04, granskning 2026-09-16: `GATE_CODE` gör tre jobb: full skrivning i hushåll 1, `POST /api/assortment` och `refresh-all`, plus inträde i hushåll 1 via `/api/household/join` (`household.ts`). Ligger i Actions-secret, `.dev.vars` och två webbläsares localStorage. Rotera (P1 finns redan), ta sedan bort grindkodsgrenen i `joinHousehold` när hushållet är medlemmar.
- [x] `[P2]` (rättad 2026-09-16, `countScan` i `sb_meta`, 50 per konto och 1 200 totalt per dygn, test, `7727340`) OWASP A04, granskning 2026-09-16: `SCAN_LIMIT` 10/min per uid utan dagstak (`index.ts`, `wrangler.jsonc`). Ett konto kan tömma Geminis fria nivå (~1 500/dag) på 2,5 h. Fix: dagsräknare per uid och globalt i `sb_meta`, neka över 50/uid/dag och 1 200/dag.
- [x] `[P3]` (rättade 2026-09-16, `7727340`, `c37dd79`, `32e7505`; SDK 12.19.0 sedan 2026-09-23, `14c15dd`, felaktig inloggning ger rätt fel lokalt, lyckad inloggning overifierad) OWASP, låga: 500-svar ekar `error.message` (`index.ts`); `sb_product_id` interpoleras rått i `stockUrl` (`stock.ts`), kräv `^\d+$`; CSV-export citerar inte inledande `= + - @` (`src/export.ts`); Caviste-hämtning utan `https:`-krav och med följda redirects (`caviste.ts`); localhost-origins i prod `FRONTEND_ORIGINS`; wrangler 4.129 (fix i 4.131) och Firebase SDK 11.6.1 mot 12.19.
- [x] `[P3]` (rättad 2026-09-16, `a89b5c4`: `.fl-textbtn` 44 px, gästknappen textknapp, `<main>` på grinden) UX, Fitts: "Nytt här? Skapa konto" och "Glömt lösenordet?" är 24 px på inloggningen. Von Restorff: två knappar med primärstil på samma vy. Lighthouse: inget `<main>`-landmärke.

## Mutation 2026-09-24

- [x] `[P3]` (rättad 2026-09-24, `SORT_VALUE.serve_temp` ger null för text utan siffror, test sett rött före) Sortering på serveringstemperatur blev oförutsägbar när en rad hade text utan siffror ("Rumstemperatur"): `parseInt` gav NaN och jämförelsen returnerade NaN. Flaggad av Antigravity som misstänkt bugg under mutation-lanen för `sort.ts`.

- [x] `[P2]` (rättad 2026-09-24, `num` kräver en siffra, test) Bulkimporten sparade pris 0 för ett pris utan siffror: `num("abc")` i `src/importParse.ts` rensar bort allt utom siffror och `Number("")` blir 0, så en AI-rad med `"pris":"okänt"` blir 0 kr i stället för tomt. Fix: returnera null när strängen saknar siffror, med ett test. Hittad när Antigravity skrev ett test som låste 0 som rätt svar (raden togs bort före commit).

## Ägar-QA, flyttad från Active Priorities 2026-09-16

Bara Patrik kan göra dessa: de kräver telefonen, riktiga flaskor eller ett öga på live-sidan. Flyttade hit från vaultens Active Priorities, som annars läses in i varje session i alla projekt.

- [x] `[P1]` Prova minus och plus i tabellens Antal-kolumn live (`5da909c`, 2026-09-15). **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [ ] `[P1]` Läs Önskelistan live (tillgängligheten 2026-09-13): två rader ska säga "Ordervara · Slut hos leverantören", resten sitt sortiment plus "Finns hos Systembolaget".
- [ ] `[P1]` Skanningen, omgång två: matchningen rättad 2026-09-08 efter att första testet gav streckkod 2/3 och foto 0/3 (tolv riktiga flaskor ger nu 12/12 rätt bland kandidaterna). Skanna om samma flaskor som missade. Streckkod i kameran bara på Android; på iPhone läser AI:n siffrorna ur fotot.
- [x] `[P1]` Prova Caviste-importen (klistra in en lådlänk i Lägg till, välj vinet) och drucken-loggen (blocket "Drucket" i detaljvyn). Anteckningen syns på raden i Källaren, sorteringen "Senast drucken" är flödet över allt druckt. **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [x] `[P1]` Prova "Kolla lagret för alla" i Önskelistan med din butik vald: vad av det du vill ha finns i butiken just nu, med hyllplats. **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [x] `[P1]` Prova lagersaldot och namnsöket: välj butik i en flaskas detaljvy och tryck Kolla lagret; skriv ett namn i Lägg till i stället för ett artikelnummer. **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- [ ] `[P2]` Rätta tre Caviste-bildlänkar i Ändra (Chianti Classico, Côtes du Rhône, La Butte 'O'): Caviste förkortar dem `CC`, `CDR` och `CNP`. Adresserna står i `HANDOFF.md`. Övriga 18 rättades automatiskt 2026-09-09.
- [x] `[P2]` Prova bulkimporten med en riktig Systembolagslista (Lägg till, "Importera en hel lista via din AI"), massåtgärderna i tabellen, Vivino-länk, ta bort, och barskåpet (18 sorter från Sipdeck, "Öppna en" på de öppnade). Installera på telefonen. Ja eller nej på §Val tagna åt Patrik i `HANDOFF.md`. **Struket som väntande 2026-12-28 efter Patriks ja: inte provat, Patrik hör av sig vid fel.**
- Gästläget: uppladdningen vid riktig inloggning står redan som `[P3]` under §Gästläge och export.

## OWASP-granskning 2026-10-16

Kodgranskning av Gemini 4 Argon (High) genom agy i planläge, läsande export av
`a1fe068`, varje fynd kontrollerat mot koden av Claude. Ingen live-probe. Alla fynd
från 2026-09-16 kändes igen som rättade. `a1fe068` låg sex commits efter main; fynden
nedan är kontrollerade på `2437c73` (index.ts, household.ts och auth.ts oförändrade),
men JSON-importen under Konto (`d4d6f68`, `shared/sanitize.ts`) är ogranskad.

Rättat 2026-10-16 på grenen `fix/owasp-2026-10-16`, varje skydd prövat med en mutant som fäller testerna. Workern deployad 2026-10-17 (`2b9301db`) på Patriks klartecken.

- [x] `[P2]` (granskad 2026-10-16) JSON-importen (`d4d6f68`): allt går genom `sanitize` och servern kontrollerar igen, React escapar texten, 429-omförsöket är säkert eftersom både strypningen och dagstaket kastar före skrivningen. Inget fynd utöver `sb_product_id` nedan.
- [x] `[P2]` (2026-10-16) A04 skrivvägar: allt som inte är GET stryps per konto överst i `route` och räknas mot ett dagstak på 2 000 skrivningar per konto (`countWrite`, en import väger `IMPORT_WEIGHT_MAX`), och ett hushåll rymmer högst 2 000 rader (`HOUSEHOLD_DRINKS_MAX`). Avsmakningar har inget eget radtak; dagstaket begränsar dem.
- [x] `[P2]` (2026-10-16) A04 `countScan`: bilden valideras (`labelImage`) före räkningen, och kontots räknare kollas före den globala.
- [x] `[P3]` (2026-10-16) A01 `invite_code` byts när den använts och när någon lämnar ett hushåll som finns kvar. Att ta bort en medlem finns fortfarande inte.
- [x] `[P3]` (2026-10-16) A07 `signOutUser` tar bort `flaskor.drinks` och `flaskor.uid`.
- [x] `[P3]` (2026-10-16) A10/A04: `fetchProduct` kräver siffror, `sanitize` kräver siffror i `sb_product_id`, nattjobbet hoppar över icke-numeriska `source_id` och tar äldst kontrollerade först, Vivino-rader som felar stämplas så de prövas igen efter de andra. `source_id` valideras inte i `sanitize`: Caviste och manuella rader har andra format. Ordningen och omköandet testade 2026-10-17 (`6a5def9`, tre tester i `worker/test/api.test.ts`, var och en röd när sin rad tas bort; Vivino-mocken svarar 503 för vin 503).
- [x] `[P3]` (2026-10-16) `POST /api/assortment` kontrollerar identiteten före kroppen.
- [x] `[P3]` (2026-10-16) `GET /api/search`: högst 100 tecken, `searchMirror` högst 8 termer.
- [x] `[P3]` (2026-10-16, SRI 2026-10-17) Lågt: `nosniff` från API:t; spegeldumpens id:n måste vara siffror och texten kapas vid 1 000 tecken. SRI på Firebase-SDK:n (`c26ddb8`): den laddas med dynamisk import från en versionsmärkt gstatic-adress, och import-mappens `integrity` i `index.html` bär sha384 för `firebase-app.js` och `firebase-auth.js` (räknade ur filerna). `crossorigin` behövs inte: moduler hämtas alltid med CORS, och gstatic svarar `*`. Verifierat i Chromium mot byggd `dist`: rätt hash laddar SDK:n, en ändrad hash nekas ("Failed to find a valid digest"). `test/sri.test.ts` fäller om `src/auth.ts` byter version utan ny hash. Webbläsare utan stöd för import-mappens `integrity` laddar som förut.
- [x] `[P3]` (deployad 2026-10-17, headern syns på `flaskor-d3762.web.app`) `nosniff` i `authhost/firebase.json` till Firebase Hosting.
- [x] (rättad 2026-10-30) `[P3]` Nattjobbet (2026-10-17): en Systembolagsrad vars sida felar tillfälligt (5xx, inte i spegeln) stämplas inte, så den står kvar äldst och tar en av de 50 sidhämtningarna först varje natt. 404 stämplas och hamnar sist. Effekt i dag: en sida per sådant nummer. Rättning kräver ett val: bakdaterad stämpel som Vivino (men `price_checked_at` visas som "Kollat") eller en egen kolumn.

## Beroenden 2026-10-17

- [x] `[P3]` (klart 2026-12-23, `663ece3`: vitest 5.1.2 med `@cloudflare/vitest-plugin`, pool-workers nya namn) vitest 5: stannar på 4.1.12, eftersom `@cloudflare/vitest-pool-workers` 0.23.0 (senaste) kräver `vitest ^4.1.0`. Uppgradera när pool-workers stöder 5.
- [x] `[P3]` (borttagna 2026-12-23, `663ece3`: pluginen låser själv miniflare 5.20261217.1. Kvar är en override: `workbox-build` får glob 15.0.10, ta bort den när workbox-build själv lämnar glob 11) `overrides` i `package.json` pekar pool-workers wrangler och miniflare på samma versioner som roten (pool-workers 0.23 låser sårbara sharp och undici). Höj overriden när wrangler höjs, ta bort den när pool-workers själv låser en fixad miniflare. 2026-11-04: höjd till wrangler 4.153.0 och miniflare 5.20261023.0-beta, plus zod 4.6.7 (pool-workers låser 4.4.3, hög). 2026-11-17: roten höjd till wrangler 4.164.0, men overriden stannar på 4.153.0: miniflare 5.20261117.0-beta saknar `getNodeCompat`, som pool-workers 0.23 importerar, och `test:worker` startar inte.
- [x] `[P2]` (0 sårbarheter 2026-12-23, `da84460`, se §Kvotbatch 2026-12-23; picomatch flaggas inte längre) `npm audit` 2026-11-17: 13 high och 2 moderate, alla i dev- och byggkedjan. De höga är en och samma advisory: picomatch <=4.0.7 (ReDoS) via vite, vitest, tinyglobby, @vitejs/plugin-react, pool-workers och vite-plugin-pwa; 4.0.7 är senaste versionen, ingen fix publicerad, och npm föreslår bara nedgraderingar. De måttliga: glob och minimatch under `workbox-build`. Kör `npm audit fix` igen när picomatch 4.0.8 finns. Kollat 2026-11-24: picomatch senast 4.0.7, pool-workers senast 0.23.0, oförändrat.

## Git history 2026-10-22

Unika tillagda rader i 154 commits granskade av Gemini 4 Argon (`tools/history-lane.mjs` i aifabriken, 712 s, 507 000 tokens), stickprov kontrollerade av Claude med `git grep` och `git log -G`. Repot är publikt. Inga lösenord, nycklar, telefonnummer eller privata adresser.

- [x] `[P2]` (rensat 2026-10-22 efter ägarens beslut: `git-filter-repo` på alla grenar, force-push av `main` och `feat/sipdeck-koppling`; nås fortfarande via GitHubs PR-referenser tills GitHub Support rensar dem. Hushållsnamnet i produktionsdatabasen är orört) **Ägaren:** ett hushållsmedlems förnamn står i 11 nuvarande filer (bland annat `worker/migrations/0001_init.sql` som hushållsnamn, `CONTEXT.md`, `HANDOFF.md`, `BACKLOG.md`, designfilerna) och i 32 commits. Välj: acceptera, eller rensa filerna och skriv om historiken (`git-filter-repo`, force-push av publikt repo; `main` kräver att force-push slås på tillfälligt i grenregeln). Hushållsnamnet i produktionsdatabasen påverkas inte av en ändring i migreringsfilen.
- Accepterat: ägarens namn och ort (står redan i integritetstexten som personuppgiftsansvarig), Systembolagsbutiken i testdata (offentlig adress), `patrik@example.com` i test, vinlistans värde i två gamla docs, `buildapp-se`, Firebase webbnyckel.

## Backlogrunda 2026-11-04

- [x] `[P3]` (rättad 2026-11-04, PR #4) Detaljvyn med Ändra öppen saknade h1: rubriken står kvar ovanför formuläret.
- [x] `[P3]` (rättad 2026-11-04, PR #4) Köpt-arket i Önskelistan: prisrutan gick utanför arket på 390 px.
- [x] `[P3]` (rättad 2026-11-04, PR #4) Plus och minus i Köpt-arket och Barskåpet hade namnen "−" och "+".

## Sweep 2026-11-24

- [x] `[P2]` (rättad 2026-11-24, `7a9bc54`) En bildlänk som svarar 404 även efter bytet webp till png, eller en egen bildlänk som inte finns, visade en trasig bildruta i listan och detaljvyn. `Bottle` visar nu designens platshållare. Verifierat i Chromium mot byggd `dist` i gästläge på 390 px: tre rader (egen 404, Systembolags-webp som saknas, hel bild) gav en bild och två platshållare; samma kontroll före ändringen gav tre `<img>` varav två trasiga.

## OWASP review, 2026-11-24

Kodgranskning av Gemini 4 Neon High på `33f7020`, varje fynd kontrollerat av Claude mot `origin/main` (`20bc9c4`, samma Worker-kod). Ingen live-probe. Rättat på grenen `owasp/2026-11-24`, varje nytt test rött mot koden före rättningen.

- [x] `[P2]` (rättad 2026-11-24) A04 läsningar: alla inloggade anrop stryps nu per konto (60 i minuten), GET också, och `DELETE /api/sipdeck/link` har fått samma tak. Förut ströps GET bara för uppslagen längst ned i `route`, så `/api/drinks` och `/api/export` gick att köra utan tak.
- [ ] `[P2]` A04 läskvoten, kvar efter strypningen (medel): ett konto med 2 000 rader läser cirka 4 000 rader per `/api/drinks` eller `/api/export`, och 60 anrop i minuten tömmer kontots 5 miljoner lästa rader per dygn på runt 20 minuter, för Sipdeck också. Avsmakningar har inget radtak (dagstaket på skrivningar begränsar dem per dygn, inte totalt). **Patrik:** välj ett dagstak på lästa rader per konto, som `countWrite` för skrivningar (förslag: 200 000 rader, 4 % av dygnet, räknat på returnerade rader i lista, export och Sipdecks flasklista; kostar en skriven rad per sådant anrop), och om avsmakningar ska få ett tak per hushåll. Ett tak per konto hindrar inte den som skapar många konton.
- [x] `[P3]` (rättad 2026-11-24) A04 nattjobbet: hushållen turas om i nattens kö (`fairOrder` i `worker/src/index.ts`), så ett hushåll med 50 aldrig kollade rader inte tar taket för Systembolagssidor eller Vivino från alla andra. `price_checked_at` och `vivino_checked_at` får fortfarande skrivas från klienten: exportfilen bär dem, och med turordningen ger de inget försprång utöver det egna hushållets tur. Neon kallade det medel; effekten är att andras priser uppdateras senare, och spegeln täcker de flesta rader utan tak, så lågt.
- [x] `[P3]` (rättad 2026-12-23, `517e26e`, se §Kvotbatch 2026-12-23) Nattjobbet läser spegeln och skriver raderna ett nummer i taget (`mirroredFresh` och `updateDrink` i en slinga): 2 000 rader ger upp till 4 000 D1-anrop i en körning. Begränsat av `HOUSEHOLD_DRINKS_MAX` per hushåll och av att en rad bara skrivs när något ändrats eller stämpeln är äldre än 7 dagar. Samma tak som `ponytail`-kommentaren i `refreshAll`: batcha när hushållen blir fler.
- [x] `[P3]` (rättad 2026-11-24) A01 inbjudningskoden byts villkorat (`UPDATE ... WHERE invite_code = ? RETURNING id`) innan medlemmen flyttas: av två samtidiga inträden med samma kod vinner ett.
- [x] `[P3]` (rättad 2026-11-24) A10 `parseCavisteUrl` tar bara `caviste.se` och `www.caviste.se`, utan port eller inloggning, och skickar vidare bara sökvägen (fråga och fragment bort). Routen är öppen utan konto.
- [x] `[P3]` (rättad 2026-11-24) A07 `deleteFirebaseUser` rensar `flaskor.drinks` och `flaskor.uid` som utloggningen gör.
- [x] `[P3]` (rättad 2026-11-24) A05 ett 4xx från Gemini loggas, klienten får bara `gemini answered <status>`.
- [x] `[P3]` (rättad 2026-11-24) A08 `scripts/assortment.ts` avbryter en dump över 60 000 rader och en körning över 10 000 ändrade rader (10 % av dygnets skrivkvot); resten tas nästa natt, spegeln stämplas inte färsk den natten.
- [ ] `[P3]` A05 delat ursprung: Flaskor och syskonapparna delar `https://buildapp.se`, så ett XSS-hål i en annan app där når Flaskors `localStorage`, Firebase-token och API:t. **Patrik:** egen underdomän för Flaskor (till exempel `flaskor.buildapp.se`) och `FRONTEND_ORIGINS` snävat till den, eller acceptera. Kräver ny Pages-värd, Firebase-domän och CORS.
- Avfärdat: `Cache-Control: no-store` saknas på API-svaren. Svaren saknar `Last-Modified` och `Expires` och får alltså ingen heuristisk cache, och delade cachar får inte lagra svar på anrop med `Authorization` (RFC 9111 §3.5).

## UX-audit 2026-11-24

`ux-checks.mjs --interact` i gästläge mot `vite` på 390 px, sex vyer, plus skärmbilder på 390 och 1 440 px. Fem av åtta skriptkontroller gröna före, sex efter.

- [x] `[P2]` (rättad 2026-11-24, `11fdcce`) `#/importera`: det inklistrade AI-svaret försvann vid omladdning (Zeigarnik). Utkastet sparas nu med `usePersisted` och töms när importen sparats; utloggningen tar bort det. På vägen hittad rotorsak: `usePersisted` skrev `localStorage` inuti en state-uppdatering, som aldrig körs om komponenten avmonteras samma tick (Importera tömmer och navigerar bort), så utkastet låg kvar. Skrivningen sker nu direkt; test rött före. Verifierat i Chromium: utkastet kvar efter omladdning, tomt efter sparad import, raden sparad.
- [x] `[P3]` (rättad 2026-11-24, `f404ae1`) Tomlägen: Källaren sa "via Systembolagets artikelnummer" fast Lägg till tar namn, länk och foto; Barskåpet sa bara "Inget i barskåpet." Båda säger nu vad man gör.
- [ ] `[P3]` **Patrik, design:** Fitts varnar (ingen fail, WCAG 2.5.8 klaras) på 34 till 36 px höga chips, sortering och Lista/Tabell i Källaren, Önskelistan och Barskåpet, Vin/Sprit/Öl i Lägg till, samt 20 px höga textlänkar ("Importera en hel lista via din AI" i Lägg till, "Integritet" under Konto, "Skapa konto" i gästremsan). Att höja dem till 44 px ändrar designens täthet; säg till om det ska göras.
- Mutationstest samma dag på Workerns parsers, aldrig mätta förut (Stryker 10, bara testfiler): caviste 45,85 till 93,36 %, systembolaget 58,50 till 86,56 %, vivino 59,17 till 85,80 %. Ingen bugg. Kvar i vivino är landstabellen, typtabellen, feltexter och huvuden, plus 13 likvärdiga mutanter. Värdena står på Mutation-raden i CONTEXT.
- Inte fynd, skriptet har fel: sökrutans `<input>` mäts till 25 px men hela `<label class="fl-search">` (44 px) fokuserar den; Von Restorff räknar gästremsans understrukna textknapp `fl-guestbar__cta` som primär på grund av klassnamnet. `#/lagg-till`-rutans text överlever inte omladdning: det är en uppslagsruta, inte ett utkast, och `#/lagg-till?q=` täcker länkad förifyllning.

## Funktionspass 2026-11-24

Inga öppna P0 till P2 som en agent kan bygga ensam (samma läge som sweepen och djuppasset samma dag). Fynden nedan kom ur en genomgång av inmatningsfälten i gästläge.

- [x] `[P1]` (rättad 2026-11-24, `69c4cc0`) Ett pris skrivet "1 299" i Ändra eller i Köpt-arket blev `NaN`: detaljvyn visade "NaN kr" och raden sparades utan pris. Samma sak för all text i sifferfälten. `parseDecimal` i `src/format.ts` tar mellanslag, hårt mellanslag, decimalkomma och "kr"/"%"; något annat stoppar sparningen med "Skriv ett tal, till exempel 1 299 eller 13,5." (Ändra: webbläsarens felruta på fältet; Köpt: knappen grå och texten under). Fälten förifylls med decimalkomma ("13,5", inte "13.5"). Gäller även Skriv in själv i Lägg till, som använder samma formulär. Verifierat i Chromium mot `vite` i gästläge: före rättningen gav "1 299" "NaN kr" och `price_paid` null; efter: "ett par hundra" stoppas med texten, "1 299" sparar 1299 och visar "1 299 kr", Köpt-arket förifyller "129,9", "1 2a" ger grå knapp, "1 149,50 kr" sparar 1149,5. Enhetstester i `src/format.test.ts`.
- [x] `[P2]` (rättad 2026-11-24, `7ece57e`) Pages-bygget föll ibland med "No artifacts named github-pages" eller "count is 2". Deploy i eget jobb efter bygget och `upload-pages-artifact` v4, samma struktur som investeringar `85358bc`.
- [x] `[P3]` (rättad 2026-11-24, `eee2afa`) Workertestet "läsningarna stryps också per konto" föll en gång i `npm run check` och gick grönt vid omkörning. Strypningen räknar i 60-sekundersfönster; testet kör nu tills det får 429, högst 125 anrop. Rött när `throttle` kommenteras bort. Att fönstergränsen var orsaken är troligt, inte bevisat.

## Användarjakt 2026-11-24

Gästläget genomgånget i Chromium mot `vite` på 390 och 1 440 px: Skriv in själv (vin, sprit, öl), Önskelistan och Köpt, Barskåpet, Källaren i lista och tabell, sök utan träff, Lägg till med nedlagd server, Konto, bakåtknapp och omladdning. Reproduktionsskripten (`toast.mjs`, `wish.mjs`, `limits.mjs`) föll före rättningen och gick gröna efter, på båda bredderna.

- [x] `[P2]` (rättad 2026-11-24, `ff28582`) Gästens påminnelse efter sparning ("Sparat i den här webbläsaren ...") låg på en rad: på 390 px klipptes texten och Skapa konto och stängknappen hamnade utanför skärmen. Texten bryts nu, knapparna inte.
- [x] `[P1]` (rättad 2026-11-24, `e1e30b2`) Köpt-arket förifyllde bara dagspriset, så en egen rad på Önskelistan (Skriv in själv, Vivino) med pris 349 fick tom prisruta och sparades utan inköpspris. Arket förifyller nu samma pris som raden visar. Raden slutade dessutom på "349 kr ·" när källa och nummer saknas.
- [x] `[P2]` (rättad 2026-11-24, `4dce6a4`) Sifferfälten tog negativa tal ("-50" gav "-50 kr" i Barskåpet); nu stoppas de med samma text som annan felskrivning, test i `src/format.test.ts`. Textfälten i Ändra och Skriv in själv och avsmakningens anteckning har serverns tak (`maxLength` ur `shared/sanitize.ts`): gästen sparade ett namn på 287 tecken som servern nekar med 400. Kontovägen (400 vid sparning, uppladdningen från gäst) inte testat.

## Användarjakt 2, 2026-11-24

Det jakt 1 inte gick, i gästläge i Chromium mot `vite` på 390 och 1 440 px: alla routes med påhittade rader (även `#/flaska/999` och en okänd adress), tomlägen i en ny webbläsare, inloggningskortet, Konto med JSON- och CSV-export, Rensa lokal data i två tryck, import av samma JSON tillbaka och av en felaktig fil, massborttagning med Ångra i tabellen, Ta bort i detaljvyn, och andra besöket utan nät mot byggd `dist` (service workern laddar alla vyer, söket säger "Systembolaget svarade inte"). Länkar: buildapp.se/flaskor, OG-bilden, manifest och ikoner, Sipdeck, Firebase-SDK:n, `/health`, buildapp.se/integritet och en Systembolagsprodukt svarar 200. Distiller och Vivinos söksida svarar 403 mot skript (Cloudflare- och CloudFront-skydd), i en riktig webbläsare inte testat.

- [x] `[P2]` (rättad 2026-11-24) Karaffering 1,5 timmar visades "1.5 timmar" i detaljvyn, "1.5" i Ändra och i tabellens kolumn Karaff. Vivinos röster visades "1200 röster" och "(1200)". Nu "1,5 timmar", "1,5", "1 200 röster" och "(1 200)". Test i `src/format.test.ts`, rött före rättningen. Verifierat i Chromium på 390 och 1 440 px: Ändra förifyller "1,5" och sparar 1.5 oförändrat.
- [x] `[P3]` (rättad 2026-11-24) CSV-exportens kolumn Källa skrev `manual`, `systembolaget` och `caviste`; nu Egen, Systembolaget och Caviste, som kolumnen Typ redan översätts. Sett i den nedladdade filen.
- [x] `[P3]` (rättad 2026-11-24) `#/flaska/<okänt id>` (gammalt bokmärke, borttagen rad) visade bara en grå rad utan rubrik; nu h1 "Flaskan finns inte.".

## Fart och tillgänglighet 2026-11-25

Mätt med headless Chromium (`measure.mjs` i lanens temp-mapp) på åtta vyer i gästläge med påhittade rader (inloggningen, Källaren, Önskelistan, Barskåpet, Lägg till, Importera, Konto, detaljvyn), på 390 px med 4x CPU och Slow 4G (150 ms, 1,6 Mbit/s) och på 1 440 px utan strypning, live på buildapp.se/flaskor före och efter deployen. axe-core 4.14.0 (WCAG 2.2 AA plus best practice): 0 fel på alla 16 före och efter.

- [x] `[P2]` (rättad 2026-11-25, `f877b57`) Layoutskifte när Google Fonts byter in Work Sans och Instrument Serif: gästremsans Skapa konto bröts till ny rad och allt under flyttades. CLS på mobil upp till 0,237 live (detaljvyn) och 0,19 till 0,24 på sex vyer lokalt, beroende på om typsnitten hann före appen. Reservtypsnitt med webbtypsnittens mått (`size-adjust` mätt i Chromium mot Arial och Times New Roman) i `src/tokens.css`, och gästens rader läses vid första renderingen i stället för efter en "Laddar"-ruta. Efter: CLS högst 0,0001 på alla 16 live. Android saknar Arial och Times New Roman lokalt och får det gamla beteendet.
- [x] `[P2]` (rättad 2026-11-25, `0850ace`) Appen ritar inget förrän Firebase-SDK:n laddats, och den hämtades först när bundeln körts. `modulepreload` med samma SRI-hash som import-mappen i `index.html` (`test/sri.test.ts` fäller om de skiljer), och `registerSW.js` med `defer` i stället för renderingsblockerande. LCP mobil live 1 928 till 2 172 ms före, 1 608 till 1 836 ms efter; 1 440 px 216 till 248 ms före, 176 till 212 ms efter. Renderingsblockerande resurser 3 till 2.
- [x] `[P3]` (rättad 2026-11-25, `0850ace`) Service workern förcachade OG-bilden (74 kB) som appen aldrig visar: förcachen 504 till 431 KiB.
- [x] `[P3]` (rättad 2026-11-25, `ca96d30`) Sidtiteln var "Flaskor" i varje vy; nu "Källaren · Flaskor" och så vidare, flaskans namn i detaljvyn. Sett live på alla åtta.
- [ ] `[P3]` Hashade filer under `/flaskor/assets/` svarar `Cache-Control: max-age=14400` (fyra timmar) trots unikt namn. Sätts av GitHub Pages och zonen buildapp.se, inte av repot; en Cache Rule för `/flaskor/assets/*` med ett års livslängd är en zoninställning för hela buildapp.se. **Patrik:** vill du ha den? Effekten är liten: service workern cachar skalet efter första besöket.
- Inte ändrat: flaskfotona kommer från Systembolagets CDN i 200 px (visas 32 till 50 px, redan `loading="lazy"` och storleksatta i CSS). Metadata: `lang="sv"`, beskrivning, OG-bild, favicon och manifest finns; ingen canonical, sidan är `noindex` och har en adress.

## Scenariojakt 2026-11-25

Flerstegsscenarier i gästläge i headless Chromium mot `vite` och mot byggd `dist` (skripten `s1` till `s6` i lanens temp-mapp `scen-flaskor`), 390 och 1 440 px: en vecka komprimerad (Drack en, Ändra, massborttagning med Ångra, Ta bort, gammal adress), två flikar på samma rad, 600 rader med 400 avsmakningar, export, rensning, import och återimport, uppgradering från gårdagens bygge (`4522668`) med service worker och sparat läge, och breddbyte mitt i Ändra, tabellmarkering och Skriv in själv. Varje rättning nedan föll i sitt skript före och gick grön efter.

- [x] `[P1]` (rättad 2026-11-25, `14d17e5`) Ångra efter Ta bort i tabellen gav tillbaka raderna utan drucken-logg: Barolo med två avsmakningar kom tillbaka med 0, och detaljvyn visade ingen logg. Loggen läses nu före borttagningen (`restorable` i `src/local.ts`) och ångringen går genom `importItems`, för gäst och konto. Mot kontot kapas loggen till 39 avsmakningar per rad, annars nekar importen hela ångringen. Tester i `src/local.test.ts`. Kontovägen inte provad mot en riktig Worker.
- [x] `[P2]` (rättad 2026-11-25, `2046a92`) Massåtgärderna ritade om hela tabellen en gång per rad: Ta bort på 200 markerade rader tog 10,3 s och Lägg på önskelistan igen 19,7 s (Ångra lika länge), 600 rader hängde sidan över 30 s. Nu en rendering för hela markeringen (`remove` tar flera id:n, `patchMany`): 200 rader 0,3 s och 0,2 s, 600 rader 1,8 till 1,9 s och 2,1 till 2,5 s. Inget enhetstest: repot har ingen testmiljö för `StoreProvider`; skriptet `s3-volume.mjs` är kontrollen.
- [x] `[P1]` (rättad 2026-11-25, `fee6e2d`) Ett nytt bygge nådde inte användare med appen öppen: `registerSW.js` skickar inget `SKIP_WAITING` och sw.js hade varken `skipWaiting` eller `clientsClaim`, så nya workern låg som `waiting` tills varje flik och den installerade appen stängts helt; omladdning gav gårdagens skal, också utan nät. Nu tar den över vid nästa öppning (en bundel, inga lata delar som kan saknas). Sparat filter, tabellvy, kolumner, importutkast och rader överlever uppgraderingen. Sidan laddas inte om under användaren.
- [x] `[P3]` (gjort 2026-11-25, `24044bb`) Typsnitten ligger i bundeln (`src/fonts/`, Googles egna woff2-filer och `unicode-range`, latin och latin-ext) i stället för Google Fonts. Ingen CSP-ändring behövdes: zonens CSP live är `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`. Mätt med `measure.mjs` mot byggd `dist` lokalt med gzip, åtta vyer, två körningar: renderingsblockerande resurser 2 till 1, anrop 10 till 8, 1 440 px LCP median 204 till 138 ms (164 till 244 före, 104 till 208 efter), 390 px 4x CPU Slow 4G oförändrad (median 1 710 och 1 696 ms), CLS högst 0,0005 före och 0 efter, axe 0 på alla. Inga IP-adresser till Google för typsnitten. Förcachen 431 till 511 KiB (latin-ext hämtas när den behövs och förcachas inte); typsnitten hämtades förut ändå vid första besöket.
- Inte fynd: två flikar som ändrar samma rad (Ändra i den ena, Drack en i den andra) behåller båda ändringarna, en rad borttagen i den andra fliken återuppstår inte, och nya rader från båda får unika id:n. Breddbyte behåller formulärtext och markering, ingen sidscroll i sju vyer på 390 px. Export, rensning och import ger samma fält och avsmakningar.
- Inte provat: en utgången session mitt i Ändra. Den kräver ett riktigt Firebase-konto (gästläget har ingen session).


## Webbläsarpass 2026-11-25

Huvudflödena i gästläge med påhittade rader i WebKit (Playwright 1.64.1, webkit-2370, profilen iPhone 13: 390 px, pek, mobil UA), Firefox (firefox-1555) på 1 440 px och Chromium (1248) på 390 px, mot byggd `dist` lokalt och läsande mot buildapp.se/flaskor. Skripten `pass.mjs`, `pass2.mjs`, `live.mjs` och `zoom.mjs` i lanens temp-mapp `xb-flaskor`. Ingen riktig iPhone: iOS är inte provat.

- [x] `[P2]` (rättad 2026-11-25) Alla textfält, sökrutor och väljare var 13 eller 15 px. iOS Safari zoomar in sidan när ett fält under 16 px får fokus och zoomen ligger kvar (känt WebKit-beteende på iPhone), och det gällde varje fält i appen: sök, sortering, inloggning, Lägg till, Ändra och Köpt-arket. På pekskärm (`pointer: coarse`) är fälten nu 16 px; desktop är oförändrad. `zoom.mjs` föll före ändringen (27 fält under 16 px i WebKit och Chromium med pek) och går grön efter, utan sidscroll på sju vyer; Firefox 1 440 px behåller 13 och 15 px. Själva zoomen syns inte i headless WebKit och är inte provad på en telefon.
- Inte fynd, samma i alla tre: åtta vyer utan "NaN", "Invalid Date" eller sidscroll; datum ur D1:s format "2026-11-20 09:30:00" ("Köpt", "Kollat") visas som 20 nov 2026 också i WebKit; Ändra förifyller "1,5" och sparar "1 149,50" som 1149,5; avsmakningens datumfält (`type=date`) förifyller dagens datum och sparar 24 nov 2026; Köpt-arket (`<dialog>` med `showModal`) öppnas längst ned, tar "189,90" och stängs med Escape; Kopiera prompten ger "Kopierad"; importens "189,90" blir 190 kr; CSV-exporten laddas ned med BOM; service workern laddar Källaren och Önskelistan utan nät. `:has`, `dvh`, lookbehind och `structuredClone` finns i alla tre. Live: inloggningskortet, Prova utan konto och fem vyer utan konsolfel i alla tre.

## Preferenspass 2026-11-25

Systeminställningar i headless Chromium (playwright-core 1.64.1) mot byggd `dist` i gästläge med påhittade rader, åtta vyer plus inloggningen: mörkt läge, minskad rörelse, 200 % text på 1 280 och 390 px och tvingade färger. Skripten `prefs.mjs` (kontrollerna) och `same.mjs` (skärmbilder i 100 % före och efter, ska vara identiska) i lanens temp-mapp `prefs-flaskor`. 200 % text är emulerad: varje elements beräknade teckenstorlek dubblad, som textzoom gör med px-satt text (Firefox-inställningarna för textskala slog inte igenom headless). `prefs.mjs` föll på allt nedan före rättningen och går grön efter; i 100 % är 18 skärmbilder (nio vyer, två bredder) identiska utom tidslinjens "i dag".

- [x] `[P2]` (rättad 2026-11-25) 200 % text på 390 px: bottennavigeringens etiketter gick in i varandra och gav 46 px sidscroll i varje vy, Konto-knappen "Logga in eller skapa konto" gick utanför kortet, "Köpte fler" i detaljvyn klipptes, listradens betyg låg över priset och sorteringsväljaren klipptes. Fasta höjder blev minsta höjder (`.fl-btn`, `.fl-chip`, `.fl-detail__act`, navigeringens länkar), knapptext och navigeringens etiketter får brytas, sorteringsraden och raden under namnet på mobil får brytas. 1 280 px hade inga fel.
- [x] `[P3]` (rättad 2026-11-25) Tvingade färger (Windows kontrastteman): den fyllda knappen ("Logga in eller skapa konto", inloggningen) förlorar bakgrunden och såg ut som löptext. Kant i `ButtonText` bara i det läget. Fokusringar (outline) och kryssrutor syns redan; nivåstapeln i Barskåpet blir fyra tomma rutor men nivån står i text bredvid.
- [x] `[P3]` (rättad 2026-11-25) Minskad rörelse: pilen i Slut-sektionen vreds med en animation på 0,15 s; nu utan när systemet ber om det. Ingen annan animation eller mjuk scroll finns.
- [x] `[P3]` (rättad 2026-11-25) Text: "Ingen hushåll har den koden." till "Inget hushåll", "idag" till "i dag" (appen skriver "i morgon"), "Eget betyg, 1-5" till "1 till 5" som avsmakningens betyg.
- Inte fynd: appen har inget mörkt läge, och med mörkt i systemet ritas alla vyer pixel för pixel som i ljust, alltså inga halvmörka kontroller eller vita blixtar. Övriga strängar i `src/strings.ts`, `src/auth.ts`, CSV-rubrikerna, manifestet och `index.html` utan stavfel, särskrivning, engelska rester eller tankstreck; tal och datum går redan genom `kr`, `pct` och `dateShort`.
- [ ] `[P3]` **Patrik, design:** vid 200 % text på 390 px bryts bottennavigeringens ord mitt i ("Källare/n", "Önskel/istan"), eftersom fem flikar inte rymmer orden. Alternativ: bara ikoner vid stor text, eller låta det vara. Säg till.

## Funktionspass 2026-12-02

Inga godkända förslag i cockpitens `proposals.json` (alla elva för Flaskor saknar svar), och ingen öppen funktion i backloggen som en agent kan bygga utan beslut. Byggt: den enda öppna buggen en användare kan märka.

- [x] `[P3]` (rättad 2026-12-02, `1e85385`, Worker `47adda43`) En flaska med 40 eller fler avsmakningar tappade loggen på tre ställen mot kontot: Importera JSON nekade hela filen ("Inget importerades"), Ångra efter Ta bort i tabellen gav tillbaka raden med 39 avsmakningar, och gästens uppladdning vid inloggning skickade bara de första 39 utan att säga det. Orsak: importen körde en D1-fråga per avsmakning och taket är 40 frågor per anrop. Nu går avsmakningarna in 25 per fråga (D1 tar 100 bundna värden per fråga, kollat mot Cloudflares gränssida 2026-12-02), så en flaska rymmer 975 avsmakningar i ett anrop; `importWeight` i `shared/types.ts` delas av klientens bitning och Workerns kontroll. Dagstaket på skrivningar räknar skrivna rader för importen (anropet som 40, plus raderna över 40), annars hade 50 anrop om dagen kunnat skriva halva D1-kvoten. Tester röda före: fyra i `src/local.test.ts`, ett i `worker/test/auth.test.ts` (363 avsmakningar på två flaskor hamnar på rätt flaska, räknaren stiger med 366, 976 på en flaska nekas). Kört i Chromium på 1 440 px mot `vite` i grindläge och `wrangler dev` med lokal D1 (`e2e.mjs` i lanens temp-mapp `feat-flaskor`): import av en flaska med 120 avsmakningar, Ta bort och Ångra i tabellen gav tillbaka alla 120, Importera JSON med 400 på en flaska gav "2 flaskor importerade" och detaljvyn visar loggen. Kvar som gräns: över 975 avsmakningar eller över 60 kB på en flaska (JSON-importen nekar filen, Ångra och gästuppladdningen kapar till det som ryms). Inte provat: mot molnets D1 med en riktig inloggning.
- [x] `[P3]` (rättad 2026-12-02, `4f18a79`) `wrangler dev` startade inte: workerd nekar `export const WRITE_DAILY = 2_000` i `worker/src/index.ts` ("Incorrect type for map entry 'WRITE_DAILY'", wrangler 4.164.0), eftersom allt en Worker exporterar ska vara en hanterare. Konstanten användes bara i filen och exporteras inte längre. Testerna och `wrangler deploy` märkte inget.

## Mutationspass 2026-12-02

Ingen `## Compute` i CONTEXT, så passet gick till mutationsspåret. Stryker 10.1.1 (vitest-löparen, 2 arbetare) på tre av de svagaste filerna med egen logik. Bara testfiler ändrade, ingen bugg hittad, `npm run check` grönt (290 + 113 tester, torrdeploy).

- [x] `[P3]` (2026-12-02) `src/local.ts` 89,74 till 99,63 % (273 mutanter): 12 nya tester i `src/local.test.ts` för det som byggts om sedan mätningen 2026-10-27 (bitningen på byte, `fitTastings`, `restorable`, kontoimportens omförsök). De håller nu i: en rad på exakt 60 000 byte går fram och en byte till nekas innan något skickats, en logg som fyller anropet till sista byten går fram hel, en ensam för stor rad ger ingen tom bit, ett 400 från servern avbryter utan 65 sekunders väntan, 429 väntas ut precis tre gånger, Ångra i gästläget behåller en logg över 975 avsmakningar, och en avsmakning på en rad som inte finns nekas. Kvar: 1 likvärdig (`withTastings(row, [])`).
- [x] `[P3]` (2026-12-02) `worker/src/systembolaget.ts` 86,56 till 98,81 % (253 mutanter): 6 nya tester i `test/systembolaget.test.ts` för fältnamnen (ursprung, stil, druvor, sortiment, de fyra lagerflaggorna), status 500, 403 med en hel sida, artikelnummer med siffror bara i slutet, anropets huvuden och temperaturens mellanslag. Kvar: 3 likvärdiga (`typeof` bredvid `Number.isFinite` i `num`, och `?.` efter en träff som alltid har grupp 1).
- `src/importParse.ts` 89,12 %, oförändrat och utan nya tester: de 16 överlevande är likvärdiga (`null >= 1` är redan falskt, `String(null)` har inga siffror, `count > 1` ger också 1 för antalet 1) eller onåbara (text mellan `[` och `]` som går att tolka är alltid en lista). 89 % är filens tak.
- Inte mätt: `worker/src/scan.ts` (rankningen, 325 rader) och resten av `worker/src` utom de tre läsarna och `stock.ts`. Deras tester kör i workerd (`worker/vitest.config.ts`), och Strykers vitest-löpare är inte provad mot den poolen. Nästa mutationspass: prova command-löparen med `npm run test:worker` på `scan.ts`.

## Godkända förslag 2026-12-03

Fyra förslag för Flaskor godkända av Patrik 2026-12-02 (cockpitens förslagslista). Tre byggda och live, ett väntar på en migrering. `npm run check` grönt (302 + 113 tester, torrdeploy), Worker `84bc0426`, Pages-körning 47084077503 grön, bundeln `index-N8cBE1Xa.js`.

- [x] `[P2]` (förslag `e6edaffb8606f3be`, byggt 2026-12-03, `000f7a5`) Tumregeln tar hänsyn till druva och region: `EXCEPTIONS` i `shared/window.ts`, tabellen står i CONTEXT §Tumregeln. Och fönstret följer med när natten eller uppdatera-knappen byter årgång på en önskerad (`refreshPatch`). Tester i `shared/window.test.ts` och `worker/test/api.test.ts` (det senare sett rött utan flytten: fönstret stod kvar på 2020 till 2024 när årgången gick från 2019 till 2023). Live mot `flaskor-api.buildapp.se` (`live-api.mjs`, läsande): Barolo 9021501, 2019, 2 480 kr ger 2023 till 2034 (utan undantag 2021 till 2029), Beaujolais 7319801, 2023, 199 kr, Gamay ger 2024 till 2027 (utan 2024 till 2029). Inte provat: en riktig årgångsväxling i molnet, den sker när Systembolaget byter årgång på en önskad vara.
- [x] `[P2]` (förslag `b37f702a7b5e12e8`, byggt 2026-12-03, `bfcfaa5`; commit-meddelandet har id:t felskrivet som `b37f702a8b5e12e8`) AI-importen tar med kategori, producent, drickfönster, anteckning, betyg och typen öl, och prompten nämner Excel, CellarTracker och Vivino. En vit rad utan artikelnummer blev förut "Rött vin" och öl blev vin. Tester i `src/importParse.test.ts`. Kört i Chromium i gästläge på 1 440 och 390 px, lokalt mot `vite` och live (`e2e.mjs`): en vit rad med fönster 2025 till 2030, anteckning och betyg 4 samt en IPA importerade till Källaren med alla fält rätt i `localStorage`, och granskningstabellen visar "Piuze · Vitt vin". Inte provat: ett riktigt AI-svar på en riktig CellarTracker-export (prompten är oprövad mot en AI), och kontovägen (samma `add` som förut).
- [x] `[P2]` (förslag `8c369ac48541d4b4`, byggt 2026-12-03, `341e71c`) Dubblettvarning i Lägg till: "Finns redan: 2 i Källaren" med Öka antalet och Spara ändå, se CONTEXT §Flöden. Tester i `src/duplicate.test.ts`. Kört i Chromium i gästläge på 1 440 och 390 px, lokalt och live (`e2e.mjs`): ny flaska utan varning, samma igen ger varningen och Öka antalet ger en rad med antal 2, annan årgång varnar inte, Spara ändå sparar en rad till, och en rad som bara finns på Önskelistan ger Visa flaskan. Live gick skriptet grönt en gång på 390 px och tre gånger på 1 440 px; den allra första körningen på 1 440 px föll på att Vin-chipset i Lägg till inte syntes inom 30 s (ett steg som inte rör den nya koden), orsaken är inte utredd. Inte provat: varningen på en Systembolagsträff i webbläsaren (matchningen på artikelnummer är enhetstestad) och kontovägen.
- [x] `[P2]` **Patrik:** (förslag `9390c162add76a31`, byggt 2026-12-23 på grenen `feat/prisbevakning`, `8913134`, live 2026-12-26 med Patriks ja, migrering 0011 körd) Önskelistan säger till när ett vin blivit billigare eller är tillbaka. Väntar bara på ett ja till migrering 0011 mot molnets D1 (två tomma kolumner på `drink`, inga rader skrivs om). Ordning: migreringen, sedan Workern, sedan merge till `main`; går Workern ut före migreringen faller nattens skrivning av en vara som blivit billigare eller kommit tillbaka. Belägg i §Kvotbatch 2026-12-23, omgång 2.
- Val tagna åt Patrik: undantagstabellens rader och år (sex rader, kända ytterligheter); förlängning bara från 150 kr; fönstret flyttas vid årgångsbyte också när det satts för hand; en dubblett kräver samma årgång (en rad är ett vin i en viss årgång), så samma artikelnummer i ny årgång varnar inte; rad som bara finns på Önskelistan får Visa flaskan i stället för Öka antalet; importens betyg hamnar i fältet Eget betyg och tas bara emot på skalan 1 till 5 (poäng på 100-skala räknas inte om); en importerad rad utan kategori får tom kategori.

## Nattpass 2026-12-08

Inga öppna punkter som en agent kan bygga ensam (resten är ägar-QA, Patriks val, migreringen för prisbevakningen och uppströms). Fynden nedan kom ur en genomläsning av koden från 2026-12-03 och filtren, och vart och ett föll i sitt headless-skript i Chromium mot `vite` i gästläge före rättningen och gick grönt efter, på 390 och 1 440 px (`import-vintage.mjs`, `dup-open.mjs`, `country-chip.mjs`, `stale-chip.mjs` i lanens temp-mapp `natt2-flaskor`).

- [x] `[P2]` (rättad 2026-12-08, `e519bf4`) AI-importen gav en rad med artikelnummer Systembolagets drickfönster för deras årgång, inte listans: en Barolo 2016 ur källarlistan, där Systembolaget säljer 2023, fick 2027 till 2038 i stället för 2020 till 2031. Tumregeln räknas nu om på listans årgång med samma regel som Workern (druvor och region med), när listan saknar eget fönster. Test i `src/importParse.test.ts`, rött före.
- [x] `[P2]` (rättad 2026-12-08, `000c0ac`) Källaren: ett valt land försvann ur chipsen när landets sista flaska druckits, men filtret låg kvar (det sparas i `localStorage`), så listan visade "inget matchar" utan synligt sätt att slå av det, också efter omladdning. "Alla" nollställer bara kategorin. Det valda landets och kategorins chip står nu kvar och går att slå av.
- [x] `[P3]` (rättad 2026-12-08, `4fc476c`) Samma sak för kategorichipset i Önskelistan (sista raden köpt) och Barskåpet (sista flaskan slut). Där räddade "Alla" filtret, men chipset man slog på var borta.
- [x] `[P3]` (rättad 2026-12-08, `7facd4d`) Dubblettvarningen i Lägg till sa "Finns redan i Barskåpet, men är slut" om en sprit med noll oöppnade och en öppnad flaska, som Barskåpet visar som hemma. Nu "Finns redan i Barskåpet, en öppnad".

## Nattpass 2, 2026-12-08

Fortfarande inga öppna punkter som en agent kan bygga ensam. Fynden kom ur en genomläsning av Barskåpet, detaljvyn och drucken-loggen, och vart och ett föll i sitt headless-skript i Chromium mot `vite` i gästläge före rättningen och gick grönt efter, på 390 och 1 440 px (`bar-empty.mjs`, `wish-detail.mjs`, `tasting-row.mjs` i lanens temp-mapp `natt5-flaskor`).

- [x] `[P2]` (rättad 2026-12-08, `97c1129`) Barskåpet: när varje sprit var slut (inga oöppnade, ingen öppnad) sa listan "Inget matchar." utan filter, och Slut-sektionen syntes inte, så den uppdruckna sorten gick inte att lägga på önskelistan igen från listan. Slut visades bara när minst en sort fanns hemma (sedan `f296d8c`); nu som i Källaren.
- [x] `[P2]` (rättad 2026-12-08, `683969a`) Detaljvyn för en sprit på Önskelistan: brödsmulan sa Barskåpet och Ta bort skickade dit. Nu Önskelistan.
- [x] `[P2]` (rättad 2026-12-08, `d9e9de2`) Köpte fler i detaljvyn på en önskad rad ökade ett dolt antal och raden låg kvar på Önskelistan. Nu flyttas den hem med antalet, som Köpt i Önskelistan (utan prisrutan: inköpspriset sätts inte).
- [x] `[P3]` (rättad 2026-12-08, `da95df8`) En ny eller borttagen avsmakning syntes inte på raden i Källaren eller Barskåpet ("Drucken 8 dec 2026 ★★★★") och inte i sorteringen Senast drucken förrän sidan laddats om; listan hämtas nu om. En avsmakning daterad bakåt hamnade överst i loggen till omladdningen; nu i datumordning direkt. Kontovägen kostar ett `GET /api/drinks` per sparad eller borttagen avsmakning, inte provad mot en riktig Worker.

## Nattpass 3, 2026-12-09

Fortfarande inga öppna punkter som en agent kan bygga ensam. Fynden kom ur en genomläsning av sorteringen, Källarens Slut, detaljvyn och Önskelistan, och vart och ett föll i sitt headless-skript mot `vite` i gästläge före rättningen och gick grönt efter i Chromium på 390 och 1 440 px och i WebKit på 360 eller 390 px (`sort-select.mjs`, `cellar-slut.mjs`, `detail-key.mjs`, `wish-price.mjs`, `timeline.mjs` i lanens temp-mapp `natt7-flaskor`). `overflow.mjs` (ingen sidscroll i sju vyer plus detaljvyerna med Ändra, långa namn) gick grönt på 360 px i Chromium och WebKit.

- [x] `[P2]` (rättad 2026-12-09, `abd1579`) Sorterade man på en tabellkolumn som listan saknar (till exempel Typ) och gick tillbaka till Lista, stod sorteringsväljaren på Pris fast listan var sorterad på typ, och Pris gick inte att välja eftersom det redan var valt. Väljaren visar nu kolumnens namn som ett extra val, i Källaren, Önskelistan och Barskåpet.
- [x] `[P2]` (rättad 2026-12-09, `c051638`) Källaren: Slut-sektionen struntade i sök och filter, så en sökning på ett namn visade alla tomma rader under träffen, och en sökning utan träff visade Slut-sektionen i stället för "Inget matchar". Nu gäller samma filter som i Barskåpet.
- [x] `[P2]` (rättad 2026-12-09, `3dfc983`) Detaljvyn: ett öppet Ändra-formulär följde med när adressen bytte till en annan flaska (bakåtknappen, en länk), och formuläret på den nya flaskan var förifyllt med den förra flaskans fält. Att Spara då skrivit över den nya flaskan är inte provat.
- [x] `[P2]` (rättad 2026-12-09, `db31870`) Önskelistan visade dagspriset men sorterade och visade i tabellen inköpspriset: en flaska köpt för 300 kr, nu 250 kr och tillbaka på Önskelistan, stod "250 kr" men sorterades som 300 och tabellen sa 300 kr. `priceOf` räknar nu en önskad rad på dagspriset, en ägd som förut på inköpspriset. Test i `src/sort.test.ts`.
- [x] `[P3]` (rättad 2026-12-09, `795e067`) Detaljvyns tidslinje skrev alltid "i dag" mellan fönstrets första och sista år, också för ett vin som ska vänta eller som passerat. Nu står "i dag" före eller efter fönstrets år.

## Nattpass 4, 2026-12-09

Fortfarande inga öppna punkter som en agent kan bygga ensam. Fynden kom ur en genomläsning av formulären (Ändra, Skriv in själv, Lägg till, Köpt-arket, drucken-loggen) och detaljvyn, och vart och ett föll i sitt headless-skript mot `vite` i gästläge före rättningen och gick grönt efter i Chromium på 360 och 1 440 px och i WebKit på 390 px (`edit-range.mjs`, `sheet-label.mjs`, `bought-date.mjs` i lanens temp-mapp `natt9-flaskor`).

- [x] `[P2]` (rättad 2026-12-09, `e7b0956`) Ändra och Skriv in själv tog emot orimliga tal: årgången "2019,5" blev namnet "Barolo 2019.5", eget betyg 9 visades "★ 9", alkohol 150 % och ett drickfönster 2030 till 2020 sparades. Nu stoppas de med en egen text på fältet (år ska vara hela år, betyget 1 till 5, alkoholen högst 100, Drick till inte före Drick från). Rättas Drick från går formuläret vidare fast felet satt på Drick till. Samma baklänges fönster i Lägg till ger texten och grå sparknappar.
- [x] `[P3]` (rättad 2026-12-09, `f5f2fd8`) Köpt-arket: ett tryck på ordet "Antal" tog bort en flaska, eftersom en `label` skickar klicket till första knappen i den (minus).
- [x] `[P3]` (rättad 2026-12-09, `4c26e1e`) Drucken-loggen sparade en avsmakning 1 jan 2099, som sedan låg överst. Datumfältet har `max` i dag, och sparningen nekar ett framtida datum med en text (WebKit struntar i `max` vid sparning).
- [x] `[P3]` (rättad 2026-12-09, `7b08d08`) Detaljvyn skrev "Köpt 1 mar 2026" för en rad som önskades i mars och köptes i dag: datumet är radens skapelsedag. Nu "Tillagd". Ett riktigt köpdatum kräver en ny kolumn och en migrering, se HANDOFF.

## Nattpass 5, 2026-12-09

Fortfarande inga öppna punkter som en agent kan bygga ensam. Passet gick flöden de tidigare inte gått: bara tangentbord (Tab genom nio vyer) i Chromium, Firefox och WebKit på 360, 390 och 1 440 px, och AI-importens granskningstabell. Båda fynden föll i sitt headless-skript mot `vite` i gästläge före rättningen och gick grönt efter (`focus-nav.mjs`, `focus-nav-slow.mjs` för WebKit, `import-review.mjs` i lanens temp-mapp `natt11-flaskor`).

- [x] `[P2]` (rättad 2026-12-09, `a15acc6`) På mobil hamnade fokus under bottennavigeringen när man tabbade nedåt (WCAG 2.4.11): i detaljvyn Drack en, Köpte fler, Öppna en, Anteckna och Ta bort flaskan, under Konto exportknapparna och Rensa lokal data. Sidan rullade bara fram elementet till skärmkanten, där navigeringen ligger över. `scroll-padding-bottom` på `html` under 900 px. Grönt i Chromium och Firefox på 360 och 390 px och i WebKit på 360 och 390 px (WebKit rullar efter en kort stund, därför skriptet med paus); 1 440 px har ingen bottennavigering. Gräns: marginalen är fast (96 px plus säkerhetsytan), vid 200 % text blir navigeringen högre.
- [x] `[P2]` (rättad 2026-12-09, `b4ea38c`) AI-importen: en rad som AI:n kallade vin men Systembolaget säger är sprit visade "Önskelistan" efter Alla till Källaren, fast målet i koden var Källaren och raden alltså sparades som ägd (läst ur `importAll`, inte provat i webbläsaren). Målet räknas nu på Systembolagets typ när numret hittats, både vid Alla till och när uppslaget kommer tillbaka. Tabellens kryssruta, målväljare och antalsruta saknade namn för skärmläsare; nu "Ta med X", "Mål för X" och "Antal av X". Att uppslaget som kommer efter Alla till flyttar målet är inte provat i webbläsaren.
- Inte fynd: sökrutornas fokusring sitter på rutan runt fältet (`:focus-within`). Lägg till-rutan har bara platshållaren som namn, vilket räknas som namn. Påminnelsen efter sparning ("Sparat i den här webbläsaren ...") ligger på 360 px över Vin, Sprit och Öl i Lägg till i tio sekunder eller tills den stängs (skripten stänger den). Om det är orsaken till missen 2026-12-03 på 1 440 px är inte utrett.

## Nattpass 6, 2026-12-09

Passet dog vid en hård omstart kl. 14.20 efter en commit, som var pushad och deployad; resten verifierades vid återupptagningen.

- [x] `[P3]` (rättad 2026-12-09, `a7d9ead`) CSV-exporten slog ihop betygen i en kolumn Betyg där Vivinos betyg trängde undan det egna, och öppnad nivå på en sprit saknades. Nu kolumnerna Eget betyg, Vivino-betyg och Öppnad (samma ord som Barskåpet). Täckt i `src/export.test.ts`.

## Kvotbatch 2026-12-23

Två punkter ur backloggen, två beroendepunkter som följde med, och en jakt på kontovägen, som tidigare pass lämnat oprövad. Kontovägen kördes i Chromium mot `vite` på 393 och 1 280 px med ett låtsat API som har Workerns tak på 60 anrop i minuten (`account.mjs` i lanens temp-mapp `kvot-flaskor`): alla kontroller som gällde felen nedan föll före rättningen och gick gröna efter. Inte provat: en riktig inloggning mot molnet.

- [x] `[P2]` (`da84460`) `npm audit` gav 1 kritisk, 4 höga och 5 måttliga (cross-spawn, terser, ws, glob, minimatch), nu 0. Bygget förcachar samma 22 filer med samma hashar som före.
- [x] `[P3]` (`517e26e`) Nattjobbet: spegeln läses i ett D1-anrop och raderna skrivs 100 åt gången. 250 rader kostade 502 D1-anrop, nu 6 (test i `worker/test/assortment.test.ts`, rött mot den gamla koden). Faller en batch körs dess rader en och en, så en trasig rad inte tar de andra (test). Rader utanför spegeln går som förut, högst 50 produktsidor per natt.
- [x] `[P3]` (`663ece3`) `@cloudflare/vitest-pool-workers` är avvecklat och heter `@cloudflare/vitest-plugin`; bytt, och vitest 4 till 5. Bara testverktyg.
- [x] `[P2]` (`cfd499f`) Tabellvyn i Källaren och Barskåpet visade hela listan en gång till under tabellen (och tomtexten två gånger): en klass med `display` slår webbläsarens `[hidden]`. Sett live före, borta live efter på 393 och 1 280 px (`table.mjs`).
- [x] `[P1]` (`14314cd`) En ändring servern nekade gick tillbaka utan ett ord: listan laddades om, och den lyckade omladdningen tog bort felet direkt. Nu står felet kvar, läses upp av skärmläsare (`role="alert"`) och följer med när man rullar (`cfd499f`).
- [x] `[P1]` (`14314cd`) Över 60 anrop i minuten på ett konto: Ta bort på 80 markerade rader stannade efter 56, och Ångra la tillbaka alla 80, alltså 24 dubbletter. AI-importen av 80 artikelnummer sa "Hittades inte, sparas som egen" om 24 som fanns, och sparningen föll. Nu väntas taket ut (`src/patient.ts`, delad med JSON-importen) med raden "Många på en gång. Resten tas om en minut, låt sidan vara öppen.", och Ångra lägger bara tillbaka det som togs bort. Dagstaket ger fel direkt i stället för väntan.
- [x] `[P2]` (`14314cd`) En AI-import som bröts halvvägs slängde resten av listan. Nu står det osparade kvar i tabellen och utkastet, med hur många som sparades, och Importera igen ger inga dubbletter. Namn över 200 tecken kapas i stället för att fälla importen.
- [x] `[P3]` (`14314cd`) En länk utan `https://` i Ändra nekades av servern efter att formuläret stängts. Formuläret säger nu till på fältet, för gäst och konto.
- Känd gräns: en stor markering på ett konto tas bort ett anrop i taget, cirka 60 rader i minuten, och stängs sidan medan den väntar ligger resten kvar. En egen route för flera rader löser det om någon stöter på det.

## Kvotbatch 2026-12-23, omgång 2

Skripten `switch.mjs` (kontobyte), `guest.mjs` (gäst till konto) och `news.mjs` (prisbevakningen) ligger i lanens temp-mapp `kvot2-flaskor`. De två första byter ut Firebase-SDK:n och API:t mot låtsade, så de rör inga riktiga konton, också när de körs mot live-sidan.

- [x] `[P1]` (`c2efa03`) En import eller massåtgärd som väntade på minuttaket levde kvar efter utloggning, och resten gick till nästa konto som loggade in. `switch.mjs` före rättningen: av 80 importerade rader hamnade 24 i konto B, utkastet skrevs tillbaka efter utloggningen och B skickades till Önskelistan; Ta bort och Lägg på önskelistan igen skickade A:s id:n som B. Nu binds åtgärden till sessionen (`src/session.ts`): inget anrop, utkast, ångra-rad eller navigering efter bytet. Gäller AI-importen och dess uppslag, massåtgärderna, Ångra, JSON-importen, gästens uppladdning, lagerkollen och omladdningen av listan (som annars kunde spara A:s lista i webbläsaren efter utloggningen). Enhetstester i `src/patient.test.ts` och `src/local.test.ts`; skriptet föll på 12 kontroller före och är grönt efter, lokalt och live.
- [x] `[P2]` (`c2efa03`) Konto saknade Logga ut när servern inte svarade, till exempel medan en stor import väntade på minuttaket eller utan nät. Knappen visas nu alltid för en inloggad. Hittad av `switch.mjs`.
- [x] `[P3]` (`8883cac`) Beroenden inom samma huvudversion: jose 6.3.1, vite 8.4.5, typescript 7.1.2, plugin-react 6.4.0 och typerna. 0 sårbarheter.
- [x] `[P3]` Gästens uppladdning vid inloggning körd i webbläsaren mot live-bundeln med låtsad inloggning (`guest.mjs`): 90 rader till ett tomt konto utan dubbletter, inget blandas in i ett konto med rader, Lägg till under Konto laddar upp, och ett byte mitt i lämnar resten i webbläsaren. En riktig inloggning återstår (§Gästläge och export).
- Förslaget om prisbevakning (`9390c162add76a31`) är byggt på grenen `feat/prisbevakning` (`8913134`): en ruta överst i Önskelistan, "Billigare: X, 189 kr (var 219 kr)" och "Tillbaka hos Systembolaget: X", i 30 dagar, högst fem rader, bara varor som finns i lager. 319 + 116 tester, migrering 0011 körd mot lokal D1, `news.mjs` grönt på 360, 393 och 1 280 px och skärmbilderna granskade. De andra tre förslagen i listan var redan byggda 2026-12-03.
- Känd gräns: rader som en gäst inte hunnit ladda upp ligger kvar i webbläsaren och erbjuds nästa konto som loggar in där, som förut.
- Auditraderna mättes om (CONTEXT §Audits). Headers faller bara på CSP utan `script-src`, som sätts av zonregeln för hela buildapp.se. Lighthouse kräver en isolerad testadress och TLS-betyget en registrerad SSL Labs-adress i verktyget; inte mätta. internet.nl, Search Console, OWASP och ZAP inte körda.

## Kvotbatch 2026-12-23, omgång 3

All källkod läst i sin helhet, med tester, migreringar och workflows (inte fixturer, `stores.json` och genererade typer). Varje rättning har ett test eller en webbläsarkörning som var röd före. `race.mjs` och `shots.mjs` ligger i lanens temp-mapp `kvot3-flaskor`, med låtsad inloggning och låtsat API.

- [x] `[P1]` (`8ed0335`) JSON-importen under Konto läste filen innan den band sig till kontot: byttes kontot under läsningen hamnade raderna i nästa konto. `race.mjs` före: "As rad" i konto B, efter: inget. Test i `src/local.test.ts`. Övriga anropare genomgångna, bara raderingen nedan hade samma fel.
- [x] `[P1]` (`1c39313`, `3cb6d0e`) Radera kontot: byttes kontot medan servern svarade raderades det nya kontots Firebase-användare. `race.mjs` före: B raderad, efter: ingen. Utan byte raderas A som förut. Test i `src/auth.test.ts`.
- [x] `[P1]` (`12600a3`) Snabba tryck på Drack en eller Köpte fler på ett långsamt nät: svaret på ett tidigare tryck skrev tillbaka ett äldre antal, som nästa tryck räknade från. Tre tryck från 5 gav 3, nu 2. Bara svaret på radens senaste ändring används (`src/latest.ts`).
- [x] `[P2]` (`64320b1`) Bytte man butik medan saldot hämtades stod den förra butikens saldo under den nya butikens namn, i detaljvyn och på Önskelistan. Den senaste kollen gäller nu.
- [x] `[P3]` (`8d13a5d`) "Tillagd" och Sipdeck-kopplingens datum visade dagen före för det som sparats mellan midnatt och 01 (02 på sommaren): D1:s tidsstämpel är UTC men lästes som lokal tid.
- [x] `[P2]` (`d70ab04`) AI-importen tappade priset "179:-" och läste "1.299 kr" som 1,299. Negativa priser blir tomma.
- [x] `[P2]` (`92c9bb1`) En Caviste-länk utan www eller avslutande snedstreck gick inte att hämta: Caviste svarar 301 (mätt med curl) och omdirigeringar följs med avsikt inte. Adressen skrivs nu om till den slutliga.
- [x] `[P2]` (`46b1ee1`) Var en sparad Vivino-sida borta (404) och namnsöket utan träff raderades länken och betyget. Nu stämplas bara datumet.
- [x] `[P3]` (`88f5068`) Antalet i AI-importens tabell kunde bli 2,5 (inklistrat), och en export med en sådan rad nekas vid import. Nu alltid heltal.
- [ ] `[P2]` **Val för Patrik:** nya viner får inget Vivino-betyg när de sparas, fast CONTEXT §Vivino-betyg och beslut 35 säger det. `withVivino` i `worker/src/index.ts` hoppar över raden när `vivino_rating` finns med, och appen skickar alltid `null`. Betyget kommer med nattjobbet (20 viner per natt) eller uppdatera-knappen. Att slå på det igen kostar en hämtning på 1,7 MB per sparat vin, också för varje rad i en bulkimport, så sparandet tar längre tid. Alternativet är att låta natten sköta det och rätta texten.
- [ ] `[P3]` Obekräftat val: "Öppna en" i Barskåpet när en flaska redan är öppen sätter nivån till full, och det som var kvar i den gamla räknas inte. Kan vara avsikten.

## Kvotbatch 2026-12-23, omgång 4

Appen använd som en människa i headless Chromium mot `vite` med låtsad inloggning och låtsat API: gäst från första besöket till sparad flaska med bara tangentbord (1 280 px) och bara tryck (393 px), inloggad med 0 till 60 rader, långa svenska namn, utan nät, långsamma svar, omladdning mitt i och zoom (640 och 320 px bredd utan sidscroll). Skripten ligger i lanens temp-mapp `kvot4-flaskor`. Webbläsarkörningarna var röda på koden före och gröna efter, och varje ny testfil är bevisad genom att koden brutits en gång, där inget annat står.

- [x] `[P1]` (`7331e68`) Efter Drack en, Köpte fler eller Ändra försvann "Drucken" ur raden, och togs flaskan sedan bort lade Ångra tillbaka den utan sina avsmakningar. Serverns svar på en enskild rad bär alltid noll avsmakningar, och listan tog det för sant. `log.mjs`: 0 av 1 anteckning tillbaka före, 1 av 1 efter. `src/rows.ts`.
- [x] `[P1]` (`71129fa`) Utan nät stängdes Ändra och texten försvann, och antalet stod kvar på ett tal som aldrig sparats. Nu står formuläret kvar tills servern svarat, listan går tillbaka till det sparade, och Ångra efter massflytt gäller bara raderna som flyttades. En lista som var på väg under ett tryck skrev dessutom tillbaka det gamla antalet: två tryck från 5 gav 4, nu 3 (`src/writeGuard.ts`).
- [x] `[P1]` (`107e0b6`) AI-importen: svar från en övergiven lista kunde hamna på fel vin i nästa, "inget svar" kallades "Hittades inte", och en omskriven 6:a i antalet blev 16. Nu finns Hämta igen.
- [x] `[P1]` (`69c36ff`) Enter på Drack en i en rad räknade ner och öppnade dessutom flaskan.
- [x] `[P2]` (`86243ef`) En flaska långt ner i listan öppnades en bit ner i detaljvyn, och tillbaka hamnade man överst. Nu överst respektive på samma ställe.
- [x] `[P2]` (`65d5421`) Sökningen krävde hela frasen i ett fält, så "barolo 2019" gav inget. Varje ord får nu träffa valfritt fält, också i butiksväljaren.
- [x] `[P2]` (`7aa9f8e`) "Släng dem" under Konto och "Ta bort anteckningen" raderade på ett tryck utan ångra. Nu två tryck, som Ta bort flaskan.
- [x] `[P2]` (`0025b90`) Kolla lagret för alla sa inget när Systembolaget inte svarade. Inget eget enhetstest, bara webbläsarkörningen.
- [x] `[P3]` (`b95e0a0`) Lägg till sparade ett drickfönster på år 20 till 30. Samma krav som i Ändra nu.
- [x] `[P3]` (`ac01aa8`) Med en förhandsvisning framme fanns ingen knapp för att hämta ett nytt nummer. Inget eget enhetstest, bara webbläsarkörningen.
- [x] `[P2]` (`aa028a5`) Nya tester för otestad kod i Workern: avsmakningar, uppdatering, lager och export når inte ett annat hushåll, och en trasig rad i nattens skrivning tar inte de andra med sig. Ingen bugg hittad där.
- [x] `[P3]` (rättad 2026-12-28, se §Kvotbatch 2026-12-28) Laddas sidan om mitt i Ändra försvinner det man skrivit. Importens utkast överlever, formuläret gör det inte.
- [ ] `[P3]` Under cirka 200 px bredd (telefon med 200 % sidzoom) ger långa namn sidscroll. 320 px, gränsen i WCAG 1.4.10, klaras.

## Kvotbatch 2026-12-23, omgång 5

Granskning av dagens ändringar (`3117f52` till `0bd8131`). Fyra fel, alla från omgång 4, bekräftade i headless Chromium mot `vite` med låtsad inloggning och låtsat API (`review.mjs` och `probe.mjs` i lanens temp-mapp `kvot5-flaskor`): röda före, gröna efter.

- [x] `[P1]` (`5d95c9f`) Bytte man flik under en AI-import hämtades hela listan en gång per sparad rad, mot taket på 60 anrop i minuten och D1:s läskvot. 28 hämtningar på 30 rader före, 1 efter. Kom från `71129fa`. Test i `src/writeGuard.test.ts`.
- [x] `[P1]` (`beaf8cc`) Medan en massflytt väntade på minuttaket: en flaska man tog bort kom tillbaka i listan, och ett tryck på Köpte fler skrevs över med det gamla antalet på skärmen. Servern hade rätt hela tiden. Kom från `7331e68`. Test för den borttagna raden i `src/rows.test.ts`, antalet bara i webbläsarkörningen.
- [x] `[P2]` (`22bd4d6`) Bytte man flik medan en import väntade byttes "Många på en gång" mot "Något gick fel", som stod kvar fast importen lyckades. Bara webbläsarkörningen.
- [x] `[P3]` (`b46ee4f`) Tillbaka, framåt och tillbaka igen hamnade överst i listan i stället för där den lämnades. Bara webbläsarkörningen.
- [x] `[P2]` (rättad i omgång 6) Tappar man nätet när man trycker Ångra efter en massborttagning försvinner Ångra, och raderna går inte att få tillbaka. Reproducerat i `probe.mjs`. Äldre än idag (`runUndo` stänger rutan innan den kört).
- [x] `[P3]` (rättad 2026-12-28, se §Kvotbatch 2026-12-28) På 393 px går importens granskningssida att rulla 4 px i sidled: `.fl-chips--scroll` har marginalen -20 px men sidan 16 px. Äldre än idag.

## Kvotbatch 2026-12-23, omgång 6

Felinjektion: vad som händer med det någon skrivit in när något går sönder halvvägs. Webbläsarskripten (`faults.mjs`, `extra.mjs`, `full.mjs` och `day.mjs` i lanens temp-mapp `kvot6-flaskor`, headless Chromium mot `vite` med låtsad inloggning och låtsat API) och `worker/test/faults.test.ts` (riktig Worker och lokal D1). Workern är `1a44f50`, klienten `23429bc`. Det som står nedan var rött mot koden före och grönt efter, om inget annat sägs.

| Skrivning | Sanningen | Bekräftad | Obekräftat |
| --- | --- | --- | --- |
| Ny flaska, avsmakning, import till kontot | D1 | när svaret kommit | formuläret, filens rest eller utkastet står kvar, nytt försök har samma nyckel |
| Antal, Ändra, Köpt, massflytt | D1 | när svaret kommit | listan hämtas om; går det inte visas den senast bekräftade med felet överst |
| Borttagning, massborttagning | D1 | när svaret kommit | listan hämtas om; det som är borta går att ångra i tio minuter, bara i minnet |
| Gästens flaskor | `localStorage` (`flaskor.local`) | direkt | tas bort lokalt först när kontot svarat |
| Importutkastet | `localStorage` (`flaskor.importDraft`) | direkt | krymper för varje sparad rad |
| Gå med, radera konto | D1 | när svaret kommit | en transaktion för medlemskapet; klienten frågar servern vilket hushåll det blev |

- [x] `[P1]` Gick inloggningens token inte att förnya (nätet borta) skickades anropet utan huvud, fick 401, och användaren loggades ut och förlorade importutkastet. Nu ett nätfel som vilket som helst. Ett riktigt 401 provar en ny token en gång först (datorns klocka kan gå fel), aldrig efter ett kontobyte. Test i `src/api.test.ts`.
- [x] `[P1]` Workern svarade 401 också när Googles nycklar inte gick att hämta, alltså utloggning för alla vid ett avbrott hos Google. Nu 503.
- [x] `[P1]` Kom svaret bort efter att servern sparat gav nästa försök en dubblett: ny flaska, avsmakning, AI-import, JSON-import (100 rader av 60) och gästens uppladdning (90 av 50). Nu bär varje sådant anrop en nyckel (CONTEXT §Arkitektur).
- [x] `[P1]` Två flikar som loggade in samtidigt laddade båda upp gästens flaskor (100 av 50). Nyckeln räknas ur innehållet, så den är lika i båda. Uppladdningen rensar inte heller längre en flaska som en annan flik sparat under tiden.
- [x] `[P1]` Två enheter räknade antalet från var sin skärm: 5 flaskor, två druckna på den ena och en på den andra blev 4. Nu 2, klienten skickar antalet den räknade från.
- [x] `[P1]` Ändra sparade alla fält och skrev över det någon annan ändrat under tiden. Nu bara de fält som ändrats.
- [x] `[P1]` Dog fliken mitt i en AI-import och listan lästes in igen kom sparade rader två gånger. Utkastet skrivs nu från första raden och bär nycklar och valda mål.
- [x] `[P2]` Dog anropet mellan två skrivningar i Workern: importen gav flaskor utan logg, inbjudningskoden förbrukades utan att någon gick med, och ett raderat konto lämnade flaskorna kvar. Nu en transaktion var.
- [x] `[P2]` Ångra försvann vid nätfel. Nu står den kvar tills allt är tillbaka, och nästa tryck gör bara resten.
- [x] `[P2]` En massåtgärd stannade vid en rad som redan tagits bort på en annan enhet, och en borttagning vars svar kom bort gick inte att ångra.
- [x] `[P2]` Köpt stängde rutan innan det sparats, så antal och pris försvann utan nät. Nu står rutan kvar med felet i sig. Skärmbilder på 393 och 1 280 px.
- [x] `[P2]` Sidan blev vit när webbläsaren spärrar lagring helt. Nu går den att använda (`src/storage.ts`).
- [x] `[P2]` Kom nätet tillbaka stod felet och den gamla listan kvar tills fliken bytts, och den som öppnat sidan utan nät fick inloggningen tills sidan laddats om. Fallet med inloggningen är bara kört mot den nya koden.
- [x] `[P3]` Ett flikbyte hämtade listan två gånger. Gå med i ett hushåll sa "Något gick fel" fast det gått bra. Radera kontot utan nät sa att inloggningen misslyckats.

Kört utan fynd: 409, 429 och 500 när en flaska sparas, full lagring som gäst, fyra snabba tryck på Drack en. Ett dygn med snabb klocka (288 flikbyten, 200 rader): lyssnare 789 före och efter, noder 6 694 före och efter, minne 16,4 till 17,2 MB, 312 listhämtningar. Nycklarna i `sb_meta` städas av nattjobbet efter 30 dagar (test).

- [ ] `[P3]` Kommer varken svaret eller listan fram efter ett tryck på antalet skickas nästa tryck som ett bestämt antal, så en ändring på en annan enhet just då kan skrivas över (`shortcut:` i `src/store.tsx`). En nyckel per tryck löser det.
- [ ] `[P3]` Dör Workern precis efter att någon gått med i ett hushåll ligger det gamla, tomma hushållet kvar tillsammans med Sipdeck-kopplingar medlemmen gett det. Bara läst, inte kört.

## Kvotbatch 2026-12-28

Den byggda sidan körd på sin riktiga adress i headless Chromium och WebKit: filerna ur `dist` med zonens riktiga huvuden, riktig Firebase-SDK, riktiga flaskfoton, låtsat konto och API. Skripten (`csp.mjs`, `gapi.mjs`, `sw.mjs`, `drafts.mjs`) ligger i lanens temp-mapp `kvot-flaskor`; med `LIVE=1` kör samma skript mot det som ligger ute.

- [x] `[P2]` Sidan saknade gräns för vilka skript som får köras. Mätt live före: sidans huvud är `frame-ancestors 'none'; base-uri 'self'; object-src 'none'` plus X-Frame-Options, HSTS, nosniff, Referrer-Policy och Permissions-Policy; API:t hade bara HSTS och nosniff. Nu har sidan en strikt policy (`csp.ts`, CONTEXT §Arkitektur) och API:t en helt stängd. Före: ett inbäddat skript kördes. Efter: det stoppas, och ett anrop till en främmande adress också. Inga brott i tio vyer som gäst och med konto, plus Google-fönstret (fram till Googles inloggning), fel lösenord, foto till skanningen, namnsök, uppslag, import, export som gäst, flaskfoton från Systembolaget och Caviste, och service workern med servern borta. På vägen: WebKit sätter själv en stil på varje `<select>`, och Googles skript skickar ibland en mätning; båda är insläppta exakt. Den första utläggningen (`5a8c85d`) stoppade Cloudflares besöksstatistik, som zonen lägger in och som inte finns i bygget; kontrollen mot live-sidan hittade det och den är insläppt sedan dess. Tester i `test/csp.test.ts` och `worker/test/api.test.ts`.
- [ ] `[P3]` **Patrik, zonen:** den automatiska Headers-raden läser bara svarshuvudet och fortsätter visa fail tills zonregeln för buildapp.se får `script-src`. En regel för hela zonen träffar alla appar där; en egen för `/flaskor/*` måste bytas varje gång Firebase-versionen byts (import-mappens hash). Sidans egen policy gäller oavsett.
- [x] `[P3]` Det man skrivit i Ändra eller Skriv in själv överlever en omladdning, ett sidbyte och en misslyckad sparning, och erbjuds tillbaka med Fortsätt eller Släng (två tryck). `drafts.mjs` på 393 och 1 280 px: texten borta före, tillbaka efter, också ett halvskrivet tal och drickfönstret ur förhandsvisningen. Har en annan enhet ändrat andra fält under tiden står det kvar. Tester i `src/draft.test.ts`. Gäller inte en flaska som hämtats från Systembolaget och inte sparats: den hämtas om.
- [x] `[P3]` Importens granskningssida går inte längre att rulla i sidled: 4 px för bred före, 0 efter, på 360 och 393 px i båda webbläsarna.

## Hyllan, 2026-12-29

Vald efter en jämförelse med InVintory, CellarTracker, Cellarion, Wine Cellar, Vivino, Vinify och Vinslipp: flera av dem har en bild av källaren eller användare som ber om en, Flaskor hade bara 32 till 56 px stora foton i listor.

- [x] `[P2]` (byggd 2026-12-29) Vyn Hylla i Källaren och Barskåpet, se CONTEXT §Vyer. Test i `src/components/Shelf.test.ts`. `shelf.mjs` i lanens temp-mapp `forska2-flaskor` mot byggd `dist` med sidans policy, gästläge, 48 rader, de flesta med riktiga foton från Systembolaget och Caviste, på 320, 393 och 1 280 px: ingen sidscroll, tre val synliga, flaskorna står på hyllplanet, chips, Drick nu, sök och sortering gäller hyllan, valet överlever omladdning, tillbaka från en flaska ger samma ställe, okänd sparad vy ger listan, axe 0 fel. Chromium grönt. WebKit grönt utom Tab till en flaska: Safaris Tab hoppar över länkar som standard, i hela appen. Önskelistan är pixel för pixel som live på de tre bredderna, i lista och tabell. Inte provat: en riktig telefon och ett riktigt konto.
- [x] `[P3]` (rättad 2026-12-29) Hyllan vid 200 % text på 393 px: spalterna stod kvar på 76 px, så pillren gick in i varandra och namnen kapades till några bokstäver. Spaltbredden följer nu textstorleken (två flaskor per rad i stället för fyra); vid vanlig storlek är det lika många per rad som förut (3, 4 och 9 på 320, 393 och 1 280 px). `probe.mjs` i lanens temp-mapp `forska2-prov-flaskor` föll mot live i Chromium och WebKit och är grönt mot den rättade `dist`.
- [ ] `[P2]` `needs-triage` Exempelkällare för nya gäster: en knapp i den tomma Källaren som visar appen med några påhittade flaskor. Märks bara av den som inte har några flaskor än.
- [ ] `[P3]` `needs-triage` Ångra och en frivillig stjärnrad direkt efter Drack en. Beslut 16 säger ingen ruta och inget betyg där, så det kräver Patriks ja.
- [ ] `[P3]` `needs-triage` Världskarta över var flaskorna kommer ifrån. Tunn med några tiotal rader, och nära översiktssidan Patrik redan sagt nej till.

## Tecknade flaskor, 2026-12-29

Vald efter en jämförelse med BarShelf, My Bar Shelf, InVintory, Cellarion, Wine Cellar, CellarTracker och Vinify. Barskåpets 18 seedade sorter saknar foto, och namn som "Gin" har inget rätt foto att hämta, så de visades som randiga rutor.

- [x] `[P2]` (byggd 2026-12-29) Flaskor utan foto ritas efter sort, och en öppnad sprit visar hur mycket som är kvar, se CONTEXT §Vyer. Tester i `test/bottleLook.test.ts` (varje vinsort, öl, alla 18 sorter ur `seed/barskap.tsv`) och `src/components/DrawnBottle.test.ts`. `drawn.mjs` i lanens temp-mapp `forska4-flaskor` mot byggd `dist` med sidans policy, gästläge, 393 och 1 280 px i Chromium och WebKit: Källaren och Barskåpet i lista och hylla, Önskelistan, detaljvyn, Lägg till och Importera utan randig ruta, trasig bild eller sidscroll; flaskorna står på hyllplanet; minus sänker vätskan en fjärdedel utan omladdning; en rättad bildlänk ger fotot igen; tvingade färger och 200 % text i Chromium. En lista med bara foton är byte för byte samma skärmbild som live före ändringen. 300 ritade flaskor på hyllan: 59 ms. axe ger inget nytt fel; de två som finns är äldre (nedan). Topplistan använder samma komponent men kräver konto och är inte sedd i webbläsaren.
- [ ] `[P3]` `needs-triage` Vin utan kategori i Källaren ger ett tomt chip utan namn (axe `button-name`) och en grupp utan rubrik. Äldre än idag, sett live med `drawn.mjs`. Importens granskningstabell har också en tom rubrikcell (`empty-table-header`).
- [ ] `[P2]` `needs-triage` Byt foto: en knapp i detaljvyn som söker flaskans namn hos Systembolaget och byter bara bilden när man trycker på rätt träff. Söket och träfflistan finns redan. Hjälper inte sorter som bara heter Gin eller Mörk rom.
- [ ] `[P3]` `needs-triage` Eget foto på flaskan. Kräver lagring av bilder och en ny rad i integritetstexten.
- [x] `[P2]` (rättad 2026-12-29) När sista fjärdedelen druckits ritades flaskan full igen i Slut och i detaljvyn. Nu tom; en önskad flaska är full som förut. `probe.mjs` i lanens temp-mapp `forska4-prov-flaskor` föll mot live i Chromium och är grönt mot den rättade `dist` i Chromium och WebKit på 393 och 1 280 px. Test i `src/components/DrawnBottle.test.ts`.
- [x] `[P3]` (rättad 2026-12-29) Systembolagets Campari och Aperol sparas som vin och ritades som en grågrön vinflaska fast träfflistan visade en röd spritflaska; alkoholfri öl blev vinflaska. Nu samma teckning före och efter valet, och Lillet är inte längre röd. Jämfört på 30 av Systembolagets kategorier mot det riktiga söket. Test i `test/bottleLook.test.ts`.
- [ ] `[P3]` `needs-triage` En flaska med kategorin `__proto__` kraschar Källaren (`S.categoryShort` är ett vanligt objekt). Äldre än idag, kräver att man skriver just det ordet.
- Redan i backloggen sedan §Hyllan och inte upprepade: exempelkällare för nya gäster, och Ångra direkt efter Drack en.

## Packa upp, 2026-12-29

Belägg: `src/unpack.test.ts`, och `unpack.mjs` (eget skript utanför repot) mot byggd app i Chromium och WebKit, 393 och 1 280 px plus 320 px och 200 % text, i gästläge och med låtsat konto och API.

- [x] `[P1]` Sex flaskor (två önskade, en ägd, en sprit, två nya) ställs in med 11 tryck och en sparning. Uppmätt i skriptet; genom Lägg till är det fyra tryck per flaska och en detaljsida efter varje.
- [x] `[P1]` Ingen dubblett när en skrivning faller eller svaret kommer bort: fjärde skrivningen fälld, och vart och ett av de sex svaren tappat med omladdning och nytt försök.
- [x] `[P2]` Ångra ger tillbaka alla rader som de var. Utloggning mitt i en sparning stannar tyst och tömmer kassen.
- [x] `[P1]` (rättad 2026-12-29) Trycktes Ställ in medan en sökning eller ett foto var på väg kunde flaskan försvinna: lades den på en rad som just skrevs gick den bort med raden. Knappen väntar nu in sökningen. `probe.mjs` i lanens temp-mapp `forska6-prov-flaskor`, i Chromium och WebKit: 3 + 2 gav 4 före, 5 efter. Bara webbläsarkörningen, som de två närmast.
- [x] `[P2]` (rättad 2026-12-29) Ångra efter att en av flaskorna druckits gav tillbaka det gamla antalet: 3 + 1 - 1 druckna gav 3, nu 2. Kommer svaret på Ångra bort och man trycker igen blir allt ändå som före.
- [x] `[P2]` (rättad 2026-12-29) Rensa lokal data lämnade kassen kvar.
- [x] `[P2]` (rättad 2026-12-29) En flik som visat kassen och sedan en annan vy behöll den i minnet, så en kasse som ställts in i en annan flik gick att ställa in en gång till. Test i `src/unpack.test.ts`, rött före, och `probe.mjs`.
- [ ] `[P3]` `needs-triage` Ångra tömmer det som ställts in men lägger inte tillbaka flaskorna i kassen, så den som bara ville rätta ett antal får börja om.
- [ ] `[P2]` `needs-triage` Foto av kvittot fyller kassen med flaskor, antal och pris. Kräver ändring i Workern, delar Geminis gratiskvot och behöver ett riktigt kvitto att prova mot.
- [ ] `[P3]` `needs-triage` Gästerna kommer strax: stora flaskor som är redo nu, med temperatur och karaffering. Ligger nära "Vad öppnar vi ikväll?", som Patrik sagt nej till, så det kräver hans ja.
- Byt foto, Exempelkällare och Ångra efter Drack en kom också upp i jämförelsen. De står redan ovan som `needs-triage`.

## Dags att dricka, 2026-12-29

Vald efter en jämförelse med InVintory, CellarTracker, CellarLog, Cellarion, Wine Cellar och Vinify. Antalet stod redan i Källaren men gick inte att trycka på, och filtret Drick nu låg utanför skärmen på en telefon.

- [x] `[P2]` (byggt 2026-12-29) Chipset "Dags att dricka N" först i Källarens filterrad ersätter både texten och Drick nu, se CONTEXT §Vyer. Test i `src/due.test.ts`, med nyår. `due.mjs` i lanens temp-mapp `forska8-flaskor` mot byggd `dist` i gästläge med påhittade viner, 320, 393 och 1 280 px i Chromium och WebKit: hela chipset syns utan att rulla raden, första flaskan börjar 368 px ner på 393 px mot 406 live med samma data, lika många rader som talet, samma lista tillbaka efter ett tryck till, omladdning, tillbaka från en flaska, Lista, Hylla och Tabell, noll redo, tom källare, äldre sparat läge och 200 % text. axe ger inget fel, Barskåpet och Önskelistan är byte för byte som live på 393 och 1 280 px. Tvingade färger bara i Chromium: ett valt chip går nu att skilja från ett som är av, i alla vyer. Inte provat: en riktig telefon och ett riktigt konto.
- [x] `[P2]` (rättad 2026-12-29) Chipset lovade fler än det visade när ett annat filter var valt: med landet Italien sparat, vars chip ligger utanför skärmen på 393 px, stod det 7 och trycket gav 2. Talet följer nu sök, kategori och land. `probe.mjs` i lanens temp-mapp `forska8-prov-flaskor` föll mot live i Chromium och WebKit på 393 och 1 280 px och är grönt mot den rättade `dist`. Test i `src/views/Cellar.test.ts`, rött före.
- [x] `[P2]` (rättad 2026-12-29) Tryckte man bort sista flaskan av misstag i Dags att dricka försvann raden utan spår, eftersom Slut var dolt. Slut ligger nu kvar hopfälld sist, som i det gamla filtret Drick nu. Samma skript och testfil, röda före.
- [ ] `[P3]` `needs-triage` Viner som passerat fönstret syns inte i Dags att dricka, så ett vin till och med 2026 försvinner därifrån 1 januari. Alternativ: en tredje grupp sist. Ändrar vad talet betyder, så det är Patriks val.
- Exempelkällare, Ångra efter Drack en, Byt foto, foto av kvittot och Gästerna kommer strax kom upp igen i jämförelsen. De står redan ovan som `needs-triage`.

## Vinlistan, 2026-12-29

Vald efter en jämförelse med CellarTracker, InVintory, Cellarion, Home Bar Hero, VinoCell och Wine Cellar. Flaskor visade bara ägarens lista, med priser och knappar som ändrar antalet, så den gick inte att räcka över till en gäst.

- [x] `[P2]` (byggt 2026-12-29) Knappen Vinlista i Källaren och Barskåpet, se CONTEXT §Vyer. Tester i `src/menu.test.ts` och `src/hash.test.ts`. `menu.mjs` i lanens temp-mapp `forska10-flaskor` mot byggd `dist` med sidans policy, i Chromium och WebKit på 320, 393 och 1 280 px, gästläge och låtsat konto: ett tryck öppnar listan, inget pris, antal, betyg eller anteckning i text eller markup, ingen sidscroll (inte heller vid 200 % text), tryckytor minst 44 px, axe 0 fel, valen överlever omladdning, Tillbaka går rätt, tomma lägen, 300 rader på under 0,5 s, och `flaskor.menu` borta efter Rensa lokal data, gäst till konto, kontobyte och utloggning. Fem PDF:er ur Chromium med upp till 40 poster: inga knappar, inget privat, ingen ensam rubrik sist på en sida, också när utskriften görs mitt i Ändra.
- [x] `[P3]` (rättat 2026-12-29) Tvingade färger i Chromium: texten på ett valt chip doldes av webbläsarens platta i samma färg. Sett på urvalet i Vinlistan, rättat i den delade regeln för valda chips. Chipsen i de andra vyerna är inte sedda efteråt.
- [x] `[P2]` (rättad 2026-12-29) Hade man just ställt in, tagit bort eller flyttat flaskor stod raden "Tog bort 1 flaska, Ångra" kvar över Vinlistan i upp till tio minuter, så en gäst kunde ändra i källaren. Nu är den borta där och finns kvar när man går tillbaka. `probe.mjs` i lanens temp-mapp `forska10-prov-flaskor` mot byggd `dist`, 393 och 1 280 px i Chromium och WebKit: röd före, grön efter. Bara webbläsarkörningen.
- [x] `[P3]` (rättad 2026-12-29) Ett vin med årgången i namnet fick den två gånger: "Barolo Riserva 2016 2016". Test i `src/menu.test.ts`, rött före. Ett annat årtal i namnet ("1865 Carmenère 2021") påverkas inte.
- [x] `[P3]` (rättad 2026-12-29) Med bara texten förstorad till 200 % på 1 280 px gick ett land på två rader in i nästa land (Nya Zeeland över Storbritannien). Samma skript, rött före. I vanlig storlek är listan samma skärmbild, byte för byte, på 393 och 1 280 px i båda webbläsarna.
- [ ] `[P3]` `needs-triage` Knappen i Källaren öppnar alltid Allt, också när man förra gången valde Källaren i listan. Den som aldrig vill visa spriten väljer om varje gång.
- [ ] `[P3]` `needs-triage` Mörkt läge för kvällsbruk. Rör varje vy och går emot beslut 8 (ljust och luftigt), så det kräver Patriks ja.
- Byt foto, Exempelkällare, foto av kvittot i Packa upp, och Ångra med stjärnrad efter Drack en kom upp igen i jämförelsen. De står redan ovan som `needs-triage`.

## Servera, 2026-12-30

Vald efter en jämförelse med Vinquando, Wine Temperatures, Cellarion, InVintory, CellarTracker, Oeni och Wine Cellar. Serveringstemperatur och karaffering fanns på raderna men stod bara som två siffror.

- [x] `[P2]` (byggt 2026-12-30) Servera i detaljvyn och På gång i Källaren, se CONTEXT §Flöden och §Vyer. Tester i `src/serving.test.ts` och `src/servingPlans.test.ts`. `serv.mjs` i lanens temp-mapp `forska12-flaskor` mot byggd `dist` med sidans policy och fast klocka, i Chromium och WebKit på 320, 393 och 1 280 px, gästläge och låtsat konto: Barolo ger 17:00, 18:30 och 19:00, ett vitt på 10 grader med två timmars karaff ger ett steg 17:00 och servering 19:00, Kylen byter stegen, planen överlever omladdning, syns i Källaren, går från "om 25 min" till "nu", och är borta efter Ta bort planen, Rensa lokal data, gäst till konto, kontobyte och utloggning. Inget i Vinlistan, på sprit eller på önskade rader. Tryckytor minst 44 px, ingen sidscroll (inte heller vid 200 % text), tangentbord, axe inget nytt fel, tom konsol. Källaren utan plan är byte för byte samma skärmbild som live före ändringen (Chromium, tre bredder).
- [x] `[P3]` (rättad 2026-12-30) Detaljvyn gick att rulla 32 px i sidled på 320 px vid 200 % text, eftersom "År 2 av 8" inte bröts under pillret. Sett live före, borta efter.
- [x] `[P1]` (rättad 2026-12-30) Trycktes Drack en på den sista flaskan när den öppnades försvann hela planen, i detaljvyn och Källaren, mitt under karafferingen. Nu gäller den fram till serveringen. `probe.mjs` i lanens temp-mapp `forska12-prov-flaskor` mot byggd `dist`, 393 och 1 280 px i Chromium och WebKit: röd före, grön efter, som punkterna nedan. Test i `src/servingPlans.test.ts`, rött före.
- [x] `[P2]` (rättad 2026-12-30) Ändra tiden efter att klockslaget passerat föreslog i morgon, fast middagen bara var försenad: en plan till 19:00 gav 19:00 nästa dag kl. 19:10, med karafferingen räknad som gjord. Nu föreslås samma kväll, och flyttas serveringen verkligen till nästa dag börjar planen om. Test i `src/serving.test.ts`, rött före.
- [x] `[P2]` (rättad 2026-12-30) Ett vitt som ställts i kylen 17:00 och flyttades fram kl. 17:10 skulle ställas i kylen igen 17:30. Nu står det kvar. Test, rött före.
- [x] `[P2]` (rättad 2026-12-30) "12 till 13 grader" gick inte att läsa: planen räknade på 16 till 18 och sa att flaskan saknade temperatur. Nu läses det, och texten säger att temperaturen inte går att läsa. Test, rött före.
- [x] `[P3]` (rättad 2026-12-30) Med tangentbord försvann fokus när man tryckte Byt till 20:35, eftersom knappen försvinner. Nu går det till rubriken. Bara webbläsarkörningen.
- [ ] `[P3]` `needs-triage` På gång visar bara nästa steg. Den som missar karafferingen 17:00 och öppnar appen 17:20 ser inte där att den skulle ha gjorts, bara i detaljvyn ("passerat").
- [ ] `[P3]` `needs-triage` Blindprovning: dölj namnen, låt gästerna gissa och sätta betyg, visa sedan svaret. Roligt men sällan använt, och nära det sociala som Flaskor låtit bli.
- [x] `[P3]` (byggt 2026-12-30, se §Handla i butiken) Önskelistan i hyllordning efter Kolla lagret, med avbockning rakt in i Packa upp.
- Byt foto, foto av kvittot i Packa upp och Exempelkällare kom upp igen i jämförelsen. De står redan ovan som `needs-triage`.

## Handla i butiken, 2026-12-30

Vald efter en jämförelse med Cellarion, Systembolagets app, Cart Companion, Grocery, List Ease och Vinslipp. Lagret per önskad vara, den valda butiken och kassen i Packa upp fanns, men hängde inte ihop: listan stod kvar i prisordning och varje köp krävde ett eget ark.

- [x] `[P2]` (byggt 2026-12-30) Vyn Handla i butiken, se CONTEXT §Flöden. Tester i `src/shop.test.ts`, `src/hash.test.ts` och `src/auth.test.ts` (nyckeln rensas). `shop.mjs` i lanens temp-mapp `forska15-flaskor` mot byggd `dist` med sidans policy, låtsat konto och API, 320, 393 och 1 280 px i Chromium och WebKit: inget hämtas av att öppna vyn, åtta varor ger åtta frågor och högst fyra samtidigt med paus, rätt hyllordning och grupper, avbockning utan att raden flyttas eller byter höjd (från 393 px), omladdning och brutet nät behåller listan och kassen, Packa upp ställer in med rätt antal och pris och Ångra ger tillbaka raderna, butiksbyte mitt i kollen, lämnad vy stannar den, trasigt sparat läge, kontobyte och utloggning rensar, gäst utan anrop, minuttaket, 200 % text, tangentbord, axe 0 fel, tom konsol. Inget anrop gick till Systembolaget.
- [x] `[P2]` (rättad 2026-12-30) Slutade lagret svara mitt i kollen stod det "Inget av det du vill ha finns i butiken just nu" fast resten inte var kollat. Nu sägs det först när allt är kollat. Test i `src/views/Shop.test.ts`, rött före. `probe.mjs` i lanens temp-mapp `forska15-prov-flaskor` mot byggd `dist`, låtsat konto och API, 393 och 1 280 px i Chromium och WebKit: röd före, grön efter, som punkterna nedan.
- [x] `[P2]` (rättad 2026-12-30) En flaska man bockat av före kollen, och som butiken enligt saldot inte har, hamnade dold under Finns inte här fast den räknades längst ned. Gruppen öppnas nu när något där är avbockat. Test i samma fil, rött före.
- [x] `[P2]` (rättad 2026-12-30) Byt butik gick inte att ångra: ett feltryck krävde att man sökte upp sin butik igen och kollade allt på nytt. Nu finns Avbryt. Bara webbläsarkörningen.
- [x] `[P3]` (rättad 2026-12-30) Med tangentbord försvann fokus varje gång lagret kollades eller butiken byttes. Nu står det kvar på knappen, respektive på Byt butik. Bara webbläsarkörningen.
- [ ] `[P3]` `needs-triage` Byt butik i Önskelistan, Topplistan och detaljvyn saknar fortfarande Avbryt (läst i koden).
- [ ] `[P3]` `needs-triage` Går man från Handla i butiken till Packa upp och tillbaka står listan överst igen, inte där man lämnade den. Så gör alla vyer utom när man kommer från en flaska (`src/scroll.ts`).
- [ ] `[P2]` **Patrik:** prova i en riktig butik: följer stigande hyllnummer vägen man går, och stämmer saldo och hylla?
- [ ] `[P3]` `needs-triage` Ett långt ord i ett namn på Önskelistan ger sidscroll vid 200 % text på 393 px (37 px med ett påhittat ord på 25 tecken). `.fl-wish__name` saknar `overflow-wrap`. Äldre än idag.
- [ ] `[P3]` `needs-triage` Smakklockorna (fyllighet, strävhet, fruktsyra, beska) i detaljvyn, hämtade från Systembolaget när flaskan öppnas. Tomt för Caviste och egna rader, och ordervaror kan sakna värden.
- Exempelkällare, Byt foto, foto av kvittot i Packa upp och Blindprovning kom upp igen i jämförelsen. De står redan ovan som `needs-triage`.
