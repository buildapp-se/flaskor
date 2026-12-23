// Datamodellen enligt CONTEXT.md: en tabell drink, en modell för vin och sprit (beslut 3).

export type Kind = 'wine' | 'spirit' | 'beer'
export type SourceKind = 'systembolaget' | 'caviste' | 'manual'
/**
 * Systembolagets status för varan som helhet, inte för en butik (butiken är `Stock`). Ordningen är den
 * `availabilityOf` väljer i: utgått, slutsåld (kommer inte tillbaka), slut hos leverantören (ordervaror),
 * tillfälligt slut på centrallagret, finns. `unknown` för Caviste och egna rader.
 */
export type Availability = 'in_stock' | 'temporarily_out' | 'supplier_out' | 'sold_out' | 'discontinued' | 'unknown'
/** Fjärdedelar kvar i den öppnade flaskan (beslut 14). null: ingen öppnad. */
export type OpenLevel = 4 | 3 | 2 | 1
export type WindowState = 'wait' | 'drink' | 'soon' | 'past' | 'unknown'

export interface Drink {
  id: number
  household_id: number
  kind: Kind
  owned: boolean
  name: string
  producer: string | null
  vintage: number | null
  country: string | null
  region: string | null
  category: string | null
  style: string | null
  grapes: string | null
  volume_ml: number | null
  alcohol: number | null
  source_kind: SourceKind
  source_id: string | null
  source_url: string | null
  image_url: string | null
  /** Systembolagets interna produkt-id, som lagersaldot per butik slås upp på. Inte artikelnumret. */
  sb_product_id: string | null
  /** Systembolagets sortimentskod: BS ordervara, FS fast, TSE/TSV/TST tillfälligt, TSLS lokalt, TSS säsong, FSÖ webblansering. */
  sb_assortment: string | null
  price_paid: number | null
  price_current: number | null
  price_checked_at: string | null
  availability: Availability
  /** Priset före den senaste sänkningen. null med `changed_at` satt: varan kom tillbaka i lager. Bara önskade rader, satt av uppdateringen. */
  price_previous: number | null
  changed_at: string | null
  count: number
  open_level: OpenLevel | null
  drink_from: number | null
  drink_to: number | null
  serve_temp: string | null
  decant_hours: number | null
  food: string | null
  note: string | null
  taste: string | null
  /** Vivinos betyg för vinet (inte årgången), 1 till 5, med antal röster och länk. null: inte hämtat eller ingen träff. */
  vivino_rating: number | null
  vivino_count: number | null
  vivino_url: string | null
  vivino_checked_at: string | null
  /** Eget eller importerat betyg för sprit och öl (Vivino täcker bara vin), 1 till 5, med länk till källan. */
  rating: number | null
  rating_url: string | null
  /**
   * Härlett ur `tasting` i GET /api/drinks, inte kolumner på raden: senaste avsmakningens datum och betyg samt
   * antalet anteckningar. Finns för att listan ska kunna visa "senast drucken" utan ett anrop per rad (backlog P3).
   */
  last_drunk_on: string | null
  last_rating: number | null
  tasting_count: number
  created_at: string
  updated_at: string
}

/** Fälten klienten får skriva. Allt annat sätter servern, och de härledda fälten räknas fram vid läsning. */
export type DrinkInput = Omit<Drink, 'id' | 'household_id' | 'created_at' | 'updated_at' | 'last_drunk_on' | 'last_rating' | 'tasting_count' | 'price_previous' | 'changed_at'>
export type DrinkPatch = Partial<DrinkInput>

/** Vad Workern svarar med när ett Systembolagsnummer hämtats: en rad utan id, redo att sparas. */
export type Preview = DrinkInput

/** Vad streckkoden eller etiketten sa om flaskan (BACKLOG 37). Bara det som gick att läsa, resten null. */
export interface LabelGuess {
  kind: Kind
  name: string
  producer: string | null
  category: string | null
  vintage: number | null
  volume_ml: number | null
  alcohol: number | null
  ean: string | null
}

/** En träff i Systembolagets sök, nog för att välja rätt flaska. Hela raden hämtas sedan med GET /api/systembolaget. */
export interface Candidate {
  number: string
  name: string
  producer: string | null
  category: string | null
  volume_ml: number | null
  price: number | null
  vintage: number | null
  image_url: string | null
}

