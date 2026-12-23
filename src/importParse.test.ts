import { describe, expect, it } from 'vitest'
import { parseImport, toDrinkInput } from './importParse.ts'

/** Fälten från 2026-12-03 när svaret inte bär dem. */
const none = { category: null, producer: null, drink_from: null, drink_to: null, note: null, rating: null }

describe('bulkimport: läsa AI:ns svar', () => {
  it('ett namn över serverns tak kapas, annars nekar servern raden och importen bryts', () => {
    expect(parseImport(JSON.stringify([{ namn: 'x'.repeat(300) }]))[0]?.name).toHaveLength(200)
  })
  it('ren lista', () => {
    expect(parseImport('[{"nr":"7562401","namn":"Excellence Blanc","argang":2023,"pris":164,"antal":2,"typ":"vin"}]')).toEqual([
      { nr: '7562401', name: 'Excellence Blanc', vintage: 2023, price: 164, count: 2, kind: 'wine', ...none },
    ])
  })
  it('kodstaket, text runt om, nummer med mellanslag, tal som strängar, sprit', () => {
    const text = 'Här är listan:\n```json\n[{"nr":"75624 01","namn":"A","argang":"2019","pris":"1 125,50","antal":"3"},{"nr":null,"namn":"Absolut","typ":"sprit"}]\n```\nHoppas det hjälper!'
    expect(parseImport(text)).toEqual([
      { nr: '7562401', name: 'A', vintage: 2019, price: 1125.5, count: 3, kind: 'wine', ...none },
      { nr: null, name: 'Absolut', vintage: null, price: null, count: 1, kind: 'spirit', ...none },
    ])
  })
  it('rader utan namn hoppas över, orimlig årgång blir null', () => {
    expect(parseImport('[{"nr":"1"},{"namn":"B","argang":19}]')).toEqual([{ nr: null, name: 'B', vintage: null, price: null, count: 1, kind: 'wine', ...none }])
  })
  it('ingen/felaktig lista kastar rätt fel', () => {
    expect(() => parseImport('hej')).toThrow('no json list in text')
    expect(() => parseImport('[{trasig')).toThrow('no json list in text')
    expect(() => parseImport(']')).toThrow('no json list in text')
    expect(() => parseImport('][')).toThrow('no json list in text')
    expect(() => parseImport('[trasig]')).toThrow('json list does not parse')
    expect(() => parseImport('{"a":[1]}')).not.toThrow()
    expect(parseImport('[]')).toEqual([])
    expect(parseImport(' []')).toEqual([])
  })

  it('hoppar över null och icke-objekt i listan', () => {
    expect(parseImport('[null, 42, "text", true, {"namn":"Kvar"}]')).toEqual([
      { nr: null, name: 'Kvar', vintage: null, price: null, count: 1, kind: 'wine', ...none },
    ])
  })

  it('svenska prisformer: "179:-", tusentalspunkt och negativt', () => {
    const prices = ['179:-', '1.299 kr', '1.125,50', '1,125.50', 'ca. 50 kr', '99.50', '150-200', '-50', -50]
    expect(parseImport(JSON.stringify(prices.map((pris) => ({ namn: 'P', pris })))).map((r) => r.price)).toEqual([179, 1299, 1125.5, 1125.5, 50, 99.5, null, null, null])
  })

  it('stödjer alternativa fältnamn (artikelnummer, årgång, vintage, price, count, kind, spirit)', () => {
    expect(
      parseImport(
        JSON.stringify([
          { artikelnummer: '1234', namn: 'V1', årgång: 1900, price: 99, count: 4, kind: 'spirit', ...none },
          { artikelnummer: '1234567', name: 'V2', vintage: 2100, pris: 250, antal: 0, typ: 'spirit' },
        ]),
      ),
    ).toEqual([
      { nr: '1234', name: 'V1', vintage: 1900, price: 99, count: 4, kind: 'spirit', ...none },
      { nr: '1234567', name: 'V2', vintage: 2100, price: 250, count: 1, kind: 'spirit', ...none },
    ])
  })

  it('validerar gränser för artikelnummer, årgång, antal och icke-ändliga tal', () => {
    expect(
      parseImport(
        '[{"nr":"123","namn":"Kort nr","argang":1899,"pris":1e500,"antal":-2},{"nr":"12345678","namn":"Långt nr","argang":2101,"antal":0}]',
      ),
    ).toEqual([
      { nr: null, name: 'Kort nr', vintage: null, price: null, count: 1, kind: 'wine', ...none },
      { nr: null, name: 'Långt nr', vintage: null, price: null, count: 1, kind: 'wine', ...none },
    ])
  })

  it('trimmar name/namn och hanterar engelsk name', () => {
    expect(parseImport('[{"name":"  Engelskt Namn  ", "antal": 1}]')).toEqual([
      { nr: null, name: 'Engelskt Namn', vintage: null, price: null, count: 1, kind: 'wine', ...none }
    ])
    expect(parseImport('[{"namn":"  Svenskt Namn  ", "antal": 1}]')).toEqual([
      { nr: null, name: 'Svenskt Namn', vintage: null, price: null, count: 1, kind: 'wine', ...none }
    ])
  })

  it('hanterar konstiga värden för siffror', () => {
    expect(parseImport('[{"namn":"D","pris":"123 kr"},{"namn":"E","pris":"  "},{"namn":"F","pris":"okänt"},{"namn":"G","pris":true},{"namn":"H","pris":"1..2"}]')).toEqual([
      { nr: null, name: 'D', vintage: null, price: 123, count: 1, kind: 'wine', ...none },
      { nr: null, name: 'E', vintage: null, price: null, count: 1, kind: 'wine', ...none },
      { nr: null, name: 'F', vintage: null, price: null, count: 1, kind: 'wine', ...none },
      { nr: null, name: 'G', vintage: null, price: null, count: 1, kind: 'wine', ...none },
      { nr: null, name: 'H', vintage: null, price: null, count: 1, kind: 'wine', ...none }
    ])
  })

  it('kategori, producent, drickfönster, anteckning, betyg och öl följer med (2026-12-03)', () => {
    const rows = parseImport(
      JSON.stringify([
        { namn: 'Chablis', typ: 'vin', kategori: 'vitt', producent: ' Piuze ', drick_fran: 2025, drick_till: '2030', anteckning: ' Smakade gött ', betyg: '4,5' },
        { namn: 'Punk IPA', typ: 'Öl', kategori: 'IPA', betyg: 92 },
        { name: 'Cava', kind: 'beer', category: 'Sparkling', producer: 'X', drink_from: 2030, drink_to: 2025, note: '', rating: 0 },
        { namn: 'Rosa', kategori: 'Rosé' },
        { namn: 'Röd', kategori: 'Red wine', drick_fran: 1800, drick_till: 2031 },
      ]),
    )
    expect(rows[0]).toMatchObject({ kind: 'wine', category: 'Vitt vin', producer: 'Piuze', drink_from: 2025, drink_to: 2030, note: 'Smakade gött', rating: 4.5 })
    expect(rows[1]).toMatchObject({ kind: 'beer', category: 'IPA', rating: null })
    expect(rows[2]).toMatchObject({ kind: 'beer', category: 'Mousserande vin', producer: 'X', drink_from: null, drink_to: null, note: null, rating: null })
    expect(rows[3]).toMatchObject({ category: 'Rosévin' })
    expect(rows[4]).toMatchObject({ category: 'Rött vin', drink_from: null, drink_to: 2031 })
  })
})

