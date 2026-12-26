import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('양쪽 맞춤 글에는 글자를 묶는 설정이 없다 (묶으면 띄어쓰기가 벌어진다)', () => {
  const css = readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const justified = css.match(/[^{}]+\{[^}]*text-align: justify[^}]*\}/g) ?? []
  expect(justified.length).toBeGreaterThan(0)
  for (const rule of justified) expect(rule).not.toMatch(/keep-all|nowrap|text-wrap/)
  expect(readFileSync('src/ui/Read.tsx', 'utf8')).not.toMatch(/<span|nowrap|\\u2060|\\u00a0/)
})
