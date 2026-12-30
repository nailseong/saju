import type { Gender } from './daeun'
import { mod } from './rise'

/**
 * 자미두수. 음력 생년월일과 태어난 시로 열두 궁에 별을 놓는다. 전서파의 흔한 방식이다.
 * 윤달은 15일까지 그달, 16일부터 다음 달로 본다. 공개 프로그램 iztro와 4,000명을 견줘 확인했다(tests/ziwei.test.ts에는 그중 일부).
 * 자리는 모두 지지 번호(0=자 … 11=해)다.
 */
export const MAIN = ['자미', '천기', '태양', '무곡', '천동', '염정', '천부', '태음', '탐랑', '거문', '천상', '천량', '칠살', '파군']
export const MINOR = ['문창', '문곡', '좌보', '우필', '천괴', '천월', '녹존', '천마', '경양', '타라', '화성', '영성', '지공', '지겁', '홍란', '천희']
/** 명궁부터 지지를 거꾸로 돌며 놓는 열두 궁 */
export const PALACES = ['명궁', '형제궁', '부처궁', '자녀궁', '재백궁', '질액궁', '천이궁', '교우궁', '관록궁', '전택궁', '복덕궁', '부모궁']
export const HUA = ['화록', '화권', '화과', '화기']

/** 해의 천간마다 화록, 화권, 화과, 화기가 붙는 별. 14부터는 MINOR */
const HUA_OF = [[5, 13, 3, 2], [1, 11, 0, 7], [4, 1, 14, 5], [7, 4, 1, 9], [8, 7, 17, 1], [3, 8, 11, 15], [2, 3, 7, 4], [9, 2, 15, 14], [11, 0, 16, 3], [13, 9, 7, 8]]
/** 별이 그 자리에서 얼마나 밝은지. 0 어두움 … 6 가장 밝음 */
const LIGHT = '265545665545 604532604532 015655544210 564362564362 513226015226 236230236230 666464564564 665000113556 562360562360 516605516605 666044646044 656660650460 566562566562 654052654052'.split(' ')
/** 육십갑자 둘마다의 납음 오행 국. 2 물 3 나무 4 쇠 5 흙 6 불 */
const JU = [4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2, 4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2]

export type Board = {
  life: number; body: number; ju: number
  main: number[]; minor: number[] // 별마다 놓인 지지
  hua: number[] // 화록, 화권, 화과, 화기가 붙은 별
  yearB: number
  decade: { from: number; branch: number }[] | null // 대한. 세는 나이로 from부터 10년
}
export function boardOf(lunar: { y: number; m: number; d: number; leap: boolean }, hour: number, gender: Gender | ''): Board {
  const s = mod(lunar.y - 4, 10), b = mod(lunar.y - 4, 12)
  const month = lunar.m - 1 + (lunar.leap && lunar.d > 15 ? 1 : 0)
  const life = mod(2 + month - hour, 12), body = mod(2 + month + hour, 12)
  const stem = mod((s % 5) * 2 + 2 + mod(life - 2, 12), 10)
  const pair = Array.from({ length: 60 }, (_, i) => i).find((i) => i % 10 === stem && i % 12 === life)!
  const ju = JU[pair >> 1]
  const q = Math.ceil(lunar.d / ju), r = q * ju - lunar.d
  const z = mod(1 + q + (r % 2 ? -r : r), 12), f = mod(4 - z, 12)
  const main = [z, z - 1, z - 3, z - 4, z - 5, z - 8, f, f + 1, f + 2, f + 3, f + 4, f + 5, f + 6, f + 10].map((x) => mod(x, 12))
  const lok = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0][s], team = b % 4 // 0 신자진 1 사유축 2 인오술 3 해묘미
  const [gwe, wol] = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]][s]
  const minor = [
    10 - hour, 4 + hour, 4 + month, 10 - month, gwe, wol, lok, [2, 11, 8, 5][team], lok + 1, lok - 1,
    [2, 3, 1, 9][team] + hour, (team === 2 ? 3 : 10) + hour, 11 - hour, 11 + hour, 3 - b, 9 - b,
  ].map((x) => mod(x, 12))
  const way = gender && (s % 2 === 0) === (gender === 'm') ? 1 : -1
  return {
    life, body, ju, main, minor, hua: HUA_OF[s], yearB: b,
    decade: gender ? Array.from({ length: 12 }, (_, k) => ({ from: ju + k * 10, branch: mod(life + way * k, 12) })) : null,
  }
}
/** 궁 번호(PALACES) → 지지 */
export const branchOf = (x: Board, palace: number) => mod(x.life - palace, 12)
export const palaceAt = (x: Board, branch: number) => mod(x.life - branch, 12)
export const lightOf = (star: number, branch: number) => +LIGHT[star][branch]

export type Seat = { stars: number[]; borrowed: boolean; minor: number[]; hua: [number, number][]; branch: number }
/** 한 궁에 든 것. 주성이 없으면 마주 보는 궁의 별을 빌려 본다. hua는 [화 번호, 별] */
export function seatOf(x: Board, palace: number): Seat {
  const branch = branchOf(x, palace)
  const at = (b: number) => x.main.flatMap((p, i) => (p === b ? [i] : []))
  const own = at(branch), stars = own.length ? own : at(mod(branch + 6, 12))
  const minor = x.minor.flatMap((p, i) => (p === branch ? [i] : []))
  return { stars, borrowed: !own.length, minor, branch, hua: x.hua.flatMap((star, k): [number, number][] => ((star < 14 ? x.main[star] : x.minor[star - 14]) === branch ? [[k, star]] : [])) }
}
/** 그 해의 네 가지 변화가 내 판의 어느 궁에 떨어지나 */
export const yearHua = (x: Board, year: number) => HUA_OF[mod(year - 4, 10)].map((star) => palaceAt(x, star < 14 ? x.main[star] : x.minor[star - 14]))
/** 궁의 힘 35~98. 주성의 밝기에 도와주는 별과 방해하는 별을 더하고 뺀다 */
export function seatPower(x: Board, palace: number): number {
  const s = seatOf(x, palace)
  const light = s.stars.reduce((a, i) => a + lightOf(i, x.main[i]), 0) / s.stars.length
  const minor = s.minor.reduce((a, i) => a + (i < 8 ? 6 : i < 14 ? -6 : 2), 0), hua = s.hua.reduce((a, [k]) => a + [10, 7, 6, -9][k], 0)
  return Math.round(Math.max(35, Math.min(98, 46 + light * 5.5 + minor + hua - (s.borrowed ? 5 : 0))))
}
