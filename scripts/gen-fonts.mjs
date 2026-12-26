// 화면에 나오는 글자만 담은 글꼴과 src/fonts/fonts.css를 만든다. 문구에 새 글자가 생기면 tests/fonts.test.ts가 다시 만들라고 알려준다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import subsetFont from 'subset-font'
import { usedChars } from './used-chars.mjs'

const chars = usedChars()
const from = (p) => readFileSync(new URL(`../node_modules/${p}`, import.meta.url))
const out = new URL('../src/fonts/', import.meta.url)
mkdirSync(out, { recursive: true })
const range = (s) => [...s].map((c) => `U+${c.codePointAt(0).toString(16)}`).join(',')
const korean = (s) => [...s].filter((c) => c >= '\u0080').join('')

const LATIN = [...chars.first].filter((c) => c < '\u0080').join('')
const FONTS = [
  // 이름, 글꼴, 굵기, 원본, 글자, 줄이는 옵션
  ...['first', 'rest'].map((k) => [`pretendard-${k}`, 'Pretendard Variable', '400 700', 'pretendard/dist/web/variable/woff2/PretendardVariable.woff2', chars[k], { variationAxes: { wght: { min: 400, max: 700 } } }]),
  ['jua-latin', 'Jua', '400', '@fontsource/jua/files/jua-latin-400-normal.woff2', LATIN, {}],
  ...['first', 'rest'].map((k) => [`jua-${k}`, 'Jua', '400', '@fontsource/jua/files/jua-korean-400-normal.woff2', korean(chars[k]), {}]),
]
let css = '/* scripts/gen-fonts.mjs가 만든 파일. 직접 고치지 않는다 */\n'
for (const [name, family, weight, src, text, options] of FONTS) {
  const font = await subsetFont(from(src), text, { targetFormat: 'woff2', ...options })
  writeFileSync(new URL(`${name}.woff2`, out), font)
  css += `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url('./${name}.woff2') format('woff2');unicode-range:${range(text)}}\n`
  console.log(name, `${Math.round(font.length / 1024)}KB`, `${[...text].length}자`)
}
writeFileSync(new URL('fonts.css', out), css)
writeFileSync(new URL('chars.json', out), JSON.stringify(chars))
