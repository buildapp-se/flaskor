-- Önskelistans nyheter (förslag 9390c162add76a31): vad priset var innan det sjönk, och när varan blev billigare eller kom tillbaka.
-- price_previous null med changed_at satt betyder tillbaka i lager. Sätts bara av uppdateringen (refreshPatch), aldrig av klienten.
ALTER TABLE drink ADD COLUMN price_previous REAL;
ALTER TABLE drink ADD COLUMN changed_at TEXT;
