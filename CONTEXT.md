# CONTEXT.md: Flaskor

Vad produkten är, domänorden, datamodellen och arkitekturen. Besluten som ledde hit står numrerade i [GRILL-STATUS.md](GRILL-STATUS.md); frågeomgångarna i [docs/GRILL-HISTORIK.md](docs/GRILL-HISTORIK.md); omvärldsresearchen i [docs/RESEARCH.md](docs/RESEARCH.md). Ett faktum lever i en fil: modellen här, arbetet i `BACKLOG.md`, läget i `HANDOFF.md`.

**Språkregel:** gränssnitt och produktdokument på svenska, kod, API och databasfält på engelska. Alla gränssnittssträngar ligger i en ordbok från dag ett (svenska nu, engelska senare, beslut 18).

## Produkten

**Sipdeck-kopplingen, live sedan 2026-10-06:** [ADR 0001: Sipdeck och Hemma](docs/adr/0001-sipdeck-hemma.md) är gemensam specifikation för koppling, ingrediensmodell och dataansvar, och dess §Genomförande säger hur det byggdes. Flaskors del står under §Flöden (Sipdeck-koppling) och §Datamodell nedan.

Ett hushåll (hushållet) håller reda på vilka flaskor som finns hemma, vilka de vill köpa, och när vinet bör drickas. Ersätter ett Excel-ark med 21 rader och Systembolagets sparade listor. Skala: tiotals rader per hushåll. Sedan 2026-09-15 öppen för fler hushåll med egna konton (tänkt att delas på AI-forum och senare vinforum). Inte en samlarapp: ingen källarplats, ingen värdering, ingen community.

## Domänord

| Svenska (UI) | Kod | Betyder |
|---|---|---|
| Flaska | `drink` | En rad: ett vin eller en sprit i en viss årgång. Räknas i antal, aldrig per fysisk flaska (beslut 4) |
| Källaren | `cellar` | Vin och öl med flaggan `owned`, i vyn Källaren (öl 2026-09-07: dricks upp helt, ingen öppen-flaska-logik som sprit) |
| Barskåpet | `bar` | Sprit med flaggan `owned`, i vyn Barskåpet |
| Önskelistan | `wishlist` | Rader utan `owned`, vin, sprit och öl i samma vy |
| Slut | `depleted` | En ägd rad vars antal är 0; stannar grå i en ihopfälld sektion (beslut 30) |
| Drickfönster | `drinkWindow` | Årsintervall från och till, egna fält, förifylls av tumregeln (beslut 5, 13) |
| Piller | `windowState` | Härledd: `wait`, `drink`, `soon`, `past`, `unknown` (beslut 12) |
| Hushåll | `household` | Ägaren av all data (beslut 22). Varje konto får ett eget vid första inloggningen; hushåll 1 är hushållets |
| Konto | `member` | En Firebase-inloggning (Google eller bekräftad e-post) knuten till ett hushåll via uid (beslut 2, 2026-09-15) |
| Inbjudningskod | `invite_code` | Tio hextecken per hushåll; den som skriver in den går med, om det egna hushållet är tomt |
| Tjänstenyckel | `SERVICE_TOKEN` | Hette grindkoden (`GATE_CODE`) till 2026-09-16: före inloggningen den delade koden till appen. Nu bara tjänsteåtkomst till hushåll 1 (nattjobbet i Actions som `FLASKOR_SERVICE_TOKEN`, lokala skript); vägen in i hushåll 1 för ett konto togs bort 2026-09-16 när ägarna var inloggade (beslut 2, 10) |
| Sipdeck-koppling | `sipdeck_link` | Ett Sipdeck-konto som en medlem med en engångskod låtit läsa vilka flaskor som finns hemma. Enkelriktad, valfri, högst ett hushåll per Sipdeck-konto (ADR 0001) |
| Finns hemma | `linkedBottles` | Ägd rad med `count > 0` eller en öppnad nivå. Önskelistan och Slut räknas inte; vin, bubbel och öl följer med, inte bara sprit |
| Källa | `source` | Var raden kommer ifrån: Systembolaget (artikelnummer) eller Caviste (CAV-nummer), med länk (beslut 17) |

## Datamodell

En tabell `drink`, en modell för vin och sprit (beslut 3). Fält:

- `id`, `household_id`
- `kind`: `wine` | `spirit` | `beer` (öl 2026-09-07, hamnar i Källaren som vin, inte Barskåpet). Vid import styr Systembolagets nivå 1: `"Sprit"` ger `spirit`, `"Öl"` ger `beer`, allt annat `wine`. Strängarna verifierade mot skarpa data 2026-09-09 (sök på "Norrlands Guld" ger `categoryLevel1: "Öl"`), inte längre gissade.
- `owned`: boolean. `owned = 0` betyder önskelista
- `name`, `producer`, `vintage` (år eller null), `country`, `region`, `category` (Systembolagets nivå 2, t.ex. Rött vin), `style` (nivå 3, t.ex. Fylligt & Smakrikt), `grapes`, `volume_ml`, `alcohol`
- `source_kind`: `systembolaget` | `caviste` | `manual`; `source_id` (artikelnummer eller CAV-nummer); `source_url`; `image_url`; `sb_product_id` (2026-09-09, migrering 0004: Systembolagets interna produkt-id, som lagersaldot slås upp på)
- `price_paid` (per flaska, kr), `price_current` (senast kända pris i källan), `price_checked_at`, `availability`: `in_stock` | `temporarily_out` (centrallagret) | `supplier_out` (ordervara, leverantören) | `sold_out` (kommer inte tillbaka) | `discontinued` | `unknown` (beslut 23, vidgad 2026-09-13), `sb_assortment`: Systembolagets sortimentskod (BS ordervara, FS fast, TSE/TSV/TST tillfälligt, TSLS lokalt, TSS säsong, FSÖ webblansering), så Önskelistan kan säga "Ordervara · Slut hos leverantören"
- `price_previous` och `changed_at` (migrering 0011, förslag 9390c162add76a31): bara önskade rader, satta av uppdateringen (`wishNews` i `worker/src/index.ts`), aldrig av klienten. Sjunker priset sparas det gamla och tiden; går varan från slut eller utgången till i lager sparas tiden med `price_previous` null; går priset upp igen nollas en sänkning. Önskelistan visar det överst i 30 dagar så länge varan finns i lager (`src/news.ts`), högst fem rader. Ångra efter en massborttagning ger tillbaka raden utan nyheten
- `count`: antal oöppnade. Sprit dessutom `open_level`: `null` | `4` | `3` | `2` | `1` fjärdedelar av en öppnad flaska (beslut 14)
- `drink_from`, `drink_to`: år. `serve_temp` (text som "16-18"), `decant_hours`, `food` (fritext), `note` (fritext, "smakade gött, köp mer")
- `vivino_rating` (vinets snitt 1 till 5, null när Vivino har för få röster), `vivino_count`, `vivino_url` (vinets sida), `vivino_checked_at`
- **Drucken-logg** (2026-09-09, beslut 16, migrering 0005): egen tabell `tasting` med `drink_id`, `drunk_on` (datum, inte tidsstämpel), `rating` (heltal 1 till 5, nullbart) och `note`. En rad kan drickas många gånger, därför en tabell och inte fler kolumner på `drink`. Loggen tas bort med raden. **"Drack en" skriver inte i loggen**: beslut 16 säger uttryckligen ingen ruta och inget betyg vid nedräkningen, så anteckningen görs för hand i detaljvyn, gärna i efterhand. `GET /api/drinks` bär tre härledda fält ur tabellen, `last_drunk_on`, `last_rating` och `tasting_count`, så listan kan visa senaste avsmakningen utan ett anrop per rad. De är läsfält: de finns inte på `drink`, går inte att skriva, och räknas fram i listfrågan.
- `rating`, `rating_url` (öl/sprit 2026-09-07: eget eller importerat betyg 1 till 5 med länk till källan, Vivino täcker bara vin. `Rating`-komponenten visar `vivino_rating` när den finns, annars `rating`)
- `created_at`, `updated_at`

