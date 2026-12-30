// 공유 카드 그림(1200x600)을 public/og/ 에 만든다. macOS의 Chrome과 sips를 쓴다.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import { h } from 'preact'
import { renderToStaticMarkup } from 'preact-render-to-string'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { Cup } = await vite.ssrLoadModule('/src/ui/Cup.tsx')
const { StarCup } = await vite.ssrLoadModule('/src/ui/Art.tsx')
const { FLAVORS, comboOf } = await vite.ssrLoadModule('/src/flavors.ts')
const TINT = ['#cfe9b9', '#ffc9b3', '#ffe193', '#dbe1ea', '#bcdcf5']
const cards = [
  ...Array.from({ length: 10 }, (_, s) => ({ id: `me-${s}`, bg: TINT[s >> 1], cups: [{ stem: s }] })),
  ...FLAVORS.filter((f) => f.id !== 'me').map((f) => ({ id: f.id, bg: f.tint || '#ffe193', cups: [{ flavor: f.id }] })),
  ...Array.from({ length: 12 }, (_, sign) => ({ id: `sign-${sign}`, bg: ['#ffd0c0', '#ead9b4', '#fff0b8', '#c5e0f5'][sign % 4], cups: [{ sign }] })),
  ...Array.from({ length: 14 }, (_, mind) => ({ id: `mind-${mind}`, bg: '#ecd9f3', cups: [{ mind }] })),
  ...Array.from({ length: 100 }, (_, i) => [Math.floor(i / 10), i % 10]).filter(([a, b]) => a <= b).map(([a, b]) => ({ id: `pair-${a}-${b}`, bg: '#ffd9b0', pair: [a, b] })),
]
const only = process.argv.slice(2) // 예) npm run gen:og -- idol room
if (only.length) cards.splice(0, cards.length, ...cards.filter((c) => only.includes(c.id)))
const cup = (props) => renderToStaticMarkup(h('sign' in props || 'mind' in props ? StarCup : Cup, props))
const cell = (c) => `<div class="c" style="background:${c.bg}">${c.pair
  ? `<div class="sum">${cup({ stem: c.pair[0], size: 210 })}<i>+</i>${cup({ stem: c.pair[1], size: 210 })}<i>=</i>${cup({ pair: c.pair, size: 340, steam: true })}</div><h1>${comboOf(...c.pair)}</h1>`
  : c.cups.map((p) => cup({ ...p, size: 420, steam: true })).join('')}<b>한컵사주</b></div>`
const font = (set) => `url(file://${resolve(`node_modules/@fontsource/jua/files/jua-${set}-400-normal.woff2`)})`
const css = `@font-face{font-family:J;src:${font('korean')}}@font-face{font-family:L;src:${font('latin')}}
body{margin:0;width:1200px}.c{position:relative;width:1200px;height:600px;overflow:hidden;text-align:center;color:#33201a;font-family:L,J}.c>svg{margin-top:66px}
.c b{position:absolute;left:44px;top:34px;font-size:44px;font-weight:400}.sum{display:flex;justify-content:center;align-items:flex-end;gap:14px;padding-top:62px}.sum i{font-style:normal;font-size:72px;margin-bottom:80px}
h1{margin:14px 0 0;font-size:76px;line-height:1.2;font-weight:400}`
const dir = mkdtempSync(join(tmpdir(), 'og-'))
await vite.close()

// 크롬은 너무 긴 화면을 못 찍어서 20장씩 나눠 동시에 찍는다.
// sips는 맨 위와 맨 끝 자르기를 가운데 자르기로 처리해서 앞뒤에 빈 칸을 하나씩 둔다
async function shoot(list, n) {
  const html = join(dir, `${n}.html`), png = join(dir, `${n}.png`)
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="c"></div>${list.map(cell).join('')}<div class="c"></div>`)
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', `--user-data-dir=${join(dir, `chrome${n}`)}`, `--window-size=1200,${600 * (list.length + 2)}`, '--hide-scrollbars',
    '--allow-file-access-from-files', '--force-device-scale-factor=1', `--screenshot=${png}`, `file://${html}`,
  ], { stdio: 'ignore' })
  for (let i = 0; i < 60 && !(existsSync(png) && statSync(png).size > 0); i++) await new Promise((r) => setTimeout(r, 500))
  await new Promise((r) => setTimeout(r, 500))
  chrome.kill()
  list.forEach((c, i) => execFileSync('sips', ['-c', '600', '1200', '--cropOffset', String((i + 1) * 600), '0', png, '--out', `public/og/${c.id}.png`], { stdio: 'ignore' }))
}
mkdirSync('public/og', { recursive: true })
const chunks = []
for (let i = 0; i < cards.length; i += 20) chunks.push(cards.slice(i, i + 20))
await Promise.all(chunks.map(shoot))
await new Promise((r) => setTimeout(r, 500))
rmSync(dir, { recursive: true, force: true })
console.log(cards.length, 'images')
process.exit(0)
