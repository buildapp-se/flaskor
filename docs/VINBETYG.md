# Vinbetyg: vilka sajter går att använda

Läst 2026-12-25 inför Topplistan i butiken. Kravet är exakt träff på Systembolagets artikelnummer, och att det går att se vilken årgång betyget gäller. Villkoren är lästa på sidorna som anges, ingen har frågats.

| Sajt | Betygsätter | Skala | Artikelnummer | Årgång | Färskhet | robots.txt | Villkor | Val |
|---|---|---|---|---|---|---|---|---|
| [Munskänkarna, Vinlocus](https://www.munskankarna.se/sv/vinlocus/provningstyp) | Egna provningsgrupper: fast, tillfälligt och lokalt sortiment, ordervaror | Upp till 20 poäng (15 till 17,5 är "Högklassigt vin"), plus prisvärdhet | Ja, kort eller helt | Ja, i namnet | Senast 18 december 2026, provningsdatum på varje sida | Stänger bara filtrerade sidor (`*f=1*`) | [Upphovsrätt](https://www.munskankarna.se/sv/upphovsratt/): deras material, text och bild, får bara användas inom föreningen | **Ja** |
| [Vinbetyget](https://vinbetyget.se/vara-topplistor) | Väger ihop tidningars betyg till topplistor per typ och pris | Ingen poäng syns, bara plats på listan | Ja, kort | Syns inte. Sajten skriver att bara den årgång som säljs får stå kvar | Listor för 2026, inget datum per vin | Stänger bara systemmappar | Inga användarvillkor länkade från startsidan | **Ja** |
| [DinVinguide](https://dinvinguide.se/topplistor/flaska-rott) | Egen redaktion | Säger 0 till 100, men poängen syns inte på listan eller vinets sida | Ja, i länken till Systembolaget | Ja | 20 december 2026 | Stänger `/private/` och `/sok` | Inga hittade | Nej, bara tre viner i listan |
| [Vinbanken](https://vinbanken.se/kategorier/nyheter-systembolaget/topplistor) | Tipsartiklar | Ordning i listan, ingen poäng | Ja, kort | Ibland | 17 december 2026 | Stänger `/go/` | [Allmänna villkor](https://vinbanken.se/allmanna-villkor), inget om robotar hittat | Nej, löptext och köplänkar |
| [Vinjournalen](https://www.vinjournalen.se/drycker/) | Hela sortimentet, visar Vivinos betyg | 1 till 5, Vivinos | Ja, i adressen | Ja | Löpande | Stänger sök och filter | [Användarvillkor](https://www.vinjournalen.se/anvandarvillkor/), inget om robotar hittat | Nej, det är Vivinos betyg |
| [Livets Goda](https://www.livetsgoda.se/provat/) | Egen redaktion | Inte kontrollerad | Inte kontrollerat | Inte kontrollerat | Löpande | Tillåter läsning, nej till AI-träning | Premium bakom inloggning | Nej |
| Vivino | Användare | 1 till 5 | Nej | Ibland | Löpande | Stänger bland annat recensioner | Förbjuder skrapning | Nej, ingen ny hämtning |

Vintoppen, som idén nämnde, är troligen en app med användarröster som inte uppdaterats sedan 2021. `vintoppen.se` är något annat.

## Så används de två

- `npm run ratings` läser 66 sidor med två sekunders paus, cirka tre minuter. Den kontrollerar robots.txt först och stoppar helt vid minsta fel, också 403. Inget schema.
- Bara fakta sparas: artikelnummer, årgång, poäng, prisvärdhet eller listans namn, provningsdatum och länk. Inga smaktexter.
- **Betygen checkas aldrig in här**, repot är publikt. Testerna har påhittade viner.
- Skalorna räknas inte om till varandra. Munskänkarna sorteras på poäng, plats på Vinbetygets lista kommer efter.
- Sajterna blandar kort nummer (7602) och helt (760201), och Systembolaget återanvänder nummer. Skriptet löser det mot sortimentsdumpen och kräver att namnen delar minst ett ord; annars hoppas vinet över.
- Första riktiga körningen, mot en lokal databas: 377 betyg från Munskänkarna (15 poäng och uppåt) och 147 från Vinbetyget, 8 utan säker träff hos vardera. 16 av Munskänkarnas gällde en annan årgång än den som säljs.

## Vilka viner butiken för

Källa: [CG573/databolaget](https://github.com/CG573/databolaget), grenen `data`, `stores/<butik>.json`. Läst 2026-12-25: 454 butiker, 6 till 39 kB per fil, med artikelnummer och tidpunkt. Projektet säger att varje butik förnyas ungefär varje vecka, men Umeå Rådhusesplanaden var två veckor gammal.

Så många av de 40 vinerna i första trycket fanns i butikens lista, av 497 betygsatta:

| Butik | Betygsatta viner i listan | Första trycket, fast sortiment först | Första trycket, med listan |
|---|---|---|---|
| Nynäshamn | 82 | 13 | 40 |
| Luleå Storgatan | 90 | 15 | 40 |
| Umeå Rådhusesplanaden | 173 | 23 | 40 |

**Risk:** ett hobbyprojekt utan licens som läser Systembolagets interna API och kan sluta eller byta form när som helst. Därför läses en fil åt gången vid behov, inget sparas i databasen eller checkas in, innehållet kontrolleras som främmande indata, och vyn fungerar utan listan.
