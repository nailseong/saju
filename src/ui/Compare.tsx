import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Shown } from '../show'
import { ANIMALS, STEM_TEXT } from '../content'
import { binOf, lensesOf, rankBy, shareBy, type At, type Lens, type Self } from '../engine/cohort'
import type { Tab } from '../flavors'
import { track } from '../log'
import { BRANCHES, type Chart, type Traits } from '../engine/saju'

const KINDS: Record<Lens, string> = { age: '같은 년생', animal: '같은 띠', hour: '같은 생시', nature: '같은 기운', all: '모두' }

export const selfOf = ({ chart, birthYear, guest }: Shown): Self =>
  ({ yearB: guest ? null : chart.year.b, dayS: chart.day.s, timed: guest ? guest.timed : !!chart.hour, hourB: chart.hour?.b ?? null, birthYear })

type Mark = { name: string; value: number }
export type Topic =
  /** 나와 같은 갈래가 100명 중 몇 명인지. what은 "나처럼 ___" 뒤에 붙는다. names가 있으면 막대로, 없으면 점 100개로 그린다 */
  | { type: 'share'; mine: number; size: number; light?: boolean; key: (c: Chart, t: Traits, at: At) => number; what: string; names?: string[]; more?: (share: number[]) => string }
  /** 점수로 줄 세웠을 때 몇 번째인지 */
  | { type: 'rank'; mark: Mark; score: (c: Chart, t: Traits) => number; title: (name: string, rank: number) => string; axis: [string, string]; more?: (lens: Lens) => string }

/** 카드가 화면에 반쯤 보이면 한 번 기록한다 */
export function useSeen<T extends HTMLElement = HTMLElement>(tab: Tab, name: 'compare_view' | 'recipe_view' | 'deep_view' | 'mix_view' = 'compare_view') {
  const box = useRef<T>(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); track(name, { tab }) } }, { threshold: 0.5 })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [tab, name])
  return box
}

/** 모든 결과 화면에 들어가는 비교 카드. id가 같으면 계산을 다시 하지 않는다 */
export function Compare({ tab, self, topic, id = tab, guest = false }: { guest?: boolean; tab: Tab; self: Self; topic: Topic; id?: string }) {
  const box = useSeen(tab)
  const lenses = lensesOf(self)
  const [lens, setLens] = useState<Lens>(lenses[0])
  const names: Record<Lens, string> = {
    age: `${String(self.birthYear).slice(2)}년생`,
    animal: self.yearB === null ? '' : `${ANIMALS[self.yearB]}띠`,
    hour: self.hourB === null ? '' : `${BRANCHES[self.hourB]}시생`,
    nature: STEM_TEXT[self.dayS]?.topping ?? '', all: '사람',
  }
  const body = useMemo((): { title: string; view: ReactNode; more?: string } => {
    const who = `${names[lens]} 100명`
    if (topic.type === 'rank') {
      const k = rankBy(lens, self, topic.mark.value, topic.score)
      return { title: topic.title(who, k.rank), view: <Histogram bins={k.histogram} mark={topic.mark} axis={topic.axis} />, more: topic.more?.(lens) }
    }
    const share = shareBy(lens, self, topic.size, topic.key, topic.light)
    const n = Math.round(share[topic.mine])
    return {
      title: n < 1 ? `${who} 중 ${guest ? '이 친구' : '나'} 같은 사람은 1명도 안 돼요` : `${who} 중 ${n}명이 ${guest ? '이\u00a0친구' : '나'}처럼 ${topic.what}`,
      view: topic.names ? <Bars share={share} names={topic.names} mine={topic.mine} /> : <Dots n={n} />,
      more: topic.more?.(share),
    }
  }, [lens, id, self.birthYear, self.dayS, self.yearB, self.hourB])

  return (
    <section ref={box} className="card peek">
      <p className="peek-title">남들은 어떨까?</p>
      {lenses.length > 1 && <div className="lenses" role="group" aria-label="비교할 사람들">
        {lenses.map((l) => <button key={l} aria-pressed={l === lens} onClick={() => { setLens(l); track('compare_lens', { tab, lens: l }) }}><span>{KINDS[l]}</span>{names[l]}</button>)}
      </div>}
      <h2>{body.title}</h2>
      {body.view}
      {body.more && <p className="more">{body.more}</p>}
    </section>
  )
}

export function Histogram({ bins, mark, axis, at = binOf(mark.value) }: { bins: number[]; mark: Mark; axis: [string, string]; at?: number }) {
  const top = Math.max(...bins)
  return (
    <div>
      <div className="hist" role="img" aria-label={`점수 분포. ${mark.name} ${Math.round(mark.value)}점`}>
        {bins.map((n, i) => (
          <span key={i} className={i === at ? 'mine' : ''}>
            {i === at && <em>{mark.name}</em>}
            <i style={{ height: `${Math.max(3, (n / top) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="axis" aria-hidden="true"><span>{axis[0]}</span><span>{axis[1]}</span></div>
    </div>
  )
}

function Bars({ share, names, mine }: { share: number[]; names: string[]; mine: number }) {
  const top = Math.max(...share)
  return (
    <div className="shares" style={{ gridTemplateColumns: `repeat(${names.length}, 1fr)` }} role="img" aria-label={names.map((e, i) => `${e} ${Math.round(share[i])}명`).join(', ')}>
      {names.map((e, i) => (
        <span key={e} className={i === mine ? 'mine' : ''}>
          <b>{Math.round(share[i])}</b><i style={{ height: `${Math.max(4, (share[i] / top) * 56)}px` }} />{e}
        </span>
      ))}
    </div>
  )
}

const Dots = ({ n }: { n: number }) => (
  <div className="dots" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</div>
)
