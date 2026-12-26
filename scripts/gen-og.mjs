// 공유 카드 그림(1200x600)을 public/og/ 에 만든다. macOS의 Chrome과 sips를 쓴다.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { Cup } = await vite.ssrLoadModule('/src/ui/Cup.tsx')
const TINT = ['#cfe9b9', '#ffc9b3', '#ffe193', '#dbe1ea', '#bcdcf5']
const cards = [
  ...Array.from({ length: 10 }, (_, s) => ({ id: `me-${s}`, bg: TINT[s >> 1], cups: [{ stem: s }] })),
  ...Object.entries({ year: '#ffe193', love: '#ffd3da', work: '#d9e2e0', worry: '#dcecb9', match: '#ffd9b0', crowd: '#cfe9b9' })
    .map(([id, bg]) => ({ id, bg, cups: [{ flavor: id }] })),
]
const cell = (c) => `<div class="c" style="background:${c.bg}">${c.cups.map((p) => renderToStaticMarkup(h(Cup, { ...p, size: 420, steam: true }))).join('')}<b>한컵사주</b></div>`
const font = resolve('node_modules/@fontsource/jua/files/jua-korean-400-normal.woff2')
const dir = mkdtempSync(join(tmpdir(), 'og-'))
writeFileSync(join(dir, 'sheet.html'), `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:J;src:url(file://${font})}
body{margin:0;width:1200px}.c{position:relative;width:1200px;height:600px;overflow:hidden;text-align:center;color:#33201a}.c svg{margin-top:66px}.c b{position:absolute;left:44px;top:34px;font:400 44px J}</style><div class="c"></div>${cards.map(cell).join('')}<div class="c"></div>`)
await vite.close()

const sheet = join(dir, 'sheet.png')
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--user-data-dir=${join(dir, 'chrome')}`, `--window-size=1200,${600 * (cards.length + 2)}`, '--hide-scrollbars',
  '--allow-file-access-from-files', '--force-device-scale-factor=1', `--screenshot=${sheet}`, `file://${dir}/sheet.html`,
], { stdio: 'ignore' })
for (let i = 0; i < 60 && !(existsSync(sheet) && statSync(sheet).size > 0); i++) await new Promise((r) => setTimeout(r, 500))
await new Promise((r) => setTimeout(r, 500))
chrome.kill()

mkdirSync('public/og', { recursive: true })
// sips는 맨 위와 맨 끝 자르기를 가운데 자르기로 처리해서 앞뒤에 빈 칸을 하나씩 둔다
cards.forEach((c, i) => execFileSync('sips', ['-c', '600', '1200', '--cropOffset', String((i + 1) * 600), '0', sheet, '--out', `public/og/${c.id}.png`], { stdio: 'ignore' }))
await new Promise((r) => setTimeout(r, 500))
rmSync(dir, { recursive: true, force: true })
console.log(cards.length, 'images')
process.exit(0)