**Hushåll och konton** (2026-09-15, migrering 0008): `household` har `name` och `invite_code`, `member` har `uid` (Firebase, primärnyckel), `household_id` och `email`. Ett konto hör till exakt ett hushåll. Byte nekas med 409 när det egna hushållet har rader, och ett hushåll utan medlemmar raderas med rader och loggar (utom hushåll 1, som grindkoden pekar på). Radera konto tar medlemskapet, och hushållet om ingen annan är kvar.

**Sipdeck-koppling** (2026-10-06, migrering 0010, ADR 0001): `sipdeck_code` bär en engångskods SHA-256-hash, hushållet, medlemmen som skapade den och utgångstiden (tio minuter). `sipdeck_link` bär Sipdeck-kontots uid (unikt), hushållet, medlemmen som gav kopplingen (`uid`) och Sipdeck-kontots e-postadress för visning. Kopplingen gäller bara medan den medlemmen hör till hushållet.

Ingen plats (beslut 9).

## Pillerlogiken (beslut 12)

Räknat på dagens datum mot `drink_from` och `drink_to`:

- `unknown`: något av fälten saknas. Streckat piller.
- `wait`: före `drink_from`. Grått.
- `past`: efter 31 december `drink_to`. Rött.
- `soon`: inom 12 månader före slutet. Gult.
- `drink`: annars inne i fönstret. Grönt.

Sprit och öl får inget fönster.

## Tumregeln för förifyllt fönster (beslut 13)

År räknade från årgången, nyckel på Systembolagets kategori och pris. Konstant i koden, skrivs alltid över för hand.

| Kategori | under 150 kr | 150 till 300 kr | över 300 kr |
|---|---|---|---|
| Rött vin | +0 till +3 | +1 till +6 | +2 till +10 |
| Vitt vin | +0 till +2 | +0 till +4 | +1 till +8 |
| Rosévin | +0 till +2 | +0 till +2 | +0 till +3 |
| Mousserande vin | +0 till +2 | +0 till +4 | +1 till +8 |
| Starkvin, söta viner | +0 till +10 | +0 till +15 | +0 till +25 |

**Undantag på druva och region** (2026-12-03, `EXCEPTIONS` i `shared/window.ts`): år som läggs till radens start och slut när Systembolagets druvor eller ursprung matchar. Första träffen gäller. Förlängningar gäller bara från 150 kr, förkortningar alltid, och slutet hamnar aldrig före starten. Fortfarande bara en förifyllning. Vägarna utan tumregel (Vivino, Skriv in själv, AI-importens rader utan artikelnummer) får inget fönster av den.

| Druva eller region | Start | Slut |
|---|---|---|
| Nebbiolo, Barolo, Barbaresco, Brunello, Montalcino | +2 | +5 |
| Bordeaux, Hermitage, Cornas, Côte-Rôtie | +1 | +4 |
| Rioja, Ribera del Duero | 0 | +2 |
| Riesling, Champagne | 0 | +3 |
| Gamay, Beaujolais | 0 | -2 |
| Sauvignon Blanc, Pinot Grigio, Vinho Verde, Albariño, Prosecco, Moscato | 0 | -1 |

## Flöden