/**
 * En avsmakning (beslut 16, backlog P3): en rad kan drickas många gånger, så loggen är egna rader.
 * `drunk_on` är ett datum, `YYYY-MM-DD`, inte en tidsstämpel: ingen minns klockslaget.
 */
export interface Tasting {
  id: number
  drink_id: number
  drunk_on: string
  rating: number | null
  note: string | null
  created_at: string
}

export type TastingInput = Omit<Tasting, 'id' | 'drink_id' | 'created_at'>

/** En rad i POST /api/drinks/import: en gästs lokala flaska med sina avsmakningar (2026-09-15). */
export type ImportItem = DrinkInput & { tastings?: TastingInput[] }

/** Högsta antal D1-frågor per import-anrop. D1 på gratisplanen tar 50 frågor per anrop, resten går till inloggning och tak. */
export const IMPORT_WEIGHT_MAX = 40
/** Avsmakningar per INSERT i importen: fyra värden var, och D1 tar 100 bundna värden per fråga. */
export const IMPORT_TASTINGS_PER_QUERY = 25
/** Så många avsmakningar ryms på en flaska i ett import-anrop: en fråga för raden, resten för loggen. */
export const IMPORT_ROW_TASTINGS_MAX = (IMPORT_WEIGHT_MAX - 1) * IMPORT_TASTINGS_PER_QUERY

/** D1-frågorna ett import-anrop kostar: en per rad plus en per påbörjad sats avsmakningar. Delas av klientens bitning och Workerns kontroll. */
export function importWeight(items: ReadonlyArray<{ tastings?: readonly unknown[] }>): number {
  const tastings = items.reduce((n, i) => n + (i.tastings?.length ?? 0), 0)
  return items.length + Math.ceil(tastings / IMPORT_TASTINGS_PER_QUERY)
}

/** Exportfilen (2026-09-15): samma form från servern och från gästläget. */
export interface ExportData {
  app: 'flaskor'
  exported_at: string
  household: string | null
  drinks: Drink[]
  tastings: Tasting[]
}

/** Svaret på GET /api/me (beslut 2, 2026-09-15). `email` är null för grindkoden, som inte är ett konto. */
export interface Account {
  email: string | null
  household: { id: number; name: string; invite_code: string; members: string[] }
}

/**
 * Kontraktet mot Sipdeck (ADR 0001), version 1. Flaskor äger den här formen, Sipdeck äger vad en flaska räknas
 * som för ingrediens. Ändras ett fälts betydelse eller tas ett bort höjs numret; Sipdeck visar då senast
 * hämtade flaskor som inaktuella i stället för att tolka fel. Nya valfria fält kräver ingen höjning.
 */
export const SIPDECK_CONTRACT = 1

/** En flaska som finns hemma, så som Sipdeck får den: nog för att klassificera, inget om pris eller smak. */
export interface SipdeckBottle {
  id: number
  kind: Kind
  name: string
  producer: string | null
  category: string | null
  style: string | null
  country: string | null
  region: string | null
  /** Extern produktreferens (`sb:<artikelnummer>`), inte en ingrediensidentitet. null för egna rader och Caviste. */
  ref: string | null
}

/** Svaret på GET /api/sipdeck/bottles. */
export interface SipdeckBottles {
  contract: typeof SIPDECK_CONTRACT
  household: string
  bottles: SipdeckBottle[]
}

/** Svaret på POST /api/sipdeck/code: koden visas en gång och gäller till `expires_at`. */
export interface SipdeckCode {
  code: string
  expires_at: string
}

/** Ett Sipdeck-konto kopplat till hushållet, för Konto-vyn. */
export interface SipdeckLink {
  id: number
  email: string | null
  created_at: string
}

/** Svaret på GET /api/stock: saldot för en rad i en butik. `shelf` är Systembolagets hyllplats, "14-04-03". */
export interface Stock {
  store: string
  stock: number
  shelf: string | null
  in_assortment: boolean
}

/** Svaret på POST /api/scan: gissningen, upp till tre kandidater, och för vin utan träff Vivinos vinsida. */
export interface ScanResult {
  guess: LabelGuess
  candidates: Candidate[]
  vivino_url: string | null
  via: 'barcode' | 'label'
}
