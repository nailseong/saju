import { Body, Ecliptic, GeoVector, SunPosition, EclipticGeoMoon, MakeTime } from 'astronomy-engine'
import { expect, it } from 'vitest'
import { birthToUtc, placeOf } from '../src/engine/calendar'
import { anglesOf, mod } from '../src/engine/rise'
import { longitudeOf, skyOf } from '../src/engine/sky'

const BODY = [Body.Sun, Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto]
it('해, 달, 행성의 자리가 천문 계산과 0.25도 안에서 맞는다 (1930~2045)', () => {
  const worst = BODY.map(() => 0)
  for (let i = 0; i < 700; i++) {
    const t = -1262304000 + i * 5188321, at = MakeTime(new Date(t * 1000))
    BODY.forEach((b, p) => {
      const real = p === 0 ? SunPosition(at).elon : p === 1 ? EclipticGeoMoon(at).lon : Ecliptic(GeoVector(b, at, true)).elon
      worst[p] = Math.max(worst[p], Math.abs(mod(longitudeOf(p, t) - real + 180) - 180))
    })
  }
  expect(Math.max(...worst), worst.map((x) => x.toFixed(3)).join(' ')).toBeLessThan(0.25)
})
it('해 뜰 때는 상승점이 해와 겹치고, 남중할 때는 중천이 해와 겹친다', () => {
  const p = placeOf('KR/서울')
  // 서울 2024-03-20 해 뜨는 시각 06:35, 남중 12:39 무렵
  const at = (h: number, mi: number) => birthToUtc({ y: 2024, m: 3, d: 20 }, { h, mi })
  expect(Math.abs(mod(anglesOf(at(6, 38), p.lng, p.lat)[0] - longitudeOf(0, at(6, 38)) + 180) - 180)).toBeLessThan(2)
  expect(Math.abs(mod(anglesOf(at(12, 39), p.lng, p.lat)[1] - longitudeOf(0, at(12, 39)) + 180) - 180)).toBeLessThan(1)
})
it('집 번호는 1에서 12이고 원소 합이 맞는다', () => {
  const s = skyOf(birthToUtc({ y: 1998, m: 5, d: 7 }, { h: 14, mi: 45 }), placeOf('KR/전북/전주'), true)
  expect(s.sign.slice(0, 2)).toEqual([1, 5])
  expect(s.house.every((h) => h >= 1 && h <= 12)).toBe(true)
  expect(s.elements.reduce((a, b) => a + b, 0)).toBe(11)
})
