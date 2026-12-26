import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { loadBirth, parseBirth, readSaju, saveBirth, type BirthInput } from '../birth'
import { ELEMENTS } from '../content'
import { todayInSeoul } from '../engine/calendar'
import { fortuneYear } from '../engine/fortune'
import { stemElement } from '../engine/saju'
import { FLAVORS, flavorOf, type Tab } from '../flavors'
import type { ShareCard } from '../share'
import { Cup, Kettle, ShareIcon } from './Cup'
import { Love, MatchView, Work, Worry } from './Extra'
import { BirthPage, Menu } from './Home'
import { Crowd, Me, Year } from './Result'

const VIEWS = { me: Me, year: Year, match: MatchView, love: Love, work: Work, worry: Worry, crowd: Crowd }

/** #love 는 결과, #input/love 는 생일 고치고 #love 로, 그 밖에는 메뉴 */
type Route = { tab: Tab | null; input: boolean }
function readRoute(): Route {
  const [head, back] = location.hash.slice(1).split('/')
  const find = (id: string | undefined) => FLAVORS.find((f) => f.id === id)?.id ?? null
  return head === 'input' ? { tab: find(back), input: true } : { tab: find(head), input: false }
}

export function App() {
  const [birth, setBirth] = useState<BirthInput | null>(loadBirth)
  const [route, setRoute] = useState<Route>(readRoute)
  const [pouring, setPouring] = useState<Tab | null>(null)
  const [card, setCard] = useState<ShareCard | null>(null)

  useEffect(() => {
    const sync = () => setRoute(readRoute())
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => { scrollTo(0, 0) }, [route, pouring])

  const reading = useMemo(() => {
    const p = birth && parseBirth(birth)
    return p?.ok ? readSaju(p.solar, p.time, undefined, birth!) : null
  }, [birth])
  const go = useCallback((tab: Tab) => { setRoute({ tab, input: false }); location.hash = tab }, [])

  if (pouring) return <Pour flavor={pouring} onDone={() => { setPouring(null); go(pouring) }} />
  if (!route.tab && !route.input) {
    return (
      <Menu
        saved={reading && birth}
        year={fortuneYear(todayInSeoul())}
        onPick={(t) => (reading ? setPouring(t) : go(t))}
        onForget={() => { saveBirth(null); setBirth(null) }}
      />
    )
  }
  const tab = route.tab ?? 'me'
  if (!reading || route.input) {
    return <BirthPage key={tab} saved={birth} flavor={tab} onSubmit={(v) => { saveBirth(v); setBirth(v); setPouring(tab) }} />
  }

  const View = VIEWS[tab]
  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[stemElement(reading.traits.me)].key}`} style={tint ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top">
        <a className="logo" href="#">한컵사주</a>
        <a className="again" href="#">다른 맛 고르기</a>
      </header>
      <main key={tab} className="result"><View r={reading} onShare={setCard} /></main>
      {card && <ShareBar card={card} />}
    </div>
  )
}

function ShareBar({ card }: { card: ShareCard }) {
  const [state, setState] = useState('')
  useEffect(() => {
    if (!state) return
    const id = setTimeout(() => setState(''), 2500)
    return () => clearTimeout(id)
  }, [state])
  const share = async () => {
    // 문구를 따로 넘기면 카톡에서 말풍선이 둘로 나뉜다. 링크만 보내고 문구는 미리보기 카드가 보여준다
    const url = new URL(`${import.meta.env.BASE_URL}s/${card.id}.html`, location.origin).href
    if (navigator.share) {
      try { await navigator.share({ url }) } catch { /* 공유 창을 닫은 경우 */ }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setState('링크를 복사했어요')
    } catch {
      setState('복사가 안 됐어요')
    }
  }
  return (
    <div className="sharebar">
      <button className="primary" onClick={share}><ShareIcon /><span role="status">{state || '친구에게 공유하기'}</span></button>
    </div>
  )
}

function Pour({ flavor, onDone }: { flavor: Tab; onDone: () => void }) {
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const quick = matchMedia('(prefers-reduced-motion: reduce)').matches
    const id = setTimeout(() => done.current(), quick ? 500 : 2600)
    return () => clearTimeout(id)
  }, [])
  return (
    <button className="page pour" onClick={() => done.current()} aria-label="건너뛰고 결과 보기">
      <span className="pour-scene">
        <span className="kettle"><Kettle /></span>
        <span className="stream" />
        <Cup flavor={flavor} open size={190} />
      </span>
      <span className="pour-text" role="status">3분 말고 3초만요</span>
    </button>
  )
}
