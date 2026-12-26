import { useContext, useState, type CSSProperties } from 'react'
import type { Reading } from '../birth'
import { ELEMENTS } from '../content'
import { stemElement } from '../engine/saju'
import { flavorOf, isPairing, type Tab } from '../menu'
import { track, useResultLog, type ShareKind } from '../log'
import { canShow, encodeShow, type Shown } from '../show'
import { Chili, ShareIcon } from './Cup'
import { Hot, isHot, saveHot } from './heat'
import { Love, MatchView, Worry } from './Extra'
import { Me, Year, type Props, type Shared } from './Result'
import { RoomView } from './Room'
import { useSend } from './send'

const VIEWS = { me: Me, year: Year, love: Love, confess: Worry, work: Worry, money: Worry, people: Worry, study: Worry, gloom: Worry }

/** 결과 화면. 첫 화면을 가볍게 하려고 App이 따로 받아 온다. linkHot은 받은 링크의 맛, guest는 친구가 보여준 결과 */
export function Page(p: { tab: Tab; arg: string; reading: Reading | null; guest: Shown | null; linkHot?: boolean }) {
  const [hot, setHot] = useState(() => p.linkHot ?? isHot())
  const turn = (on: boolean) => { track('heat', { on, at: 'result' }); saveHot(on); setHot(on); scrollTo(0, 0) }
  return <Hot.Provider value={hot}><Body {...p} hot={hot} onHot={turn} /></Hot.Provider>
}

function Body({ tab, arg, reading, guest, hot, onHot }: Parameters<typeof Page>[0] & { hot: boolean; onHot: (on: boolean) => void }) {
  const [shared, setShared] = useState<Shared | null>(null)
  if (guest) return <Guest tab={tab} r={guest} mine={!!reading && [true, false].some((h) => encodeShow(reading, tab, h) === arg)} hot={hot} />
  const pairing = isPairing(tab) ? tab : null
  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[reading ? stemElement(reading.traits.me) : 0].key}${hot ? ' hot' : ''}`} style={tint && !hot ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top">
        <a className="logo" href="#">한컵사주{hot && <span className="hot-tag"><Chili />매운맛</span>}</a>
        <a className="again" href="#">다른 맛 고르기</a>
      </header>
      <main key={`${tab}/${arg}`} className="result">
        {pairing ? <MatchView kind={pairing} r={reading} arg={arg} onShare={setShared} /> : tab === 'room' ? reading && <RoomView r={reading} id={arg} onShare={setShared} /> : reading && <Result tab={tab} r={reading} onShare={setShared} />}
        {!shared?.viewer && <button className={`heat ${hot ? 'on' : ''}`} onClick={() => onHot(!hot)}><Chili /><span>{hot ? '순한맛으로 돌아가기' : '매운맛으로 다시 보기'}<small>{hot ? '많이 매웠죠?' : '각오하고 누르세요'}</small></span></button>}
        <a className="secondary" href="#" onClick={() => track('again', { tab })}>다른 맛 먹기</a>
      </main>
      {shared && (shared.viewer ? <TryBar tab={tab} hot={hot} /> : <ShareBar tab={tab} {...shared} hash={reading && canShow(tab) ? encodeShow(reading, tab, hot) : shared.hash.includes('.') && hot ? `${shared.hash}h` : shared.hash} />)}
    </div>
  )
}

function Result({ tab, ...rest }: Props) {
  const View = VIEWS[tab as keyof typeof VIEWS]
  useResultLog(tab, rest.r.guest ? 'reply' : 'self', useContext(Hot))
  return <View tab={tab} {...rest} />
}

const nothing = () => {}
/** 친구가 공유한 결과. mine이면 보낸 사람이 자기 링크를 열어본 것 */
function Guest({ tab, r, mine, hot }: { tab: Tab; r: Props['r']; mine: boolean; hot: boolean }) {
  const { tint } = flavorOf(tab)
  return (
    <div className={`page el-${ELEMENTS[stemElement(r.traits.me)].key}${hot ? ' hot' : ''}`} style={tint && !hot ? ({ '--tint': tint } as CSSProperties) : undefined}>
      <header className="top"><a className="logo" href="#">한컵사주{hot && <span className="hot-tag"><Chili />매운맛</span>}</a><a className="again" href="#">다른 맛 고르기</a></header>
      <main className="result">
        <p className="guest">{mine ? '친구한테는 이렇게 보여요' : `친구의 ${tab === 'year' ? '신년운세' : tab === 'me' ? '사주' : `"${flavorOf(tab).name}"`} 결과예요`}</p>
        <Result tab={tab} r={r} onShare={nothing} />
      </main>
      <TryBar tab={tab} hot={hot} label={mine ? '내 화면으로 가기' : undefined} />
    </div>
  )
}

function ShareBar({ tab, card, label, hash }: Shared & { tab: Tab }) {
  const { state, send } = useSend(tab, useContext(Hot))
  const kind: ShareKind = tab === 'room' ? 'room' : canShow(tab) ? 'result' : hash.includes('.') ? 'pair' : 'ask'
  return (
    <div className="sharebar">
      <button className="primary" onClick={() => send(card, hash, kind)}><ShareIcon /><span role="status">{state || label}</span></button>
    </div>
  )
}

/** 남이 공유한 결과를 다 본 뒤의 다음 걸음 */
function TryBar({ tab, hot, label = '나도 먹어보기' }: { tab: Tab; hot: boolean; label?: string }) {
  return <div className="sharebar"><a className="primary" href={`#${tab}`} onClick={() => { track('try', { tab }); if (hot) saveHot(true) }}>{label}</a></div>
}
