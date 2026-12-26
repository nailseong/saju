import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadBirth, parseBirth, readSaju, saveBirth, type BirthInput } from '../birth'
import { todayInSeoul } from '../engine/calendar'
import { fortuneYear } from '../engine/fortune'
import { decodePerson } from '../engine/match'
import { FLAVORS, isPairing, type Tab } from '../menu'
import { track } from '../log'
import { decodeShow } from '../show'
import { Cup, Kettle } from './Cup'
import { BirthPage, Menu } from './Home'

/** #love 는 결과, #match/<코드> 는 초대받은 궁합, #input/love 는 생일 고치고 #love 로, 그 밖에는 메뉴 */
type Route = { tab: Tab | null; input: boolean; arg: string; hot?: boolean }
function readRoute(): Route {
  const [head, rest = ''] = location.hash.slice(1).split('/')
  const find = (id: string) => FLAVORS.find((f) => f.id === id)?.id ?? null
  return head === 'input' ? { tab: find(rest), input: true, arg: '' } : { tab: find(head), input: false, arg: rest.includes('.') ? rest.replace(/h$/, '') : rest, hot: rest.includes('.') ? rest.endsWith('h') : undefined } // 궁합 결과 끝의 h는 매운맛으로 봤다는 표시
}

export function App() {
  const [birth, setBirth] = useState<BirthInput | null>(loadBirth)
  const [route, setRoute] = useState<Route>(readRoute)
  const [pouring, setPouring] = useState<{ tab: Tab; arg: string } | null>(null)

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
  const go = useCallback((tab: Tab, arg = '') => { setRoute({ tab, input: false, arg }); location.hash = arg ? `${tab}/${arg}` : tab }, [])

  if (pouring) return <Pour flavor={pouring.tab} onDone={() => { setPouring(null); go(pouring.tab, pouring.arg) }} />
  if (!route.tab && !route.input) {
    return (
      <Menu
        saved={reading && birth}
        year={fortuneYear(todayInSeoul())}
        onPick={(tab) => { track('pick', { tab }); reading ? setPouring({ tab, arg: '' }) : go(tab) }}
        onForget={() => { saveBirth(null); setBirth(null) }}
      />
    )
  }
  const tab = route.tab ?? 'me'
  const pairing = isPairing(tab) ? tab : null
  const codes = pairing ? route.arg.split('.').map(decodePerson).filter(Boolean).length : 0
  const guest = route.input ? null : decodeShow(tab, route.arg)
  // 결과를 받아 온 사람(코드 둘)은 생일 없이도 본다
  if (route.input || (!reading && !guest && codes < 2)) {
    return (
      <BirthPage
        key={tab} saved={birth} flavor={tab} invite={tab === 'room' && route.arg ? 'room' : codes === 1 && (pairing === 'match' || pairing === 'lover') ? pairing : undefined}
        onSubmit={(v) => { track('submit', { tab, timed: !v.unknownTime, gender: !!v.gender, lunar: v.lunar }); saveBirth(v); setBirth(v); setPouring({ tab, arg: route.arg }) }}
      />
    )
  }

  return <Loaded tab={tab} arg={route.arg} reading={reading} guest={guest} linkHot={guest ? guest.guest!.hot : route.hot} />
}

type PageView = typeof import('./Page').Page
let ready: PageView | null = null, coming: Promise<PageView> | null = null
/** 결과 화면을 미리 받는다. main.tsx가 첫 화면을 띄운 뒤 부른다 */
export const loadPage = () => (coming ??= import('./Page').then((m) => (ready = m.Page), (e) => { coming = null; throw e }))

function Loaded(p: Parameters<PageView>[0]) {
  const [View, setView] = useState<PageView | null>(() => ready)
  const [failed, setFailed] = useState(false)
  useEffect(() => { if (!View) loadPage().then((v) => setView(() => v), () => setFailed(true)) }, [])
  if (View) return <View key={`${p.tab}/${p.arg}`} {...p} />
  return (
    <div className="page">
      <main className="result">
        {failed && <><section className="intro"><h1>결과를 못 불러왔어요</h1><p>인터넷을 확인하고 다시 열어주세요.</p></section><button className="primary" onClick={() => location.reload()}>다시 열기</button></>}
      </main>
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
