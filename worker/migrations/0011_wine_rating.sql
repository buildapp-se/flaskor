-- Migration number: 0011 	 2026-12-25
-- Betyg från vinsajter per artikelnummer (vyn Topplistan i butiken). Fylls för hand med `npm run ratings`, aldrig av cron.
-- Bara fakta: nummer, årgång, poäng, omdöme i ett ord, länk och datum. Inga smaktexter, och inga betyg i det publika repot.
-- `number` är hela artikelnumret (sb_product.number), upplöst av skriptet: sajterna skriver ofta det korta utan förpackningssiffror.
-- `vintage` är årgången betyget gäller: '2022', 'NV' (utan årgång) eller '' när källan inte skriver ut den. Två årgångar
-- av samma vin är två rader, så ett gammalt betyg aldrig skrivs om till att gälla den nya.
-- `score` är källans egen skala (Munskänkarna upp till 20), null när källan bara har en topplista.

CREATE TABLE wine_rating (
  source TEXT NOT NULL,
  number TEXT NOT NULL,
  vintage TEXT NOT NULL,
  score REAL,
  note TEXT,
  url TEXT NOT NULL,
  rated_on TEXT,
  PRIMARY KEY (source, number, vintage)
) WITHOUT ROWID;
