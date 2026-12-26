import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../src/', import.meta.url)
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '')
const unique = (s) => [...new Set(s)].filter((c) => c >= ' ').sort().join('')
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')

/** 별명과 최애 이름에 자주 쓰는 글자. 없으면 이름만 다른 글꼴로 보인다 */
const NAMES = '가강건경고곽광교구국권규균근금기길김나남노다단달담대도동두라란람랑래려련령로루류리린림마만명모목몽무문미민바박반방배백범벼별병보복본봄봉부비빈빛사산삼상새샘서석선설섭성세소솔송수숙순슬승시신아안애양언엄여연열엽영예오옥온완용우욱운웅원월위유육윤율은을음의이익인일임자장재전정제조종주준중지진차찬창채천철초최추충치탁태하한해허헌혁현형혜호홍화환황효후훈휘희둥뚱뽀쪼꼬까미냥멍곰돌콩콩팡핑퐁'

/** 화면 문구에 쓰인 글자(주석 제외). first는 메뉴와 생일 입력, rest는 나머지 화면과 나라 이름 */
export function usedChars({ withCountries = true } = {}) {
  const first = unique(ASCII + read('ui/Home.tsx') + read('ui/App.tsx') + read('menu.ts'))
  const names = new Intl.DisplayNames('ko', { type: 'region' })
  const countries = !withCountries ? '' : Object.keys(JSON.parse(read('data/places.json')).world).map((c) => names.of(c)).join('')
  const files = readdirSync(root, { recursive: true }).map(String).filter((f) => /\.tsx?$|places\.json$/.test(f))
  const all = unique(files.map(read).join('') + countries + NAMES)
  return { first, rest: [...all].filter((c) => !first.includes(c)).join('') }
}
