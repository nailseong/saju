import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('../src/', import.meta.url)
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/ .*$/gm, '')
const unique = (s) => [...new Set(s)].filter((c) => c >= ' ').sort().join('')
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')

/** 화면 문구에 쓰인 글자(주석 제외). first는 메뉴와 생일 입력, rest는 나머지 화면과 나라 이름 */
export function usedChars({ withCountries = true } = {}) {
  const first = unique(ASCII + read('ui/Home.tsx') + read('ui/App.tsx') + read('flavors.ts').split('\n').filter((l) => l.includes('band:')).join(''))
  const names = new Intl.DisplayNames('ko', { type: 'region' })
  const countries = !withCountries ? '' : Object.keys(JSON.parse(read('data/places.json')).world).map((c) => names.of(c)).join('')
  const files = readdirSync(root, { recursive: true }).map(String).filter((f) => /\.tsx?$|places\.json$/.test(f))
  const all = unique(files.map(read).join('') + countries)
  return { first, rest: [...all].filter((c) => !first.includes(c)).join('') }
}
