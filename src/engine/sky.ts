import { anglesOf, centuries, mod, signOf } from './rise'

/**
 * 서양 점성술. 태어난 순간 지구에서 본 해, 달, 행성의 황도 위치(그날의 춘분점 기준).
 * 행성은 JPL의 근사 궤도 요소(1800~2050), 달은 Meeus의 큰 항만 쓴다. 천문 라이브러리와 견줘 0.2도 안에서 맞는다(tests/sky.test.ts).
 * 집(하우스)은 상승궁이 든 별자리를 통째로 1번 집으로 보는 홀사인 방식이다. 시간을 모르면 태양 별자리를 1번 집으로 본다.
 */
export const PLANETS = ['해', '달', '수성', '금성', '화성', '목성', '토성', '천왕성', '해왕성', '명왕성']
const R = Math.PI / 180
const sin = (d: number) => Math.sin(d * R), cos = (d: number) => Math.cos(d * R)

// a, e, 기울기, 평균경도, 근일점경도, 승교점경도와 백 년마다의 변화
const ORBIT: Record<number, number[]> = {
  2: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  3: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  0: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  4: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  5: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  6: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  7: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  8: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  9: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
}
/** 해를 가운데 둔 자리(J2000 황도) */
function helio(p: number, T: number): [number, number] {
  const o = ORBIT[p], [a, e, i, L, w, n] = [0, 1, 2, 3, 4, 5].map((k) => o[k] + o[k + 6] * T)
  const M = mod(L - w)
  let E = M + (e / R) * sin(M)
  for (let k = 0; k < 6; k++) E += (M - (E - (e / R) * sin(E))) / (1 - e * cos(E))
  const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E), u = w - n
  const X = cos(u) * x - sin(u) * y, Y = (sin(u) * x + cos(u) * y) * cos(i)
  return [cos(n) * X - sin(n) * Y, sin(n) * X + cos(n) * Y]
}
// 달 경도의 주기항: [D, M, M', F, 크기(백만분의 1도)]
const MOON = [[0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548]]

/** 행성 p의 황도 경도(도) */
export function longitudeOf(p: number, utcSec: number): number {
  const T = centuries(utcSec + 60) // 1950~2050년의 역학시와 세계시 차이는 1분 남짓이다
  if (p === 1) {
    const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T
    return mod(218.3164477 + 481267.88123421 * T + MOON.reduce((s, [d, a, b, f, k]) => s + k * sin(d * D + a * M + b * m + f * F), 0) / 1e6)
  }
  const [ex, ey] = helio(0, T), [x, y] = p === 0 ? [0, 0] : helio(p, T)
  return mod(Math.atan2(y - ey, x - ex) / R + 1.396971 * T)
}

/** 두 행성이 이루는 각. 0 겹침, 60 도움, 90 부딪힘, 120 단짝, 180 마주 봄 */
export type Aspect = { a: number; b: number; angle: 0 | 60 | 90 | 120 | 180; gap: number }
export type Sky = {
  lon: number[]; sign: number[]; house: number[]; back: boolean[] // back이면 거꾸로 가는 것처럼 보이던 때(역행)
  asc: number | null; mc: number | null; first: number // first는 1번 집의 별자리
  moonSure: boolean; aspects: Aspect[]; elements: number[] // 불, 흙, 바람, 물
}
/** 해와 달은 둘로, 나머지 개인 행성은 하나로 센 원소 비중 */
const WEIGHT = [2, 2, 1, 1, 1, 1, 1]

export function skyOf(utcSec: number, place: { lng: number; lat: number }, timed: boolean): Sky {
  const lon = PLANETS.map((_, p) => longitudeOf(p, utcSec)), sign = lon.map(signOf)
  const [asc, mc] = timed ? anglesOf(utcSec, place.lng, place.lat) : [null, null]
  const first = asc === null ? sign[0] : signOf(asc)
  const aspects: Aspect[] = []
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 10; b++) {
    const d = Math.abs(mod(lon[a] - lon[b] + 180) - 180)
    for (const angle of [0, 60, 90, 120, 180] as const) {
      const gap = Math.abs(d - angle)
      if (gap <= (a < 2 ? 7 : 5) - (angle === 60 ? 2 : 0)) aspects.push({ a, b, angle, gap })
    }
  }
  const elements = [0, 0, 0, 0]
  WEIGHT.forEach((w, p) => (elements[sign[p] % 4] += w))
  if (asc !== null) elements[first % 4] += 2
  const day = 43200
  return {
    lon, sign, asc, mc, first, elements, house: sign.map((s) => mod(s - first, 12) + 1),
    back: lon.map((_, p) => p > 1 && mod(longitudeOf(p, utcSec + day) - longitudeOf(p, utcSec - day) + 180) < 180),
    moonSure: timed || signOf(longitudeOf(1, utcSec - day)) === signOf(longitudeOf(1, utcSec + day)),
    aspects: aspects.sort((x, y) => x.gap - y.gap),
  }
}
/** 제일 많은 원소. 같으면 해가 든 쪽, 그다음 달이 든 쪽 */
export function mainElement(elements: number[], sign: number[]): number {
  const top = Math.max(...elements)
  return [sign[0] % 4, sign[1] % 4, 0, 1, 2, 3].find((e) => elements[e] === top)!
}
