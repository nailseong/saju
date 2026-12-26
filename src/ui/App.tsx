import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { loadBirth, parseBirth, readSaju, saveBirth, type BirthInput } from '../birth'
import { ELEMENTS } from '../content'
import { todayInSeoul } from '../engine/calendar'
import { fortuneYear } from '../engine/fortune'
import { stemElement } from '../engine/saju'
import { decodePerson } from '../engine/match'
import { FLAVORS, flavorOf, type Tab } from '../flavors'
import { newId, track, useResultLog, type ShareKind } from '../log'
import { Cup, Kettle, ShareIcon } from './Cup'
import { Love, MatchView, Worry } from './Extra'
import { BirthPage, Menu } from './Home'
import { Me, Year, type Props, type Shared } from './Result'

const VIEWS = { me: Me, year: Year, love: Love, confess: Worry, work: Worry, money: Worry, people: Worry, study: Worry, gloom: Worry }

/** #love 는 결과, #match/<코드> 는 초대받은 궁합, #input/love 는 생일 고치고 #love 로, 그 밖에는 메뉴 */
type Route = { tab: Tab | null; input: boolean; arg: string }
function readRoute(): Route {
  const [head, rest = ''] = location.hash.slice(1).split('/')
  const find = (id: string) => FLAVORS.find((f) => f.id === id)?.id ?? null
  return head === 'input' ? { tab: find(rest), input: true, arg: '' } : { tab: find(head), input: false, arg: rest }
}

export function App() {
  const [birth, setBirth] = useState<BirthInput | null>(loadBirth)
  const [route, setRoute] = useState<Route>(readRoute)
  const [pouring, setPouring] = useState<{ tab: Tab; arg: string } | null>(null)
  const [shared, setShared] = useState<Shared | null>(null)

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
  const pairing = tab === 'match' || tab === 'lover' ? tab : null
  const codes = pairing ? route.arg.split('.').map(decodePerson).filter(Boolean).length : 0
  // 결과를 받아 온 사람(코드 둘)은 생일 없이도 본다
  if (route.input || (!reading && codes < 2)) {
    return (
      <BirthPage
        key={tab} saved={birth} flavor={tab} invitedBy={codes === 1 ? (pairing === 'lover' ? '애인' : '친구') : undefined}
        onSubmit={(v) => { track('submit', { tab, timed: !v.unknownTime, gender: !!v.gender, lunar: v.lunar }); saveBirth(v); setBirth(v); setPouring({ tab, arg: route.arg }) }}
      />
    )
  }

  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[reading ? stemElement(reading.traits.me) : 0].key}`} style={tint ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top">
        <a className="logo" href="#">한컵사주</a>
        <a className="again" href="#">다른 맛 고르기</a>
      </header>
      <main key={`${tab}/${route.arg}`} className="result">
        {pairing ? <MatchView kind={pairing} r={reading} arg={route.arg} onShare={setShared} /> : reading && <Result tab={tab} r={reading} onShare={setShared} />}
        <a className="secondary" href="#" onClick={() => track('again', { tab })}>다른 맛 먹기</a>
      </main>
      {shared && <ShareBar tab={tab} {...shared} />}
    </div>
  )
}

function Result({ tab, ...rest }: Props) {
  const View = VIEWS[tab as keyof typeof VIEWS]
  useResultLog(tab, 'self')
  return <View tab={tab} {...rest} />
}

function ShareBar({ tab, card, label, hash }: Shared & { tab: Tab }) {
  const [state, setState] = useState('')
  useEffect(() => {
    if (!state) return
    const id = setTimeout(() => setState(''), 2500)
    return () => clearTimeout(id)
  }, [state])
  const share = async () => {
    // 문구를 따로 넘기면 카톡에서 말풍선이 둘로 나뉜다. 링크만 보내고 문구는 미리보기 카드가 보여준다
    // 끝의 꼬리표(ref)로 어느 공유에서 온 사람인지 안다
    const ref = newId()
    const kind: ShareKind = hash.includes('.') ? 'pair' : hash ? 'ask' : 'result'
    const info = { tab, kind, ref, how: 'share' in navigator ? 'sheet' : 'copy' } as const
    track('share_tap', info)
    const url = new URL(`${import.meta.env.BASE_URL}s/${card.id}.html#${hash}-${ref}`, location.origin).href
    if (navigator.share) {
      try { await navigator.share({ url }); track('share_done', info) } catch { /* 공유 창을 닫은 경우 */ }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      track('share_done', info)
      setState('링크를 복사했어요')
    } catch {
      setState('복사가 안 됐어요')
    }
  }
  return (
    <div className="sharebar">
      <button className="primary" onClick={share}><ShareIcon /><span role="status">{state || label}</span></button>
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