- **Lägg till via Systembolaget** (beslut 6): användaren skriver artikelnummer eller klistrar in produktlänk. Workern hämtar `https://www.systembolaget.se/produkt/vin/x-<nummer>/` (sluggen ignoreras av Systembolaget), läser `__NEXT_DATA__` och returnerar fälten. Raden hamnar på önskelistan med fönster från tumregeln, temp och mat ur `usage`.
- **Lägg till via Vivino-länk** (2026-09-06): en länk med `/w/<id>` ger samma förhandsvisning ur vinsidan (producent, namn, typ, region, land, druvor, alkohol, bild, betyg, matförslag på svenska), årgång ur `?year=`. Pris och fönster fylls i för hand. Källa `manual`, Vivino-länken sparad så uppdatera-knappen träffar rätt vin.
- **Skriv in själv** (2026-09-06): Ändra-formuläret i Lägg till, vin eller sprit, sedan samma förhandsvisning och sparknappar.
- **Dubblettvarning i Lägg till** (2026-12-03): förhandsvisningen jämförs med raderna i store (`findDuplicate` i `src/duplicate.ts`) på samma typ och årgång plus antingen samma Systembolagsnummer eller samma namn och producent (versaler och mellanslag spelar ingen roll). Cavistes lådnummer räknas inte, det delas av lådans viner. Vid träff ersätts sparknapparna av "Finns redan: 2 i Källaren" med Öka antalet (lägger en flaska, eller Caviste-lådans antal, på raden som finns) och Spara ändå (ger de vanliga knapparna tillbaka). Finns raden bara på Önskelistan står "Finns redan på Önskelistan" med Visa flaskan. Allt i klienten, så det gäller också gästläget.
- **Ta bort** (2026-09-06): knapp längst ner i detaljvyn, två tryck. Raden försvinner direkt, servern bekräftar eller listan laddas om.
- **Packa upp** (2026-12-29, `#/packa-upp`, `src/views/Unpack.tsx`): flera köpta flaskor på en skärm, öppnas från Lägg till. Sök, foto, länk eller flera artikelnummer i samma ruta, och ett tryck per rad på Önskelistan, lägger flaskorna i **Kassen**; en sparning ställer in alla. Reglerna är rena funktioner i `src/unpack.ts`: önskad rad blir ägd med antal och pris, ägd rad får bara fler flaskor (relativt, `count_from`), annars skapas en ny rad. Kassen ligger i `src/bag.ts` utanför React, eftersom uppslag och sparning fortsätter när vyn lämnas, och sparas i `localStorage` (`flaskor.unpack`) tills den är tom; den rensas vid utloggning och kontobyte. Faller en skrivning ligger resten kvar. Innan nästa försök hämtas listan på nytt, så en skrivning vars svar kom bort räknas inte två gånger. Ångra tar tillbaka hela sparningen.
- **Bulkimport via egen AI** (2026-09-06): "Importera lista" under Lägg till visar en prompt att kopiera in i valfri AI tillsammans med texten från en Systembolagslista. AI:n svarar med JSON (nr, namn, årgång, pris, antal, typ vin, sprit eller öl, och sedan 2026-12-03 producent, kategori, drickfönster, anteckning och betyg 1 till 5), som klistras in; prompten nämner också Excel-ark och exporter från CellarTracker och Vivino. Varje artikelnummer slås upp hos Systembolaget (fyra åt gången), rader utan nummer sparas som egna med AI:ns kategori ("rött", "white", "rosé" och "bubbel" skrivs om till Systembolagets namn; utan kategori blir fältet tomt, inte "Rött vin"). På en Systembolagsträff vinner Systembolagets kategori och producent, listans årgång, fönster, anteckning och betyg (`toDrinkInput` i `src/importParse.ts`). Har listan en annan årgång än Systembolaget och inget eget fönster räknas tumregeln om på listans årgång (2026-12-08). Granskningstabell med kryssruta, mål (önskelistan, källaren, barskåpet) och antal per rad, "Alla till". Import sparar raderna en och en; ångra-raden längst ner tar bort dem igen inom tio minuter. Ångra lever bara i minnet.
- **Massåtgärder i tabellen** (2026-09-06): kryssrutor per rad och för alla, sedan Ta bort eller Lägg på önskelistan igen, båda med ångra (borttagna rader kommer tillbaka som nya rader med samma innehåll och sin drucken-logg, sedan 2026-11-25; mot kontot högst 975 avsmakningar och 60 kB per rad, det ett importanrop rymmer sedan 2026-12-02). Hela markeringen ändras i en rendering.
- **Köpt** (beslut 29): ett tryck, ruta med antal (1) och pris (Systembolagets), raden får `owned = 1`. Vin och öl till Källaren, sprit till Barskåpet.
- **Drack en**: antalet minskar ett steg, ingen ruta (beslut 16). Sprit: plus/minus på fjärdedelar (beslut 14).
- **Slut**: antal 0 stannar grått med "lägg på önskelistan igen" (beslut 30).
- **Nattlig uppdatering** (beslut 23): cron i Workern uppdaterar pris, årgång och tillgänglighet för varje artikelnummer en gång per natt (dedupe över hushåll). Sedan 2026-09-12 läses värdena ur **spegeln** (nedan) när den är yngre än 36 timmar; bara nummer spegeln saknar hämtas från produktsidan, och taket på 50 gäller bara dem. Uppslagen i spegeln går i ett D1-anrop och skrivningarna 100 rader per anrop (2026-12-23). En "uppdatera"-knapp per rad gör samma sak på begäran, med produktsidan först och spegeln som reserv. Byter en rad på Önskelistan årgång flyttas dess drickfönster lika många år (2026-12-03), också ett som satts för hand; ägda rader behåller både årgång och fönster.
- **Spegeln av sortimentet** (2026-09-12, migrering 0006, beslut 23): tabellen `sb_product` bär hela Systembolagssortimentet (27 035 rader) som vår `Product`-JSON per artikelnummer plus en söktext, och `sb_meta` bär `imported_at`. Fylls varje natt av GitHub Actions (`.github/workflows/assortment.yml` kl. 01:30 UTC): `scripts/assortment.ts` laddar tredjepartsdumpen, skalar raderna till fälten Workern läser (`shared/assortment.ts`) och postar 300 åt gången till `POST /api/assortment`, sist `done` med alla artikelnummer, som tar bort rader utanför listan och stämplar spegeln. **Bara rader vars json ändrats skrivs** (`ON CONFLICT DO UPDATE ... WHERE`, 2026-09-13): D1 räknar varje skriven rad mot kontots dagskvot på 100 000, och `INSERT OR REPLACE` kostade två per rad, 54 000 per natt; därför säger `updated_at` när raden senast ändrades, inte när den senast sågs. **Workern läser inte dumpen själv**: 100 MB parsning kostade 2 s CPU för 9 000 rader och dog på Cloudflares fel 1102 (kontot är på gratisplanen). Skriptet försöker om varje anrop tre gånger vid nätavbrott, 429 och 5xx (`shared/retry.ts`, på gren 2026-10-06). Spegeln är reserv för söket och för produktuppslag (nedan), och källa för natten. Den saknar lagersaldo per butik.
- **Fota flaskan eller streckkoden** (2026-09-08, backlog 37, beslut 15 återöppnat): `POST /api/scan` tar ett foto (data-URL) och/eller en streckkod. Streckkoden slås upp hos Open Food Facts (Systembolaget känner inte till EAN, se Datakällor), fotot läses av Gemini Flash-Lite, båda ger namn, producent, typ, årgång och volym. Namnet söks i Systembolagets sök-API med tre frågor samtidigt (hela namnet, märket plus nästa ord, bara märket), eftersom söket kräver att alla ord matchar och ett helt etikettnamn därför ofta ger noll träffar. Träffarna slås ihop och rankas på namnlikhet åt båda håll, utan produkttypsord men med siffror som skiljer årgångar och åldrar. De tre bästa visas med flaskfoto, volym och pris, och användaren trycker på rätt. Sedan hämtas hela raden som för ett inskrivet artikelnummer. Vin utan Systembolagsträff går via Vivino; ingen träff alls ger formuläret förifyllt med det etiketten sa. Två secrets: `GEMINI_API_KEY` (Googles gratisnivå, projekt `flaskor-d3762`) och `SB_API_KEY` (Systembolagets publika frontendnyckel). Saknas den senare blir kandidatlistan tom.
- **Caviste-import via produktlänk** (2026-09-09, beslut 6): `GET /api/caviste?q=<länk>` läser lådans produktsida och ger ett förhandsvisningsobjekt per vin i den. Sidan bär hela raden i en tabell längst ner, så antal, årgång, namn, pris, typ, ursprung, druvor, alkohol, drickfönster, serveringstemperatur, karaffering, smaknot och matförslag kommer med. Bilden tas ur radens egen cell, alltså rätt flaska utan gissning. Sidformatet varierar mellan lådor (CAV0143 har en extra `<em>` runt faktarutan, CAV0179 inte), så fälten plockas ur hela specen och inte ur en viss tagg. "Direkt till källaren" sparar lådans antal.
- **Sök på namn** (2026-09-09): `GET /api/search?q=` kör Systembolagets sök med samma publika frontendnyckel som skanningen och ger kandidatlistan rakt av, utan omrankning: användaren skrev frågan själv, så sökmotorns ordning är den bästa gissningen. I Lägg till delar namnet ruta med artikelnummer, streckkod och länkar. Rena bokstäver går direkt till söket; en fråga med siffror provar artikelnumret först och faller tillbaka på söket när det svarar 400, så "Absolut 100" fungerar utan en egen gissning på klienten. **Svaret cachas 30 minuter i Workern** (Cache API, samma `max-age` som Systembolaget själva sätter) så många användare med samma fråga kostar ett anrop. **Svarar Systembolaget 401, 403, 429 eller 5xx söker Workern i spegeln i stället**: via FTS5-indexet `sb_product_fts` (migrering 0009, 2026-09-15) måste varje ord inleda ett ord i namn eller producent (gemener utan diakriter), högst 200 träffar sorteras kortast namn först, tio visas. Indexet är contentless med artikelnumret som rowid och cirka 300 skuggrader, och triggers håller det i fas med `sb_product`. Att fylla det kostar en skriven rad per produkt (27 000 en gång); därefter bara ändrade namn. **`wrangler d1 export` vägrar databaser med virtuella tabeller**: säkerhetskopia före en senare migrering tas med Time Travel (att släppa indexet bryter triggerna). LIKE läste alla 27 035 rader per fråga mot läskvoten. Samma reserv gäller skanningens tre frågor. Produktuppslag på nummer går till spegeln när produktsidan svarar 5xx eller inte nås; en 404 förblir 404.
- **Lager i vald butik** (2026-09-09, backlog P3): `GET /api/stock?drink=&store=` mot `stockbalance/store/{butik}/{productId}`, som ger både saldo och hyllplats ("48 st, hylla 14-04-03"). **Uppslaget sker på Systembolagets interna `productId`, inte artikelnumret**: artikelnumret svarar 200 med `stock: 0` och `isInStoreAssortment: false` på varje butik, alltså tyst fel svar och inte ett fel. Därför bär raden `sb_product_id`, satt vid import, vid nattens uppdatering, och vid första lagerfrågan på en rad från före migreringen. Butiken väljs en gång och sparas i `localStorage` (`flaskor.store`); saldot hämtas på knapptryck i detaljvyn, inte automatiskt per rad, och cachas 10 minuter i Workern per butik och produkt (2026-09-12). Butikslistan (455 butiker) ligger i bundeln, `src/stores.json`, genererad av `npm run stores`. **Önskelistan har samma sak för hela listan**: knappen "Kolla lagret för alla N" hämtar fyra rader i taget via samma route, visar en saldorad med hyllplats per vara och en summering. Resultatet lever i minnet, inte i databasen: saldot åldras på timmar och ska inte se ut som ett faktum efter en omladdning.
- **Topplistan i butiken** (2026-12-25, migrering 0012): egen vy, `#/topplistan`, länkad överst på Önskelistan. Välj butik, tryck en gång och se vilka högt betygsatta viner som finns där: saldo, hylla, pris, betyg på källans egen skala med länk, om betyget gäller årgången som säljs, och Lägg på önskelistan. Betygen ligger i `wine_rating` och läses in för hand med `npm run ratings` (Munskänkarna från 15 av 20 och Vinbetygets topplistor, jämförelsen i [docs/VINBETYG.md](docs/VINBETYG.md)); de är andras uppgifter och checkas aldrig in. `GET /api/toplist` ger listan ihop med spegeln utan ordervaror, `GET /api/toplist/stock?store=&numbers=` saldot för högst fyra viner, bara betygsatta, med samma cache som `/api/stock` och ett steg i minuttaket per vin. `GET /api/toplist/carried?store=` säger vilka av vinerna butiken för, ur det fristående projektet databolagets butikslistor (en fil på 6 till 39 kB per butik, läst vid behov, cachad sex timmar i Workern, aldrig sparad i D1; risken står i docs/VINBETYG.md). Klienten frågar bara om de vinerna, högst betyg först och högst 40 per tryck, med Önskelistans paus mellan anropen; den stannar vid första uteblivna svar och väntar själv ut minuttaket. Sedan går det att kolla vinerna utanför listan, senast provade först. Är listan äldre än en vecka står dess datum. Går den inte att hämta frågas fast sortiment först, och vyn säger det. Ett betyg för en annan årgång sorteras sist och säger det. Listan och senaste saldot sparas i `localStorage` med klockslag, så vyn går att läsa utan täckning. Kräver konto.
- **Sipdeck-koppling** (2026-10-06, byggd på gren, ADR 0001): under Konto skapar en medlem en engångskod (`POST /api/sipdeck/code`) och öppnar Sipdeck med den i adressens fragment. Sipdeck-klienten löser in den med sitt eget Sipdeck-token (`POST /api/sipdeck/link`) och läser sedan `GET /api/sipdeck/bottles`: kontrakt `SIPDECK_CONTRACT` 1 med `id`, `kind`, `name`, `producer`, `category`, `style`, `country`, `region` och `ref` (`sb:<artikelnummer>` eller null), aldrig pris, antal, anteckning eller logg. Workern verifierar Sipdecks token mot projektet i `SIPDECK_FIREBASE_PROJECT_ID` bara på de två vägarna. Felen bär `code`: `not_linked`, `revoked`, `bad_code`. Konto listar hushållets kopplade Sipdeck-konton (`GET /api/sipdeck/links`) och återkallar dem (`DELETE /api/sipdeck/links/:id`); Sipdeck-kontot kopplar från sig självt med `DELETE /api/sipdeck/link`. Vilken ingrediens en flaska är avgör Sipdeck, inte Flaskor.
- **Se drinkar med det här i Sipdeck** (2026-10-06): länk i detaljvyn för det som finns hemma (inte öl). Den bär radens namn, producent, kategori, stil och ursprung till Sipdecks `#/med/`, som fungerar utan konto (`src/sipdeck.ts`).
- **Förifyllt sök** (2026-10-06): `#/lagg-till?q=<text>` kör namnsöket direkt. Sipdecks inköpshjälp länkar hit, så en generisk ingrediens blir en vald produkt innan något hamnar på önskelistan.
- **Sök på Distiller** (2026-09-07): sprit och öl saknar en automatiserad betygskälla (Distiller.com sitter bakom en Cloudflare-utmaning som bara en riktig webbläsare klarar, ingen Worker/cron kan komma åt den). Detaljvyn visar i stället en sökknapp till `distiller.com/search?term=<namn>`, samma plats och mönster som vinets "Sök på Vivino". Betyg och länk skrivs in för hand i `rating`/`rating_url`.
- **Senast drucken i listan** (2026-09-09, backlog P3): raden i Källaren och Barskåpet visar "Drucken 30 aug 2026 ★★★★★ · 2 ggr" när den druckits, tabellen har kolumnen Drucken (dold från start) och sorteringen nyckeln "Senast drucken". **Flödet är sorteringen, inte en ny vy**: att sortera fallande på senast drucken är precis "vad har vi druckit sist", och kräver varken route, vy eller nav-plats. Hela loggen syns fortfarande bara i detaljvyn; listan får bara senaste raden.
- **Vivino-betyg** (2026-09-06): ett vin får sitt betyg via uppdatera-knappen (alla viner, även Caviste och manuella) och nattligt för viner utan betyg eller med betyg äldre än 30 dagar, högst 20 per natt. Betyget vid sparandet (beslut 35) körs inte från appen, se BACKLOG §Kvotbatch 2026-12-23, omgång 3. `POST /api/refresh-all` kör nattens jobb på begäran. Workern läser Vivinos söksida och tar första träffen om minst hälften av sökorden finns i träffens namn; annars sparas bara hämtdatumet. **Har raden redan en `vivino_url` hämtas betyget från just den vinsidan i stället för att söka om** (2026-09-09), så en länk rättad för hand i Ändra är pinnad och överlever nattens körning. Vinsidan är dessutom en bråkdel av söksidans 1,7 MB.

