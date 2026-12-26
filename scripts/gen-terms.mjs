// 월주를 가르는 12절기(소한~대설)의 UTC 시각(초)을 계산해 src/data/terms.json 으로 저장한다.
import { SearchSunLongitude } from 'astronomy-engine'
import { writeFileSync } from 'node:fs'

const START = 1919
const END = 2051
const at = []
for (let y = START; y <= END; y++) {
  for (let k = 0; k < 12; k++) {
    const lon = (285 + 30 * k) % 360 // k=0 소한, k=1 입춘, … k=11 대설
    const t = SearchSunLongitude(lon, new Date(Date.UTC(y, k, 1)), 20)
    if (!t) throw new Error(`no term ${y}/${k}`)
    at.push(Math.round(t.date.getTime() / 1000))
  }
}
writeFileSync(new URL('../src/data/terms.json', import.meta.url), JSON.stringify({ start: START, at }))
console.log(at.length, 'terms')
