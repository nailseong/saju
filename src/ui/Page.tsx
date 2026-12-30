import { useState, type CSSProperties } from 'react'
import type { Reading } from '../birth'
import { ELEMENTS } from '../content'
import { stemElement } from '../engine/saju'
import { flavorOf, isPairing, type Tab } from '../menu'
import { track, useResultLog, type ShareKind } from '../log'
import { codeOf } from '../mix'
import { canShow, type Shown } from '../show'
import { ShareIcon } from './Cup'
import { Love, MatchView, Worry } from './Extra'
import { Me, Year, type Props, type Shared } from './Result'
import { NamePage, Stars, Ziwei } from './Mix'
import { RoomView } from './Room'
import { useSend } from './send'

const VIEWS = { me: Me, year: Year, stars: Stars, ziwei: Ziwei, name: NamePage, love: Love, confess: Worry, work: Worry, money: Worry, people: Worry, study: Worry, gloom: Worry }

/** 결과 화면. 첫 화면을 가볍게 하려고 App이 따로 받아 온다. guest는 친구가 보여준 결과 */
export function Page({ tab, arg, reading, guest }: { tab: Tab; arg: string; reading: Reading | null; guest: Shown | null }) {
  const [shared, setShared] = useState<Shared | null>(null)
  if (guest) return <Guest tab={tab} r={guest} mine={!!reading && codeOf(reading, tab) === arg.replace(/h$/, '')} />
  const pairing = isPairing(tab) ? tab : null
  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[reading ? stemElement(reading.traits.me) : 0].key}`} style={tint ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top">
        <a className="logo" href="#">한컵사주</a>
        <a className="again" href="#">다른 맛 고르기</a>
      </header>
      <main key={`${tab}/${arg}`} className="result">
        {pairing ? <MatchView kind={pairing} r={reading} arg={arg} onShare={setShared} /> : tab === 'room' ? reading && <RoomView r={reading} id={arg} onShare={setShared} /> : reading && <Result tab={tab} r={reading} onShare={setShared} />}
        <a className="secondary" href="#" onClick={() => track('again', { tab })}>다른 맛 먹기</a>
      </main>
      {shared && (shared.viewer ? <TryBar tab={tab} /> : <ShareBar tab={tab} {...shared} hash={reading && canShow(tab) ? codeOf(reading, tab) : shared.hash} />)}
    </div>
  )
}

function Result({ tab, ...rest }: Props) {
  const View = VIEWS[tab as keyof typeof VIEWS]
  useResultLog(tab, rest.r.guest ? 'reply' : 'self')
  return <View tab={tab} {...rest} />
}

const nothing = () => {}
/** 친구가 공유한 결과. mine이면 보낸 사람이 자기 링크를 열어본 것 */
function Guest({ tab, r, mine }: { tab: Tab; r: Props['r']; mine: boolean }) {
  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[stemElement(Math.max(0, r.traits.me))].key}`} style={tint ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top"><a className="logo" href="#">한컵사주</a><a className="again" href="#">다른 맛 고르기</a></header>
      <main className="result">
        <p className="guest">{mine ? '친구한테는 이렇게 보여요' : `친구의 ${tab === 'year' ? '신년운세' : tab === 'me' ? '사주' : `"${flavorOf(tab).name}"`} 결과예요`}</p>
        <Result tab={tab} r={r} onShare={nothing} />
      </main>
      <TryBar tab={tab} label={mine ? '내 화면으로 가기' : undefined} />
    </div>
  )
}

function ShareBar({ tab, card, label, hash }: Shared & { tab: Tab }) {
  const { state, send } = useSend(tab)
  const kind: ShareKind = tab === 'room' ? 'room' : canShow(tab) ? 'result' : hash.includes('.') ? 'pair' : 'ask'
  return (
    <div className="sharebar">
      <button className="primary" onClick={() => send(card, hash, kind)}><ShareIcon /><span role="status">{state || label}</span></button>
    </div>
  )
}

/** 남이 공유한 결과를 다 본 뒤의 다음 걸음 */
function TryBar({ tab, label = '나도 먹어보기' }: { tab: Tab; label?: string }) {
  return <div className="sharebar"><a className="primary" href={`#${tab}`} onClick={() => track('try', { tab })}>{label}</a></div>
}