## Vyer (beslut 24, 28)

Startsidan är Källaren: grupperad på kategori (öl grupperas på sin egen stil, t.ex. "IPA", i samma lista som vinkategorierna, okända sist i bokstavsordning), sorterad på pris (bytbar till årgång, fönsterslut, antal, namn, Betyg eller Senast drucken, riktningen växlas med en pil), sökruta som även träffar mat, kommentar och smak (träffen visas markerad under vinet; varje sökord får träffa valfritt fält, så "barolo 2019" fungerar), chipset "Dags att dricka N" först och sedan chips för kategori (Rött, Vitt, Rosé och Bubbel syns alltid, gråa när de är tomma) och land, och överst summan "N flaskor · X kr" (antal gånger inköpspris). Sök, chips, sortering och vy sparas i `localStorage` så de överlever sidbyte. En tabellvy (Excel-läget) visar alla ägda viner och öl platt med sorterbara kolumnrubriker, valbara kolumner och sidscroll.

**Dags att dricka** (2026-12-29, `src/due.ts`): N är antalet viner (rader) hemma som är inne i fönstret eller i dess sista år och matchar sök, kategori och land, alltså lika många rader som ett tryck visar. Ett tryck på chipset byter i Lista och Hylla kategorigrupperna mot Sista året (piller `soon`) och Redo nu (`drink`), i båda tidigast fönsterslut först, sedan högst pris, sedan namn. Raden visar då kategorin i stället för pillret, och sorteringen är dold. Slut ligger kvar hopfälld sist, med de druckna viner som ännu är inne i fönstret, så ett felaktigt minus går att rätta. Sorteringsvalet ligger kvar och gäller igen när chipset slås av. I Tabell är chipset ett vanligt filter. Passerade viner är inte med. Med 0 är chipset grått, utom när det redan är på.

