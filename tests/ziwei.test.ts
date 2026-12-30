import { describe, expect, it } from 'vitest'
import gold from './ziwei.gold.json'
import { boardOf } from '../src/engine/ziwei'

describe('자미두수', () => {
  // 널리 쓰는 공개 프로그램(iztro)이 낸 판 120장과 칸, 별, 사화, 대한 순서까지 같은지 본다
  it('기준 판 120장과 같다', () => {
    for (const [y, m, d, leap, h, g, life, body, ju, next, main, minor, hua] of gold as unknown as [number, number, number, number, number, 'm' | 'f', number, number, number, number, number[], number[], number[]][]) {
      const b = boardOf({ y, m, d, leap: !!leap }, h, g), at = `${y}-${m}-${d} ${h}`
      expect([b.life, b.body, b.ju, b.main, b.minor, b.hua], at).toEqual([life, body, ju, main, minor, hua])
      expect((b.decade![1].branch - b.decade![0].branch + 12) % 12, at).toBe((next + 12) % 12)
    }
  })
})
