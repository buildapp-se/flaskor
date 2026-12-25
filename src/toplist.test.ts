import { describe, expect, it } from 'vitest'
import type { TopRating, TopWine } from '../shared/ratings.ts'
import { inFilter, isOld, sortWines, toCheck } from './toplist.ts'

// Påhittade viner.
const rating = (r: Partial<TopRating>): TopRating => ({ source: 'munskankarna', vintage: '2022', score: 16, note: null, url: 'https://www.munskankarna.se/x', rated_on: null, match: 'same', ...r })
const wine = (number: string, w: Partial<TopWine>): TopWine => ({ number, name: number, producer: null, category: 'Rött vin', country: null, vintage: 2022, volume_ml: 750, price: 150, assortment: 'FS', image_url: null, ratings: [rating({})], ...w })
const numbers = (list: TopWine[]) => list.map((w) => w.number)

const best = wine('1', { price: 400, assortment: 'TSE', ratings: [rating({ score: 18 })] })
const good = wine('2', { price: 180 })
const listed = wine('3', { price: 99, category: 'Vitt vin', ratings: [rating({ source: 'vinbetyget', score: null, vintage: '', match: 'unknown' })] })
const old = wine('4', { price: 120, ratings: [rating({ score: 19, vintage: '2019', match: 'other' })] })
const all = [old, listed, good, best]

describe('topplistan i butiken', () => {
  it('högst betyg först, plats utan poäng efter, fel årgång sist även med högst poäng', () => {
    expect(numbers(sortWines(all, 'rating'))).toEqual(['1', '2', '3', '4'])
    expect(numbers(sortWines(all, 'price'))).toEqual(['3', '4', '2', '1'])
  })
  it('ett vin med gammal poäng men giltig topplisteplats räknas på platsen', () => {
    const both = wine('5', { ratings: [...old.ratings, ...listed.ratings] })
    expect(numbers(sortWines([old, both, good], 'rating'))).toEqual(['2', '5', '4'])
  })
  it('butikens lista styr: bara vinerna den för, högst betyg först, och aldrig det som redan har svar', () => {
    const { main, extra } = toCheck(all, {}, ['3', '1', '777'])
    expect(numbers(main)).toEqual(['1', '3'])
    expect(numbers(extra)).toEqual(['2', '4'])
    expect(numbers(toCheck(all, { '1': { number: '1', stock: 0, shelf: null }, '3': { number: '3', stock: null, shelf: null } }, ['3', '1']).main)).toEqual(['3'])
  })
  it('utanför listan kommer de senast provade först', () => {
    const may = wine('6', { ratings: [rating({ rated_on: '2026-05-01', score: 18 })] })
    const december = wine('7', { ratings: [rating({ rated_on: '2026-12-01', score: 15 })] })
    expect(numbers(toCheck([may, listed, december], {}, []).extra)).toEqual(['7', '6', '3'])
  })
  it('utan lista: allt, fast sortiment först', () => {
    expect(numbers(toCheck(all, {}, null).main)).toEqual(['2', '3', '4', '1'])
    expect(toCheck(all, {}, null).extra).toEqual([])
  })
  it('listan är gammal efter en vecka', () => {
    const now = Date.parse('2026-12-25T12:00:00Z')
    expect([isOld('2026-12-19T12:00:00Z', now), isOld('2026-12-18T11:00:00Z', now)]).toEqual([false, true])
  })
  it('pris från och med, till men inte med; okänt pris bara utan prisfilter', () => {
    const keep = (price: 'all' | 'low' | 'mid') => numbers(all.filter((w) => inFilter(w, { category: null, price })))
    expect(keep('low')).toEqual(['3'])
    expect(keep('mid')).toEqual(['4', '2'])
    expect(inFilter(wine('6', { price: null }), { category: null, price: 'low' })).toBe(false)
    expect(inFilter(wine('6', { price: null }), { category: 'Rött vin', price: 'all' })).toBe(true)
  })
})