**Hylla** (2026-12-29, `src/components/Shelf.tsx`) är tredje valet bredvid Lista och Tabell i Källaren och Barskåpet: samma grupper, sök, chips och sortering, men flaskorna står som foton på hyllplan med antal (över 1), namn, årgång och piller, för sprit den öppnade flaskans nivå. Ett tryck öppnar detaljvyn, där antalet ändras. Slut-sektionen är kvar som lista. Lista är standard (beslut 33), och hyllan säger inget om var flaskan ligger (beslut 9). En sökträff i mat eller kommentar filtrerar hyllan men visas bara i listan.

**Tecknad flaska** (2026-12-29): en rad utan foto, eller med ett foto som inte går att hämta, visar en tecknad flaska i alla vyer. `src/bottleLook.ts` väljer form (vin, mousserande, öl, sprit) och färg: vin på kategorin, med en neutral flaska när den är okänd, sprit på kategori plus namn, första regeln som träffar. En rad med typen vin ritas efter sin kategori också när den säger sprit eller öl, eftersom Systembolagets Campari (Aperitifer) och alkoholfria öl sparas som vin. För en öppnad sprit står vätskan på 100, 75, 50 eller 25 % efter `open_level`, och en ägd flaska som är slut är tom. Etiketten bär namnets första bokstav eller siffra, inget annat. Ny spritsort: lägg en rad i `SPIRITS`, det säkra före det allmänna.

**Vinlistan** (2026-12-29, `#/vinlistan`, `src/views/Menu.tsx`, reglerna i `src/menu.ts`): det som finns hemma som en restaurangs vinlista, att visa för gäster eller skriva ut. Öppnas med knappen Vinlista i Källarens och Barskåpets huvud, som är borta när inget finns hemma. Visar namn, årgång, producent, region, druvor och flaskstorlek när den inte är 75 cl, under kategori och land, och spriten sist under Ur barskåpet. Ord och årgång som redan står i namnet upprepas inte, och samma vin på två rader står en gång. **Aldrig pris, antal, anteckning, betyg, drickfönster eller nivå, och inga länkar till detaljvyn**, så en gäst kan hålla i telefonen; navigering, påminnelser och Ångra är borta (Ångra väntar i nästa vy). Listan är alltid hela lagret, inte Källarens sök och chips. "Bara redo att dricka" gäller viner; öl och sprit har inget fönster och står kvar. I Ändra byts rubriken (blir också filnamnet på PDF:en) och poster döljs. Valen ligger i `flaskor.menu`; `hidden` är rad-id, så nyckeln rensas vid utloggning, kontobyte, gäst till konto och Rensa lokal data. Utskriften är webbläsarens egen, med egna regler under `@media print` i `src/app.css`.

Önskelistan (ombyggd 2026-09-07 i samma stil som Källaren/Barskåpet): sök, sortering (billigast först som standard), kind-chips (Vin, Sprit, Öl) och kategorichips, lista/tabell-växel. Visar artikelnumret som länk till produktsidan (Systembolaget minns vald butik där) och betyget (Vivino för vin, det egna för sprit och öl). Önskelistan, Barskåpet och Lägg till i bottennavigeringen på mobil, sidnavigering på desktop. Bara svenska.

## Arkitektur (beslut 2, 10, 11, 21, 27)