it('utkastet bär radens nyckel och mål över en omladdning, en trasig nyckel gör det inte', () => {
  const [row] = parseImport('[{"namn":"Barolo","antal":2}]')
  const kept = { ...row!, once: '0b7c1f0e-1111-4222-8333-444455556666', dest: 'cellar' as const }
  expect(parseImport(JSON.stringify([kept]))).toEqual([kept])
  expect(parseImport('[{"namn":"Barolo","once":"a b&c=d?","dest":"soprum"}]')[0]).not.toHaveProperty('once')
})

describe('bulkimport: raden som sparas', () => {
  const [white, beer] = parseImport('[{"namn":"Chablis","typ":"vin","kategori":"Vitt vin","producent":"Piuze","argang":2022,"pris":300,"drick_fran":2025,"drick_till":2030,"anteckning":"Köp mer","betyg":4},{"namn":"IPA","typ":"öl","drick_till":2027}]')
  it('en vit rad utan artikelnummer blir vit, med fönster, anteckning och betyg', () => {
    expect(toDrinkInput(white!, null, true, 3)).toMatchObject({
      kind: 'wine', category: 'Vitt vin', producer: 'Piuze', vintage: 2022, drink_from: 2025, drink_to: 2030, note: 'Köp mer', rating: 4,
      owned: true, count: 3, price_paid: 300, price_current: 300, source_kind: 'manual',
    })
    expect(toDrinkInput(parseImport('[{"namn":"Okänt"}]')[0]!, null, false, 1)).toMatchObject({ category: null, owned: false, count: 0, price_paid: null })
  })
  it('öl sparas som öl och får inget fönster', () => {
    expect(toDrinkInput(beer!, null, false, 1)).toMatchObject({ kind: 'beer', drink_from: null, drink_to: null })
  })
  it('Systembolagets fält vinner på kategori och producent, listans på fönster och anteckning', () => {
    const preview = { ...toDrinkInput(white!, null, false, 1), category: 'Rött vin', producer: 'SB', drink_from: 2022, drink_to: 2026, note: null, rating: null, price_current: 329, source_kind: 'systembolaget' as const }
    expect(toDrinkInput(white!, preview, false, 1)).toMatchObject({ category: 'Rött vin', producer: 'SB', drink_from: 2025, drink_to: 2030, note: 'Köp mer', rating: 4, price_current: 329 })
    // Utan eget fönster står tumregelns kvar; med ett halvt gäller listans par.
    expect(toDrinkInput({ ...white!, drink_from: null, drink_to: null }, preview, false, 1)).toMatchObject({ drink_from: 2022, drink_to: 2026 })
    expect(toDrinkInput({ ...white!, drink_from: null }, preview, false, 1)).toMatchObject({ drink_from: null, drink_to: 2030 })
  })
  it('listans årgång flyttar tumregelns fönster när Systembolaget säljer en annan årgång', () => {
    const [old2016] = parseImport('[{"nr":"1234","namn":"Barolo","argang":2016}]')
    const sb = { ...toDrinkInput(white!, null, false, 1), kind: 'wine' as const, category: 'Rött vin', vintage: 2023, price_current: 329, grapes: 'Nebbiolo', region: 'Piemonte, Italien', drink_from: 2027, drink_to: 2038, source_kind: 'systembolaget' as const }
    // 2023 över 300 kr med Nebbiolo ger 2027 till 2038; samma regel på 2016 ger 2020 till 2031.
    expect(toDrinkInput(old2016!, sb, true, 1)).toMatchObject({ vintage: 2016, drink_from: 2020, drink_to: 2031 })
    // Samma årgång, eller ingen i listan: Systembolagets fönster står kvar.
    expect(toDrinkInput({ ...old2016!, vintage: 2023 }, sb, true, 1)).toMatchObject({ drink_from: 2027, drink_to: 2038 })
    expect(toDrinkInput({ ...old2016!, vintage: null }, sb, true, 1)).toMatchObject({ vintage: 2023, drink_from: 2027, drink_to: 2038 })
    // Systembolaget utan årgång (fönster saknas): listans årgång ger ett.
    expect(toDrinkInput(old2016!, { ...sb, vintage: null, drink_from: null, drink_to: null }, true, 1)).toMatchObject({ drink_from: 2020, drink_to: 2031 })
  })
})
