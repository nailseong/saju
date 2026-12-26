import { useEffect, useMemo, useRef, useState } from 'react'
import { loadBirth, parseBirth, readSaju, saveBirth, type BirthInput } from '../birth'
import { stemElement } from '../engine/saju'
import { ELEMENTS } from '../content'
import { Cup, Kettle } from './Cup'
import { Home } from './Home'
import { Crowd, Me, Year } from './Result'

const TABS = ['me', 'year', 'crowd'] as const
export type Tab = (typeof TABS)[number]
const tabFromHash = (): Tab | null => TABS.find((t) => location.hash === `#${t}`) ?? null

export function App() {
  const [birth, setBirth] = useState<BirthInput | null>(loadBirth)
  const [tab, setTab] = useState<Tab | null>(tabFromHash)
  const [pouring, setPouring] = useState(false)

  useEffect(() => {
    const sync = () => setTab(tabFromHash())
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => { scrollTo(0, 0) }, [tab, pouring])

  const reading = useMemo(() => {
    const p = birth && parseBirth(birth)
    return p?.ok ? readSaju(p.solar, p.time) : null
  }, [birth])

  if (pouring) {
    return <Pour onDone={() => { setPouring(false); setTab('me'); location.hash = 'me' }} />
  }
  if (!tab || !reading) {
    return (
      <Home
        saved={birth}
        onSubmit={(v) => { saveBirth(v); setBirth(v); setPouring(true) }}
        onForget={() => { saveBirth(null); setBirth(null) }}
      />
    )
  }

  const go = (t: Tab) => { location.hash = t }
  const names: Record<Tab, string> = { me: '나의 사주', year: `${reading.year} 운세`, crowd: '남들은?' }
  return (
    <div className={`page el-${ELEMENTS[stemElement(reading.traits.me)].key}`}>
      <header className="top">
        <a className="logo" href="#">한컵사주</a>
        <a className="again" href="#">다시 입력</a>
      </header>
      <main key={tab} className="result">
        {tab === 'me' && <Me r={reading} go={go} />}
        {tab === 'year' && <Year r={reading} go={go} />}
        {tab === 'crowd' && <Crowd r={reading} />}
      </main>
      <nav className="tabs" aria-label="결과 메뉴">
        {TABS.map((t) => (
          <a key={t} href={`#${t}`} aria-current={t === tab ? 'page' : undefined}>{names[t]}</a>
        ))}
      </nav>
    </div>
  )
}

function Pour({ onDone }: { onDone: () => void }) {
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
        <Cup stem={null} open size={190} />
      </span>
      <span className="pour-text" role="status">3분 말고 3초만요</span>
    </button>
  )
}