- **Frontend:** React + Vite + TypeScript `strict`, handskriven CSS med tokens från designrundan (ingen Tailwind). PWA: manifest och service worker som cachar skalet och senaste listan; skrivningar kräver nät, ingen offline-kö. Ett nytt bygge tar över vid nästa öppning (`skipWaiting`, `clientsClaim`, 2026-11-25), sidan laddas inte om under användaren.
- **Innehållspolicy (CSP)** (2026-12-28): `csp.ts` räknar fram policyn vid bygget och lägger den som `<meta>` först i `index.html`, eftersom GitHub Pages inte kan sätta svarshuvuden. Allt är stängt utom det som listas där: egna filer, Firebase-SDK:n, Googles inloggningsskript (`apis.google.com`), API:t, Firebases två inloggningsadresser, Cloudflares besöksstatistik (den läggs in av zonen och syns bara live, inte i `dist`), inloggningsramen på `flaskor.buildapp.se` och bilder från vilken https-adress som helst (Bildlänk är fri). Import-mappen släpps in på sin hash. **Ny extern adress i appen: lägg den i `csp.ts`, annars stoppas den tyst i det byggda men inte i `npm run dev`**, som saknar policyn. Slås reCAPTCHA på i Firebase (av 2026-12-28) behöver den också in. Zonens huvud för buildapp.se gäller samtidigt och står för `frame-ancestors 'none'`. API:ts svar bär en egen, helt stängd policy (`corsHeaders` i `worker/src/index.ts`).
- **Utkast i formulären** (2026-12-28, `src/draft.ts`): det man skriver i Ändra och Skriv in själv sparas för varje tecken i `localStorage` (`flaskor.formDrafts`), bara fälten som skiljer sig från raden, och erbjuds tillbaka i samma vy med Fortsätt eller Släng. Det gäller tills flaskan är sparad, också genom förhandsvisningen i Lägg till. Varje ny flaska har ett eget utkast. Avbryt, Släng, sparning, utloggning och kontobyte tar bort det; en gästs nya flaskor följer med in i kontot.
- **Hosting:** GitHub Pages (publikt repo, user-site-tricket på `buildapp.se/flaskor`, Vite `base: '/flaskor/'`, samma som Sipdeck och Beefcake).
- **Backend:** Cloudflare Worker `flaskor-api.buildapp.se` med D1. Hämtar Systembolaget (CORS hindrar webbläsaren), kör cron, cachar sök och lager i Cache API. **Kontot är på Cloudflares gratisplan** (2026-09-12): cirka 2 s CPU per anrop, D1 med 100 000 skrivna och 5 miljoner lästa rader per dygn för hela kontot. Tunga jobb (dumpen) körs därför i GitHub Actions och postas i bitar.
- **Åtkomst** (beslut 2, byggd 2026-09-15): Firebase Auth i projektet `flaskor-d3762`, Google eller e-post med lösenord, SDK:n laddad från Googles CDN som i Beefcake, med SRI via import-mappen i `index.html` (2026-10-17): byts versionen i `src/auth.ts` måste hasharna bytas där. Klienten skickar ID-token som `Authorization: Bearer`; Workern verifierar den mot Googles nycklar (`jose`), kräver bekräftad e-post och slår upp hushållet i `member`. Tjänstenyckeln `SERVICE_TOKEN` jämförs först och ger tjänsteåtkomst till hushåll 1; `POST /api/refresh-all` och `POST /api/assortment` kräver den och nekar konton. Inloggningen slås på med `apiKey` i `src/config.ts`; tom nyckel ger den gamla grinden. Konton går med i ett hushåll bara via inbjudningskoden under Konto; en sparad grindkod i webbläsaren glöms vid inloggning (grenen borttagen 2026-09-16, `8d3e5dd`).
- **Avbrott och dubbla enheter** (2026-12-23): allt som skapar en rad (`POST /api/drinks`, `/api/drinks/import`, `/api/drinks/:id/tastings`) kan bära `?once=<nyckel>`. Workern sparar den i `sb_meta` (`once:<hushåll>:<nyckel>`, 30 dagar) i samma transaktion som raden, och samma nyckel igen ger samma rad med det senaste försökets uppgifter. Klienten håller nyckeln tills svaret kommit; gästens uppladdning räknar den ur innehållet. Ett ändrat antal skickas med `count_from`, antalet som syntes, och servern lägger på skillnaden; med `owned` i samma ändring är antalet bestämt. Utan nyckel eller `count_from` svarar Workern som förut. 401 betyder bara att token är fel, för det loggar ut och tömmer enheten: går Googles nycklar inte att hämta är det 503.
- **Gästläget** (2026-09-15, Patrik: "man ska kunna leka runt i appen och det ska sparas i localdata"): "Prova utan konto" på inloggningskortet. Rader och avsmakningar ligger i `localStorage` (`flaskor.local`, `src/local.ts`) med samma form som servern svarar med; `StoreProvider` väljer källa (`backend`), resten av appen ser ingen skillnad. Uppslag hos Systembolaget, Vivino och Caviste (`GET /api/systembolaget`, `/api/search`, `/api/caviste`, `/api/vivino`) svarar utan `Authorization`, med `LOOKUP_LIMIT` räknat per IP-adress; allt annat ger 401. **Kräver konto, visas som ett kort med förklaring:** skanning (Geminis gemensamma kvot), lagersaldo (slås upp på serverns rad), uppdatera-knappen och nattens pris och betyg, hushåll och synk. **Påminnelser:** en rad överst i varje vy (kan döljas för sessionen), en rad efter första sparningen och sedan var femte, och Konto-fliken jämför vad som fungerar med och utan konto. **Till konto:** vid inloggning laddas de lokala raderna upp om kontots hushåll är tomt (`POST /api/drinks/import`, högst 40 D1-frågor per anrop: en per rad plus en per 25 avsmakningar, `importWeight` i `shared/types.ts`, sedan 2026-12-02; varje bit tas bort lokalt när servern svarat); har kontot redan rader frågar Konto "lägg till eller släng".
- **Exportera data** (2026-09-15): Konto har JSON (hela `ExportData`: rader och avsmakningar, från `GET /api/export` eller lokalt) och CSV (en rad per flaska för svensk Excel: semikolon, decimalkomma, BOM, `src/export.ts`). **Importera JSON** (2026-10-06, på gren) läser in samma fil igen: `parseExport` kör serverns fältkontroll (`shared/sanitize.ts`, delad med Workern) plus värdelistorna, och en enda dålig rad fäller hela filen. Raderna läggs till, aldrig över: gästen i `localStorage` i en skrivning, kontot via `POST /api/drinks/import` i bitar om högst 40 D1-frågor (en per rad plus en per 25 avsmakningar) och 60 kB (Workerns `BODY_MAX` är 64 kB). På kontovägen väntas 429 ut (65 s, tre gånger per bit), ett annat fel avbryter med antalet rader som kom fram och knappen Fortsätt importen skickar bara resten, och en flaska som inte ryms i ett anrop (över 975 avsmakningar eller 60 kB) nekar hela filen innan något skickats. Högst 5 MB. Samma väntan (`src/patient.ts`, 2026-12-23) gäller AI-importen och massåtgärderna i tabellen; dagstaket väntas aldrig ut. Varje sådan åtgärd hör till sessionen den startade i (`src/session.ts`, 2026-12-23): vid utloggning eller kontobyte stannar den, eftersom `api.ts` alltid skickar den inloggades token. Ny lång åtgärd: ta `currentSession()` först i funktionen och ge den till `patient`.
- **Tak per konto:** Rate Limiting-bindningen, `SCAN_LIMIT` 10 per minut (skanning och gå med i hushåll) och `LOOKUP_LIMIT` 60 per minut (allt som hämtar från Systembolaget, Vivino eller Caviste, och nya rader). Grindkoden räknas inte. Geminis dygnskvot delas fortfarande av alla.
- **Integritet:** texten ligger i `S.privacy` (`src/strings.ts`), visas på inloggningen och under Konto. Gemini-anrop från EES följer Googles villkor för betaltjänster även på gratisnivån, alltså ingen träning på bilderna (kollat 2026-09-15).
- **Design:** syskon till Sipdeck i typografi (Instrument Serif + Work Sans, sedan 2026-11-25 i bundeln under `src/fonts/`, inte från Google Fonts) och varmvit bakgrund, egen accentfärg, inga illustrationer, Systembolagets flaskfoto är bilden (saknas det ritas en flaska, §Vyer). Ljust och luftigt. Detaljer avgörs i designrundan (beslut 8, 26).

## Architecture

Schemat i korthet; detaljerna står under §Arkitektur ovan och §Datakällor nedan.

