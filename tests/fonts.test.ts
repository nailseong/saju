import { FLAVORS } from '../src/menu'
import { expect, it } from 'vitest'
import made from '../src/fonts/chars.json'
// @ts-expect-error 타입 없는 스크립트
import { usedChars } from '../scripts/used-chars.mjs'

it('글꼴에 화면 글자가 모두 들어 있다. 실패하면 npm run gen:fonts', () => {
  // 나라 이름은 Node 버전마다 조금씩 달라서 검사에서 뺀다
  const now: { first: string; rest: string } = usedChars({ withCountries: false }), have = made.first + made.rest
  expect([...(now.first + now.rest)].filter((c) => !have.includes(c)).join('')).toBe('')
})

it('메뉴 이름은 첫 화면 글꼴에 다 들어 있다', () => {
  expect([...new Set(FLAVORS.map((f) => f.group + f.name + f.taste).join(''))].filter((c) => !made.first.includes(c)).join('')).toBe('')
})
