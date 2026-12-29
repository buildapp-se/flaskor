import type { Kind } from '../shared/types.ts'

/** Det teckningen behöver veta. Sökträffar saknar `kind`: då avgör kategorin. */
export interface BottleSubject {
  kind?: Kind
  category: string | null
  name: string
  open_level?: number | null
  owned?: boolean
  count?: number
}

export type BottleShape = 'wine' | 'sparkling' | 'beer' | 'spirit'

export interface BottleLook {
  shape: BottleShape
  glass: string
  /** null: glaset är så mörkt att innehållet inte syns. */
  liquid: string | null
  cap: string
}

const CLEAR = '#EDEEE7'
const DARK_GREEN = '#3A4A39'

const wine = (glass: string, liquid: string | null, cap: string): BottleLook => ({ shape: 'wine', glass, liquid, cap })
const spirit = (liquid: string, cap: string): BottleLook => ({ shape: 'spirit', glass: CLEAR, liquid, cap })

const BEER: BottleLook = { shape: 'beer', glass: '#8A5A2E', liquid: null, cap: '#C2B8A3' }
// Aldrig röd på en gissning: starkvin, lådvin och tom kategori får en neutral vinflaska.
const NEUTRAL_WINE = wine('#9A9C86', null, '#6E6455')
const WINES: Record<string, BottleLook> = {
  'rött vin': wine(DARK_GREEN, null, '#85444F'),
  'vitt vin': wine('#D3D89B', null, '#7E8A5A'),
  rosévin: wine(CLEAR, '#E9A9A3', '#F1DCD3'),
  'mousserande vin': { shape: 'sparkling', glass: DARK_GREEN, liquid: null, cap: '#C9A24B' },
}

// Första träffen gäller, så de säkra fallen står före de allmänna ("Bitterlikör" före "Bitter").
// \b räknar inte å, ä och ö som bokstäver, därför egna ordgränser för de korta orden.
// "Lagrad" måste stå intill "rom": Systembolagets kategori för all rom heter "Rom & Lagrad sockerrörssprit".
const SPIRITS: ReadonlyArray<[RegExp, BottleLook]> = [
  [/bitterlikör|campari|aperol/, spirit('#D4583A', '#5B3A2E')],
  [/bitter|angostura/, spirit('#5A3422', '#D8B65A')],
  [/kaffe/, spirit('#4A2E21', '#2F241C')],
  [/hallon/, spirit('#B23A5A', '#5B3A2E')],
  [/absint/, spirit('#9DB865', '#3A4A39')],
  [/whisky|whiskey|bourbon|cognac|brandy|calvados|(mörk|lagrad) rom(?!\p{L})/u, spirit('#C07A2C', '#3B2A1E')],
  [/(?<!\p{L})gin(?!\p{L})|vodka|brännvin|akvavit|tequila|mezcal|cachaça|vit rom(?!\p{L})|triple sec|cura[çc]ao/u, spirit('#C3D9DA', '#7F8C8D')],
]
const NEUTRAL_SPIRIT = spirit('#E3CC92', '#8A7350')

const find = (text: string) => SPIRITS.find(([re]) => re.test(text.toLowerCase()))?.[1]

function kindOf(category: string): Kind {
  if (/öl(?!\p{L})|lager|(?<!\p{L})ale(?!\p{L})|porter/iu.test(category)) return 'beer'
  if (find(category) || /aperitif|cocktail|likör|sprit|punsch|grappa/i.test(category)) return 'spirit'
  return 'wine'
}

/** Flaskans form och färger när foto saknas. Okänt ger en neutral flaska, aldrig ett fel. */
export function bottleLook({ kind, category, name }: BottleSubject): BottleLook {
  const cat = category?.trim() ?? ''
  // Allt utanför Systembolagets nivåer Sprit och Öl sparas som vin, också Campari och alkoholfri öl: då avgör kategorin.
  const k = kind === undefined || kind === 'wine' ? kindOf(cat) : kind
  if (k === 'beer') return BEER
  if (k === 'spirit') return find(`${cat} ${name}`) ?? NEUTRAL_SPIRIT
  return Object.hasOwn(WINES, cat.toLowerCase()) ? WINES[cat.toLowerCase()]! : NEUTRAL_WINE
}

/** Etikettens tecken: namnets första bokstav eller siffra, annars tomt. */
export function labelLetter(name: string): string {
  return name.normalize().match(/[\p{L}\p{N}]/u)?.[0].toLocaleUpperCase('sv') ?? ''
}