```mermaid
graph LR
  USER[Webbläsare]
  SIPDECK[Sipdeck]

  subgraph WEB["buildapp.se/flaskor"]
    PWA[React-PWA]
    LOCAL[localStorage gästläge]
  end

  FB[Firebase Auth]

  subgraph CF["Cloudflare"]
    W[Worker flaskor-api]
    D1[(D1 flaskor)]
    CACHE[Cache API]
    CRON[Cron 02 UTC]
  end

  subgraph GHA["GitHub Actions"]
    DEPLOY[deploy.yml till Pages]
    ASSORT[assortment.yml nattlig dump]
  end

  SB[Systembolaget]
  EXT[Vivino, Caviste, Open Food Facts]
  GEM[Gemini skanning]
  DUMP[Tredjepartsdump sortiment]

  USER --> PWA
  PWA --> LOCAL
  PWA --> FB
  PWA -->|ID-token| W
  SIPDECK -->|ID-token| W
  W --> D1
  W --> CACHE
  W --> SB
  W --> EXT
  W --> GEM
  CRON --> W
  DUMP --> ASSORT
  ASSORT -->|/api/assortment| W
  DEPLOY --> PWA
```

## Stack

- Inloggning: Firebase Auth (Google eller e-post med lösenord), Workern verifierar ID-token med jose; gästläge utan konto
- Backend: Cloudflare Worker `flaskor-api` (`worker/src/index.ts`) med nattlig cron och Rate Limiting
- Databas: Cloudflare D1 `flaskor` med migreringar i `worker/migrations/`
- Frontend: React 19, Vite, TypeScript, handskriven CSS, PWA via vite-plugin-pwa
- Kod: TypeScript
- Tester: Vitest 5, Workern med `@cloudflare/vitest-plugin` (hette `vitest-pool-workers` till 2026-12-23)
- CI: GitHub Actions bygger och publicerar Pages, och postar sortimentsdumpen varje natt
- Hosting: GitHub Pages, buildapp.se/flaskor; API på flaskor-api.buildapp.se

## Datakällor

Verifierat 2026-09-05, detaljer i [docs/RESEARCH.md](docs/RESEARCH.md):

- Systembolagets produktsida är serverrenderad, JSON i `__NEXT_DATA__`, ingen nyckel. Saknar drickfönster, karaffering och EAN. Flaskfoto: `product-cdn.systembolaget.se/productimages/<productId>/<productId>_200.webp` (transparent bakgrund).
- Systembolaget gav nej till officiell API-åtkomst (2026-09-12), så frontendnyckeln och produktsidan är de enda direkta vägarna, och spegeln (§Flöden) är reserven. Tredjepartsdumpen `susbolaget.emrik.org/v1/products` (C4illin/systembolaget-data, verifierad 2026-09-12): 27 035 produkter, 100 MB rå och 8 MB gzip, `Last-Modified` 03:01 svensk tid, ETag, `Cache-Control: public, max-age=14400`. Bär productNumber, productId, namn, producent, årgång, pris (`price`, inte `priceInclVat`), kategori 1 till 4, ursprung, druvor (lista), alkohol, usage, taste, lagerflaggor och bilder, men inget lagersaldo per butik. Privat drift, kan försvinna: då åldras spegeln efter 36 timmar och allt går på produktsidor igen som före. `AlexGustafsson/systembolaget-api-data` är avlyst (senast uppdaterad 2025-11-02). Systembolagets egen söksida `/sortiment/?q=` renderas i klienten och bär inga träffar i HTML.
- Tredjepartsdumpens `isTemporaryOutOfStock` är `true` på samtliga 26 903 rader medan produktsidan säger `false` för samma vara (kollat 2026-09-13), så spegeln ignorerar den. `isCompletelyOutOfStock` (1 899), `isSupplierTemporaryNotAvailable` (2 930) och `assortment` varierar och stämmer mot produktsidan. `isDiscontinued` är `false` på alla: utgått syns bara som att raden försvinner ur dumpen.
- Nattskriptet postar bara fälten i `DUMP_FIELDS` (`shared/assortment.ts`). Läser Workerns `fromDump` ett nytt fält måste det in i listan, annars blir kolumnen tyst null i hela spegeln (hände 2026-09-13 med `assortment`). Testet kör därför `fromDump(slim(rad))`.
- Systembolagets sparade listor kan inte exporteras.
- Systembolagets sök-API (`api-extern.systembolaget.se/sb-api-ecommerce/v1/`) svarar med den publika frontendnyckeln på både `productsearch/search` och `stockbalance/store/{butik}/{produkt}` (verifierat 2026-09-09). Deras `/site`-vägar gör det inte: allt som skulle ge butikslistan svarar 401 eller 404 med samma nyckel. Butikslistan tas därför ur `sitemap-butiker.xml`, där butiksnumret står sist i varje sökväg.
- Caviste är WooCommerce; produktsidan läses som HTML för bild och pris. Flera viner delar ofta en sida, som förutom flaskorna bär en liggande banner och en gruppbild på hela paketet. Rätt flaska väljs på ord ur vinnamnet i filnamnet (`CAV0143-webb-Sesia`, diakriter borttagna) och därefter på höjd genom bredd, läst ur WordPress storlekssuffix (`-300x1116.jpg`): flaska ≈ 3,7, gruppbild ≈ 1,6, banner < 1. Caviste förkortar en del viner (`CC`, `CDR`, `CNP`), de tre går inte att härleda och rättas i Ändra.
- Vivino (verifierat 2026-09-06): inget öppet API, men `vivino.com/sv/explore?search_term=` är serverrenderad och bär träfflistan som HTML-kodad JSON med `wine_ratings_average`, `wine_ratings_count` och vinets id (`vivino.com/w/<id>`). Sidan väger 1,7 MB. Under fem röster skriver Vivino snittet 0. Svarar Cloudflares nät (20 av 20 träffar vid första körningen).
- Systembolagets data saknar EAN (kontrollerat i fixturerna och i `AlexGustafsson/systembolaget-api`), så en skannad streckkod kan inte mappas till artikelnummer. Verifierat med riktiga anrop 2026-09-08: `textQuery` med en streckkod ger noll träffar, `barcode=` och `gtin=` ignoreras helt (samma svar som utan filter), och gissade streckkodsvägar svarar 404. Deras egen app skannar, men via något som inte ligger i det här API:t. Bryggan blir i stället Open Food Facts (`world.openfoodfacts.org/api/v2/product/<ean>.json`, gratis, ingen nyckel), som ger namn, märke och volym: god täckning på sprit och öl, tunn på vin.
- Namnsökningen fungerar med frontendnyckeln i huvudet `ocp-apim-subscription-key` mot `api-extern.systembolaget.se/sb-api-ecommerce/v1/productsearch/search?textQuery=`. Nyckeln stod i klartext i det publika repot `oliverlevay/barcode-to-kcal` och behövde inte grävas ur deras bundle. Den ligger som secreten `SB_API_KEY` sedan 2026-09-08. Samma nyckel öppnar lager per butik: `stockbalance/store/<butik>/<produkt>/`.
- Streckkodsläsning i webbläsaren: `BarcodeDetector` finns i Android Chrome men inte på iPhone (WebKit, trasig sedan iOS 18). Därför är fotot huvudvägen och streckkodsläsningen en bonus; siffrorna går också att skriva i rutan.
- Gemini (verifierat 2026-09-08): Google AI Pro är en konsumentprenumeration utan API-åtkomst, men gratisnivån i AI Studio räcker (cirka 1 500 anrop per dygn på Flash). Flash-Lite läser en etikett på cirka en sekund; de större Flash-modellerna tar 10 till 25 sekunder på samma bild utan att läsa bättre.

