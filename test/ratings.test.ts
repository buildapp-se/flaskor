import { describe, expect, it } from 'vitest'
import { articleIndex, parseTasting, parseToplist, robotsAllow, tastingPaths } from '../scripts/ratingSources.ts'
import { vintageMatch } from '../shared/ratings.ts'

// Alla viner, nummer och betyg här är påhittade: riktiga betyg är andras uppgifter och ligger bara i D1.
const bottle = (name: string, points: string, number: string, value = '') => `
  <li class="medium-3 groupedlist"><h4>BETYG</h4><div class="wine-points text-center">${points}</div>
    ${value && `<div class="c-wine-info__stat" name="category"><img src="/x.svg"/><span>${value}</span></div>`}
    <h3>
      <a href="/sv/vinlocus/provning-maj-2026/vin"> <span>${name}</span><svg></svg></a>
    </h3>
    ${number && `<a target="_blank" href="https://www.systembolaget.se/${number}"><span>${number}</span></a>`}
  </li>`

describe('Munskänkarna', () => {
  const page = `<h4>Provningsdatum</h4> <p>2026-05-02</p><ul><li class="wine-section">Rött vin</li>
    ${bottle('Ch&#xE2;teau P&#xE5;hittat 2022', '16,5', '11101', 'Mer &#xE4;n prisv&#xE4;rt')}${bottle('Bubbel Exempel NV', '15', '11202')}
    ${bottle('Webbvin 2020', '17', '')}${bottle('Trasig 2020', '165', '11303')}</ul>`
  it('läser poäng, årgång, prisvärdhet, datum och länk, och hoppar över det som saknar nummer eller rimlig poäng', () => {
    expect(parseTasting(page, 'https://www.munskankarna.se')).toEqual([
      { number: '11101', name: 'Château Påhittat 2022', vintage: '2022', score: 16.5, note: 'Mer än prisvärt', url: 'https://www.munskankarna.se/sv/vinlocus/provning-maj-2026/vin', rated_on: '2026-05-02', box: false },
      { number: '11202', name: 'Bubbel Exempel NV', vintage: 'NV', score: 15, note: null, url: 'https://www.munskankarna.se/sv/vinlocus/provning-maj-2026/vin', rated_on: '2026-05-02', box: false },
    ])
  })
  it('plockar provningarna ur översikten en gång var', () => {
    const link = (p: string) => `<a href="/sv/vinlocus/${p}">x</a>`
    expect(tastingPaths(link('nya-viner-maj-2026') + link('nya-viner-maj-2026') + link('druva') + link('?f=1'))).toEqual(['/sv/vinlocus/nya-viner-maj-2026'])
  })
})

it('Vinbetyget: nummer, namn och lista, ingen påhittad poäng', () => {
  const page = `<div id="a" class="topplista uk-grid"><h2 class="x">        <a class="el-link" href="/lista/1-exempel">Exempelvin | 119 kr </a></h2><div><a href="/lista/1-exempel">Nr 2345 <p>Gott</p></a></div></div>
    <div id="b" class="topplista uk-grid"><h2><a href="/lista/2-utan">Utan nummer | 99 kr</a></h2></div>`
  expect(parseToplist(page, 'https://vinbetyget.se', 'Vita viner', false)).toEqual([
    { number: '2345', name: 'Exempelvin', vintage: '', score: null, note: 'Vita viner', url: 'https://vinbetyget.se/lista/1-exempel', rated_on: null, box: false },
  ])
})

describe('artikelnumret', () => {
  const find = articleIndex([
    { number: '234501', short: '2345', name: 'Exempelvin Gården', volume: 750 },
    { number: '234502', short: '2345', name: 'Exempelvin Gården', volume: 375 },
    { number: '234508', short: '2345', name: 'Exempelvin Gården', volume: 3000 },
    { number: '777701', short: '7777', name: 'Annan Producent Barbaresco', volume: 750 },
    { number: '88881', short: '888', name: 'Krock Ett', volume: 750 },
    { number: '8888101', short: '88881', name: 'Krock Två', volume: 750 },
  ])
  const at = (number: string, name: string, box = false) => find({ number, name, box })
  it('kort nummer blir flaskan, eller boxen på en boxlista; helt nummer gäller som det står', () => {
    expect(at('2345', 'Exempelvin')).toBe('234501')
    expect(at('2345', 'Exempelvin', true)).toBe('234508')
    expect(at('234502', 'Exempelvin')).toBe('234502')
  })
  it('inget svar när numret är okänt, återanvänt för ett annat vin eller går att läsa på två sätt', () => {
    expect(at('9999', 'Exempelvin')).toBeNull()
    expect(at('7777', 'Mousserande Rosso')).toBeNull()
    expect(at('88881', 'Krock')).toBeNull()
  })
})

it('robots.txt: längsta regeln gäller, jokertecken och andra robotars grupper', () => {
  const robots = 'User-agent: *\nDisallow: /sv/vinlocus/*f=1*\nDisallow: /hemligt/ # kommentar\nAllow: /hemligt/ok\nDisallow: /slut$\n\nUser-agent: AnnanBot\nDisallow: /'
  expect(['/sv/vinlocus/maj-2026', '/hemligt/ok', '/slutet'].map((p) => robotsAllow(robots, p))).toEqual([true, true, true])
  expect(['/sv/vinlocus/?f=1', '/hemligt/x', '/slut'].map((p) => robotsAllow(robots, p))).toEqual([false, false, false])
})

it('årgången: ett gammalt betyg gäller aldrig tyst en ny årgång', () => {
  expect(vintageMatch('2022', 2022)).toBe('same')
  expect(vintageMatch('2021', 2022)).toBe('other')
  expect(vintageMatch('NV', null)).toBe('same')
  expect([vintageMatch('', 2022), vintageMatch('NV', 2022), vintageMatch('2022', null)]).toEqual(['unknown', 'unknown', 'unknown'])
})