## Audits
Read by the cockpit Audits tab. One `- Label: YYYY-MM-DD, result` per check; conventions in elwyn-dash `docs/security.md`.
- OWASP Top 10: 2026-12-23, warn, code review by Claude (all of `src`, `shared`, `worker/src`, migrations, scripts and workflows; access checks per route, SQL binding, link and HTML output, secrets in code and logs, outbound fetches, rate limits), no live probe; 2 found and fixed (A01/A04: JSON import and account deletion could hit the next signed-in account), the medium from 2026-11-24 still open; earlier 2026-11-24, warn, code review (Gemini 4 Neon High, every finding checked by Claude), no live probe; 0 high, 1 medium open (daily read budget per account, BACKLOG §OWASP review, 2026-11-24); earlier 2026-10-30, pass, Mistral Large, 0 high, 0 medium reported
- Headers: 2026-12-28, warn, live with curl: HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy and `frame-ancestors 'none'` on the page; the zone header still has no `script-src`, so the automated row below stays fail, but the built page now carries a strict policy as `<meta>` (`csp.ts`) that the header audit does not read; the API sends its own closed policy, X-Frame-Options and Referrer-Policy; earlier 2026-09-16, pass, 6 of 6 on buildapp.se via a host-scoped Transform Rule on the zone, measured after the change
- TLS: 2026-09-16, pass, SSL Labs A+ on buildapp.se, TLS 1.2 minimum and HSTS since today
- Lighthouse: 2026-09-16, warn, a11y 98 (main landmark added to the gate 2026-09-16, not remeasured), best practices 100, SEO 60 by design (noindex) (mobile, no perf)
- Markup: 2026-09-16, pass, W3C 0 errors, 15 warnings, 0 broken links
- UX: 2026-09-16, warn, 4 of 6 script checks pass; login links now 44 px and one primary action on the gate (fixed 2026-09-16, remeasure pending), no --interact
- npm audit: 2026-12-23, pass, 0 vulnerabilities (glob overridden to 15.0.10 under workbox-build)
- Mutation: 2026-12-02, pass, Stryker 10.1.1 (vitest runner, 2 workers) on 3 files: local 99,63 % (89,74; rewritten since 90,12 on 2026-10-27), systembolaget 98,81 % (86,56), importParse 89,12 % (unchanged: all 16 survivors reviewed as equivalent or unreachable); 4 survivors left in the other two, all equivalent; tests by Claude, no bug found; earlier 2026-11-24, pass, Stryker 10 (vitest runner) on 3 Worker parsers, never measured before: caviste 93,36 % (45,85), systembolaget 86,56 % (58,50), vivino 85,80 % (59,17); vivino's 47 survivors reviewed: 34 in the country and type tables, error and log text and request headers, 13 equivalent; tests by Claude, no bug found; earlier 2026-11-04, Stryker 9 (command runner) on 4 more shared and src files: total 99,16 % (53,97), sanitize 99,02 % (48,78), retry 100 % (86,67), assortment 100 % (0), sipdeck 100 % (100); 2 surviving mutants reviewed as equivalent; tests by Claude; earlier 2026-10-30, Stryker 10 on 1 more src files: window 98,78 % (90,24); tests by Mistral Large, read by Claude; earlier: Stryker 10 on 2 src files: export 97,56 % (84,96), local 90,12 % (78,60); tests by Gemini 3.8 Flash and Gemini 4 Argon, reviewed by Claude; before that 2026-10-21, Stryker on 9 src files: api 98,54 % (0,73), hash 100 % (0, no tests before), persist 100 % (0), scan 97,44 % (0), importParse 89,12 % (73,47), sort 92,65 % (72,06), local 78,63 % (58,97), format 100 % and export 89,84 % from 2026-09-24; tests by Gemini 4 Argon, reviewed by Claude; auth.ts cannot run (an SRI test reads its source text, which Stryker instruments), worker/ not run
- Secrets: 2026-10-22, pass, gitleaks 0 findings in 150 commits, 3 reviewed as public in .gitleaksignore
- Git history: 2026-10-22, pass, 154 commits via aifabriken tools/history-lane.mjs (Gemini 4 Argon, verified by Claude); a household member's first name removed from 11 files and all history by rewrite 2026-10-22 (still reachable via GitHub PR refs); no secrets, phone numbers or private addresses; BACKLOG §Git history 2026-10-22
- Actions: 2026-10-22, pass, zizmor 0 high, 0 medium, 0 low after pinning 7 actions to commit SHA (newer zizmor flags unpinned-uses as high)
- Speed: 2026-11-25, pass, live, 8 views in guest mode: 390 px 4x CPU Slow 4G LCP 1 608 to 1 836 ms (before 1 928 to 2 172), CLS max 0,0001 (before 0,237); 1440 px LCP 176 to 212 ms; hashed assets max-age=14400 (zone, BACKLOG §Fart 2026-11-25)
- WCAG 2.2 AA: 2026-11-25, pass, axe 4.14.0 0 violations live on buildapp.se/flaskor (guest mode, stubbed data, 8 views at 390 and 1440 px), no screen reader pass; earlier 2026-11-04, axe 4.10.3 0 violations on the built app (guest mode, stubbed data, 10 views at 390 and 1280 px; 3 rules fixed); keyboard reach to detail view fixed, no screen reader pass; earlier 2026-09-24 axe 4.13.0 0 on buildapp.se/flaskor
- OG image: 2026-10-25, pass, 1200x630 PNG, https://buildapp.se/flaskor/og-image.png
- Database: 2026-10-25, CF D1
- Dependabot: 2026-10-29, pass, 0 open alerts
- Headers (automated): 2026-12-23, fail, only finding is CSP without script-src; the header is a zone rule for all of buildapp.se, not in this repo
- npm audit (automated): 2026-12-23, pass, 0 vulnerabilities after npm update
- Secrets (automated): 2026-11-18, pass, 2 targets; 0 failed, 0 blocked; evidence C:/dev/aifabriken/.runs/audits/2026-11-18-sweep-flaskor-secrets/flaskor.json
- Actions (automated): 2026-11-18, pass, zizmor 0 high, 0 medium, 0 low; evidence C:/dev/aifabriken/.runs/audits/2026-11-18-sweep/flaskor.json
- Markup (automated): 2026-12-23, pass, live, 0 HTML findings, 0 broken links, external links not checked
- WCAG 2.2 AA (automated): 2026-12-23, needs-review, axe 4.14.0 0 violations live on the login view only; manual WCAG review outstanding
- UX (automated): 2026-12-23, warn, 4 of 6 script checks on the login view; Von Restorff counts the secondary submit button as primary (read in Login.tsx, not a defect), Fitts is the 20 px "Integritet" link that waits on Patrik (BACKLOG §UX-audit 2026-11-24)
