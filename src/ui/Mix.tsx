import type { CSSProperties, ReactNode } from 'react'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { dateOfDay, dayNoOf, placeOf, solarToLunar } from '../engine/calendar'
import { anglesOf, mod, signOf } from '../engine/rise'
import { PLANETS, longitudeOf, mainElement } from '../engine/sky'
import { HUA, MAIN, MINOR, PALACES, boardOf, palaceAt, seatOf, seatPower, yearHua, type Board } from '../engine/ziwei'
import { CYCLE, birthCards, birthSum, lifeNumber, mayaOf, oneDigit, rhythm, yearNumber } from '../engine/number'
import { brothsOf, guestCode, lookOf, lookWhy, mixOf, nameSay, numberSay, palaceOf, palaceSay, seatWhy, transitOf, verdict, type Mix, type MixTopic } from '../mix'
import type { Shown } from '../show'
import { shareName, shareStars, shareZiwei } from '../share'
import { FLOW_SAY, LIFE_NUMBER, MAYA, NAME_NUMBER, SOUND, STONE, TAROT, TOPIC_NAME, YEAR_NUMBER } from '../text/number'
import { ANGLE, ELEMENT4, ELEMENT4_SAY, HOUSE, JUPITER, MARS, MERCURY, MOON, PLANET_JOB, RISE, SATURN, SIGNS, SUN, VENUS } from '../text/stars'
import { BODY, FRIEND, HUA_SAY, LEARN, LIFE, MIND, MINOR_SAY, MONEY, MOVE, PALACE_JOB, SPOUSE, STAR, WORK, YEAR_SEAT, type Say } from '../text/ziwei'
import { StarCup, TarotCard } from './Art'
import { Compare, selfOf, useSeen } from './Compare'
import { Cup } from './Cup'
import { Read } from './Read'
import { useShare, type Props } from './Result'

/** 그림을 왼쪽에 두고 이름표, 제목을 오른쪽에, 글은 그 아래에 */
function Pic({ art, tag, say, why = '', children }: { art: ReactNode; tag: string; say: Say; why?: string; children?: ReactNode }) {
  return (
    <div className="pic">
      <div className="pic-head">{art}<div><p className="ask-line">{tag}</p><h3>{say[0]}</h3></div></div>
      <Read text={`${why} ${say[1]}`.trim()} />
      {children}
    </div>
  )
}
const Hint = ({ to, children, act = '넣기' }: { to: string; children: ReactNode; act?: string }) => <a className="card hint" href={to}><span>{children}</span><b>{act}</b></a>

/** 가로 막대. on은 눈에 띄게 */
function Meter({ rows, label }: { rows: { name: string; n: number; on?: boolean }[]; label: string }) {
  return (
    <div className="meter" role="img" aria-label={`${label}. ${rows.map((x) => `${x.name} ${x.n}점`).join(', ')}`}>
      {rows.map((x) => <div key={x.name} className={x.on ? 'on' : ''}><span>{x.name}</span><i><u style={{ width: `${x.n}%` }} /></i><b>{x.n}</b></div>)}
    </div>
  )
}

/** 자미두수 판에서 지금 보는 칸만 칠한 작은 그림 */
const CELL: [number, number][] = [[2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3]] // 지지마다 [가로, 세로]
function MiniBoard({ at }: { at: number }) {
  return (
    <svg width="60" height="60" viewBox="0 0 80 80" aria-hidden="true">
      {CELL.map(([x, y], b) => <rect key={b} x={x * 20 + 1.5} y={y * 20 + 1.5} width="17" height="17" rx="4" fill={b === at ? '#d93722' : '#e6d8bc'} />)}
    </svg>
  )
}

/** 고른 주제를 사주 말고 다른 방식으로 본 카드들 */
export function MixCards({ tab, r }: { tab: MixTopic; r: Shown }) {
  const m = mixOf(r)
  if (!m) return <section className="card lines"><h2>다른 국물로도 떠보면</h2><p className="note plain">자미두수, 별자리, 탄생 숫자, 이름으로 본 풀이는 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.</p></section>
  return tab === 'year' ? <YearMix r={r} m={m} /> : <TopicMix tab={tab} r={r} m={m} />
}
function Taste({ tab, r, m }: { tab: MixTopic; r: Shown; m: Mix }) {
  const list = brothsOf(r, m, tab), top = Math.max(...list.map((x) => x.score))
  return (
    <section className="card lines">
      <h2>{TOPIC_NAME[tab]}, 국물마다 맛보기</h2>
      <Meter label={TOPIC_NAME[tab]} rows={list.map((x) => ({ name: x.name, n: x.score, on: x.score === top }))} />
      <Read plain text={verdict(list, tab)} />
    </section>
  )
}
function TopicMix({ tab, r, m }: { tab: Exclude<MixTopic, 'year'>; r: Shown; m: Mix }) {
  const end = useSeen<HTMLDivElement>(tab, 'mix_view')
  const look = lookOf(m, tab), n = m.name
  return (
    <>
      <Taste tab={tab} r={r} m={m} />
      {m.board ? <PalaceCard b={m.board} palace={palaceOf(tab)} say={palaceSay(m.board, tab)} title="자미두수로 떠보면" />
        : <Hint to={`#input/${tab}`}>태어난 시간을 넣으면 자미두수로도 볼 수 있어요</Hint>}
      <section className="card lines">
        <h2>별자리로 떠보면</h2>
        <Pic art={<StarCup sign={look.sign} size={92} />} tag={`${look.name} · ${SIGNS[look.sign]}`} say={look.say} why={lookWhy(look, m)} />
        <AngleOf m={m} p={look.planet} />
        {m.sky.asc === null && look.house && <p className="note">태어난 시간을 몰라서 해가 든 별자리를 기준으로 집을 나눴어요.</p>}
      </section>
      <section className="card lines">
        <h2>숫자와 카드로 떠보면</h2>
        <div className="duet" ref={end}>
          <TarotCard n={m.cards[0]} name={TAROT[m.cards[0]].name} width={104} />
          <div>
            <p className="ask-line">탄생 숫자 {m.life}</p><p className="plain">{numberSay(m, tab)}</p>
            <p className="ask-line">탄생 카드 {TAROT[m.cards[0]].name}</p><p className="plain">{TAROT[m.cards[0]].say[0]}이에요.</p>
          </div>
        </div>
      </section>
      {n ? (
        <section className="card lines">
          <h2>이름으로 떠보면</h2>
          <NameTiles m={m} />
          <h3>{nameSay(r, n, tab)[0]}</h3>
          <Read text={nameSay(r, n, tab)[1]} />
        </section>
      ) : <Hint to={`#input/${tab}`}>이름을 넣으면 이름 소리로도 볼 수 있어요</Hint>}
    </>
  )
}
/** 그 행성이 다른 행성과 이루는 제일 가까운 각도 하나 */
function AngleOf({ m, p }: { m: Mix; p: number }) {
  const a = m.sky.aspects.find((x) => x.a === p || x.b === p)
  if (!a) return null
  const other = a.a === p ? a.b : a.a, g = ANGLE[a.angle]
  return <p className="side"><b className="tag">{g.name}</b>{PLANETS[p]}과 {PLANETS[other]}({PLANET_JOB[other]})이 {g.say}</p>
}
function PalaceCard({ b, palace, say, title }: { b: Board; palace: number; say: Say; title: string }) {
  const s = seatOf(b, palace)
  return (
    <section className="card lines">
      <h2>{title}</h2>
      <Pic art={<StarCup mind={s.stars[0]} size={92} />} tag={`${PALACES[palace]} · ${s.stars.map((i) => MAIN[i]).join(', ')}`} say={say} why={seatWhy(b, palace)} />
      <Extras s={s} />
      <div className="mini"><MiniBoard at={s.branch} /><p>열두 칸 가운데 {PALACE_JOB[palace]} 칸이에요. 여기 힘은 <b>{seatPower(b, palace)}점</b>이에요.</p></div>
    </section>
  )
}
/** 궁에 같이 든 작은 별과 네 가지 변화 */
function Extras({ s }: { s: ReturnType<typeof seatOf> }) {
  const small = s.minor.slice(0, 4)
  if (!small.length && !s.hua.length) return null
  return (
    <ul className="extras">
      {s.hua.map(([k, star]) => <li key={k}><b className={`tag hua${k}`}>{HUA[k]}</b><span>{HUA_SAY[k]}</span><small>{star < 14 ? MAIN[star] : MINOR[star - 14]}에 붙었어요</small></li>)}
      {small.map((i) => <li key={`m${i}`}><b className="tag">{MINOR[i]}</b><span>{MINOR_SAY[i]}</span></li>)}
    </ul>
  )
}

function YearMix({ r, m }: { r: Shown; m: Mix }) {
  const end = useSeen<HTMLElement>('year', 'mix_view')
  const { say } = r, t = transitOf(r, m), b = m.board, { solar } = r.birth!
  const n = yearNumber(solar, r.year), hua = b && yearHua(b, r.year), seat = b && palaceAt(b, mod(r.year - 4, 12))
  return (
    <>
      <Taste tab="year" r={r} m={m} />
      {b && seat !== null && hua ? (
        <section className="card lines">
          <h2>자미두수로 떠보면</h2>
          <Pic art={<StarCup mind={seatOf(b, seat).stars[0]} size={92} />} tag={`${r.year}년의 자리 · ${PALACES[seat]}`} say={[YEAR_SEAT[seat][0], say(YEAR_SEAT[seat][1])]} />
          <ul className="extras">
            {hua.map((p, k) => <li key={k}><b className={`tag hua${k}`}>{HUA[k]}</b><span><b>{PALACE_JOB[p]} 칸</b><br />{HUA_SAY[k]}</span></li>)}
          </ul>
        </section>
      ) : <Hint to="#input/year">태어난 시간을 넣으면 자미두수로도 볼 수 있어요</Hint>}
      <section className="card lines">
        <h2>별자리로 떠보면</h2>
        <Pic art={<StarCup sign={t.signs[0]} size={92} />} tag={`목성이 지나는 곳 · ${HOUSE[t.jupiter - 1]}`} say={['운이 넓어지는 곳', JUPITER[t.jupiter - 1]]} why={`${r.year}년 여름, 행운의 목성은 ${SIGNS[t.signs[0]]}를 지나요.`} />
        <Pic art={<StarCup sign={t.signs[1]} size={92} />} tag={`토성이 지나는 곳 · ${HOUSE[t.saturn - 1]}`} say={['단단해지는 곳', SATURN[t.saturn - 1]]} why={`숙제를 내주는 토성은 ${SIGNS[t.signs[1]]}를 지나요.`} />
      </section>
      <section className="card lines" ref={end}>
        <h2>숫자로 떠보면</h2>
        <Wheel at={n} />
        <h3>{say(YEAR_NUMBER[n - 1][0])}</h3>
        <Read text={`${r.year}년은 구 년짜리 바퀴에서 ${n}번째 해예요. ${say(YEAR_NUMBER[n - 1][1])}`} />
      </section>
    </>
  )
}
/** 구 년 바퀴 */
function Wheel({ at }: { at: number }) {
  return (
    <svg className="wheel" viewBox="0 0 240 200" role="img" aria-label={`아홉 해 가운데 ${at}번째`}>
      <circle cx="120" cy="100" r="74" fill="none" stroke="#e6d8bc" strokeWidth="10" />
      <circle cx="120" cy="100" r="74" fill="none" stroke="#d93722" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${((at - 1) / 9) * 465} 465`} transform="rotate(-90 120 100)" />
      {Array.from({ length: 9 }, (_, i) => {
        const a = ((i * 40 - 90) * Math.PI) / 180, on = i + 1 === at
        return <g key={i} transform={`translate(${120 + 74 * Math.cos(a)} ${100 + 74 * Math.sin(a)})`}><circle r={on ? 20 : 13} fill={on ? '#d93722' : i + 1 < at ? '#f5b9a8' : '#fff3d0'} stroke="#33201a" strokeWidth="3" /><text textAnchor="middle" y={on ? 8 : 5} fontSize={on ? 22 : 14} fill={on ? '#fff' : '#33201a'} className="jua">{i + 1}</text></g>
      })}
      <text x="120" y="96" textAnchor="middle" fontSize="15" fill="#6b5247">구 년 바퀴</text><text x="120" y="120" textAnchor="middle" fontSize="20" fill="#33201a" className="jua">{at}번째 해</text>
    </svg>
  )
}

/** 나의 사주 화면 맨 위. 방식마다 한 줄씩 */
export function MeMix({ r }: { r: Shown }) {
  const m = mixOf(r)
  if (!m) return null
  const s = m.board && seatOf(m.board, 0), sign = m.sky.sign
  const rows: [ReactNode, string, string, string][] = [
    [<Cup stem={r.traits.me} size={56} />, '사주', STEM_TEXT[r.traits.me].title[+r.traits.strong], ''],
    [<StarCup sign={sign[0]} size={56} />, `별자리 · ${SIGNS[sign[0]]}`, SUN[sign[0]][0], 'stars'],
    s ? [<StarCup mind={s.stars[0]} size={56} />, `자미두수 · ${STAR[s.stars[0]].nick}`, LIFE[s.stars[0]][0], 'ziwei'] : [<Cup flavor="ziwei" size={56} />, '자미두수', '태어난 시간을 넣으면 나와요', 'ziwei'],
    [<b className="big">{m.life}</b>, '탄생 숫자', LIFE_NUMBER[m.life][0], 'name'],
    [<TarotCard n={m.cards[0]} name={TAROT[m.cards[0]].name} width={36} />, `탄생 카드 · ${TAROT[m.cards[0]].name}`, TAROT[m.cards[0]].say[0], 'name'],
    [<Cup flavor="name" size={56} />, m.name ? `이름 · ${m.name.text}` : '이름', m.name ? NAME_NUMBER[m.name.number - 1] : '이름을 넣으면 나와요', m.name ? 'name' : 'input/me'],
  ]
  return (
    <section className="card lines">
      <h2>여섯 가지로 본 나</h2>
      <ul className="six">
        {rows.map(([art, tag, title, to]) => {
          const body = <><span className="art">{art}</span><span><small>{tag}</small><b>{title}</b></span></>
          return <li key={tag}>{to ? <a href={`#${to}`}>{body}<em>자세히</em></a> : <div>{body}</div>}</li>
        })}
      </ul>
    </section>
  )
}

const SHORT = ['해', '달', '수', '금', '화', '목', '토', '천', '왕', '명'], TINT4 = ['#ffd0c0', '#ead9b4', '#fff0b8', '#c5e0f5']
/** 태어난 순간의 하늘. 왼쪽이 동쪽 지평선이고 별자리는 시계 반대 방향으로 돈다 */
function SkyMap({ m }: { m: Mix }) {
  const { sky } = m, zero = sky.first * 30
  const at = (lon: number, rad: number) => { const a = ((180 + lon - zero) * Math.PI) / 180; return [160 + rad * Math.cos(a), 160 - rad * Math.sin(a)] }
  const order = sky.lon.map((lon, p) => ({ lon, p })).sort((a, b) => a.lon - b.lon), rad: number[] = []
  order.forEach((x, i) => { const near = i && x.lon - order[i - 1].lon < 13; rad[x.p] = near ? (rad[order[i - 1].p] <= 66 ? 104 : rad[order[i - 1].p] - 21) : 104 })
  return (
    <svg className="skymap" viewBox="0 0 320 320" role="img" aria-label={`태어난 순간의 하늘. ${PLANETS.map((n, p) => `${n} ${SIGNS[sky.sign[p]]}`).join(', ')}`}>
      {SIGNS.map((s, i) => {
        const [x1, y1] = at(i * 30, 156), [x2, y2] = at(i * 30 + 30, 156), [x3, y3] = at(i * 30 + 30, 122), [x4, y4] = at(i * 30, 122), [tx, ty] = at(i * 30 + 15, 139)
        return <g key={s}><path d={`M${x1} ${y1}A156 156 0 0 0 ${x2} ${y2}L${x3} ${y3}A122 122 0 0 1 ${x4} ${y4}z`} fill={TINT4[i % 4]} stroke="#33201a" strokeWidth="2" /><text x={tx} y={ty + 5} textAnchor="middle" fontSize={s.length > 4 ? 11 : 13} fontWeight="600" fill="#33201a">{s.replace('자리', '')}</text></g>
      })}
      <circle cx="160" cy="160" r="122" fill="#2f3763" />
      {[[80, 110], [230, 96], [120, 236], [215, 215], [160, 78], [96, 178], [236, 160]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2.2} fill="#ffe9a8" />)}
      {sky.aspects.slice(0, 7).map((a) => { const [x1, y1] = at(sky.lon[a.a], rad[a.a]), [x2, y2] = at(sky.lon[a.b], rad[a.b]); return <path key={`${a.a}${a.b}`} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={a.angle === 90 || a.angle === 180 ? '#ff9b86' : '#9fe0b4'} strokeWidth="2" opacity=".75" /> })}
      {order.map(({ lon, p }) => { const [x, y] = at(lon, rad[p]); return <g key={p}><circle cx={x} cy={y} r={p < 2 ? 13 : 10.5} fill={['#ffc93c', '#fff3d0', '#cbd5e1', '#ffb3c4', '#ff8a6b', '#f2c48a', '#d8c08a', '#a5e0e0', '#a9b9f5', '#c9a9d9'][p]} stroke="#33201a" strokeWidth="2" /><text x={x} y={y + 4.500} textAnchor="middle" fontSize={p < 2 ? 13 : 11.500} fontWeight="700" fill="#33201a">{SHORT[p]}</text></g> })}
      {sky.asc !== null && (() => { const [x1, y1] = at(sky.asc, 122), [x2, y2] = at(sky.asc, 158); return <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#d93722" strokeWidth="5" strokeLinecap="round" /> })()}
    </svg>
  )
}
const LAST = Date.UTC(2019, 11, 31) / 86400000
const daySky = new Map<number, number[]>()
/** 비교용. 그날 정오 무렵의 개인 행성 별자리 */
const signsOn = (day: number) => {
  let s = daySky.get(day)
  if (!s && day <= LAST + 4000) daySky.set(day, (s = [0, 1, 2, 3, 4, 5, 6].map((p) => signOf(longitudeOf(p, day * 86400 + 10800)))))
  return s!
}
const SEOUL = placeOf('')
function elementOn(day: number, hour: number | null) {
  const s = signsOn(day), e = [0, 0, 0, 0]
  s.forEach((x, p) => (e[x % 4] += p < 2 ? 2 : 1))
  if (hour !== null) e[signOf(anglesOf(day * 86400 + hour * 7200 - 30600, SEOUL.lng, SEOUL.lat)[0]) % 4] += 2
  return mainElement(e, s)
}

export function Stars({ r, onShare }: Props) {
  const m = mixOf(r), sun = m ? m.sky.sign[0] : guestCode(r)[0], moon = m ? m.sky.sign[1] : guestCode(r)[1]
  useShare(onShare, shareStars(sun))
  const sky = m?.sky, main = sky && mainElement(sky.elements, sky.sign), t = m && transitOf(r, m), all = sky ? sky.elements.reduce((a, b) => a + b, 0) : 1
  return (
    <>
      <section className="intro"><StarCup sign={sun} size={176} steam label={SIGNS[sun]} /><p>{SIGNS[sun]}</p><h1>{SUN[sun][0]}</h1></section>
      <section className="card lines">
        <h2>제일 큰 별 {m?.sky.asc != null ? '셋' : '둘'}</h2>
        <Pic art={<StarCup sign={sun} size={92} />} tag={`해 · ${SIGNS[sun]}`} say={SUN[sun]} why={`태어난 날 해는 ${SIGNS[sun]}에 있었어요. 해는 살아가는 방식을 보여줘요.`} />
        <Pic art={<StarCup sign={moon} size={92} />} tag={`달 · ${SIGNS[moon]}`} say={MOON[moon]} why={`달은 ${SIGNS[moon]}에 있었어요. 달은 혼자 있을 때의 속마음이에요.`} />
        {sky && !sky.moonSure && <p className="note">이날은 달이 별자리를 옮긴 날이라, 태어난 시간을 넣으면 달라질 수 있어요.</p>}
        {sky?.asc != null && <Pic art={<StarCup sign={sky.first} size={92} />} tag={`상승궁 · ${SIGNS[sky.first]}`} say={RISE[sky.first]} why={`태어난 순간 동쪽 하늘에 ${josa(SIGNS[sky.first], '이/가')} 떠오르고 있었어요. 남들이 보는 첫인상이에요.`} />}
      </section>
      {sky && m && t && main !== undefined ? (
        <>
          {sky.asc === null && <Hint to="#input/stars">태어난 시간을 넣으면 첫인상과 열두 집까지 볼 수 있어요</Hint>}
          <section className="card lines">
            <h2>태어난 순간의 하늘</h2>
            <SkyMap m={m} />
            <p className="note">{sky.asc === null ? '시간을 몰라서 낮 열두 시 하늘로 그렸어요.' : '왼쪽 빨간 선이 그때의 동쪽 지평선이에요.'} 초록 선은 서로 돕는 별, 분홍 선은 부딪히는 별이에요.</p>
            <h3>별마다 맡은 일</h3>
            <table className="orbit"><tbody>{PLANETS.map((n, p) => <tr key={n}><th scope="row">{n}<small>{PLANET_JOB[p]}</small></th><td>{SIGNS[sky.sign[p]]}{sky.back[p] && <small>거꾸로 가던 때</small>}</td>{sky.asc !== null && <td><small>{HOUSE[sky.house[p] - 1]}</small></td>}</tr>)}</tbody></table>
          </section>
          <section className="card lines">
            <h2>불, 흙, 바람, 물</h2>
            <Meter label="원소 비중" rows={ELEMENT4.map((n, i) => ({ name: n, n: Math.round((sky.elements[i] / all) * 100), on: i === main }))} />
            <Read text={ELEMENT4_SAY[main]} />
          </section>
          <section className="card lines">
            <h2>사랑, 행동, 생각</h2>
            <Pic art={<StarCup sign={sky.sign[3]} size={92} />} tag={`금성 · ${SIGNS[sky.sign[3]]}`} say={VENUS[sky.sign[3]]} />
            <Pic art={<StarCup sign={sky.sign[4]} size={92} />} tag={`화성 · ${SIGNS[sky.sign[4]]}`} say={MARS[sky.sign[4]]} />
            <Pic art={<StarCup sign={sky.sign[2]} size={92} />} tag={`수성 · ${SIGNS[sky.sign[2]]}`} say={MERCURY[sky.sign[2]]} />
          </section>
          {sky.aspects.length > 0 && <section className="card lines">
            <h2>별들끼리의 사이</h2>
            <ul className="extras">{sky.aspects.slice(0, 6).map((a) => <li key={`${a.a}-${a.b}`}><b className={`tag ${a.angle === 90 || a.angle === 180 ? 'hot' : 'cool'}`}>{ANGLE[a.angle].name}</b><span><b>{josa(PLANETS[a.a], '과/와')} {PLANETS[a.b]}</b><br />{josa(PLANET_JOB[a.a], '과/와')} {josa(PLANET_JOB[a.b], '이/가')} {ANGLE[a.angle].say}.</span></li>)}</ul>
          </section>}
          <section className="card lines">
            <h2>{r.year}년의 별</h2>
            <Read text={r.say(`행운의 목성이 ${josa(HOUSE[t.jupiter - 1], '을/를')} 맡은 집을 지나요. ${JUPITER[t.jupiter - 1]}`)} />
            <h2>{r.year}년의 숙제</h2>
            <Read text={r.say(`토성은 ${josa(HOUSE[t.saturn - 1], '을/를')} 맡은 집을 지나요. ${SATURN[t.saturn - 1]}`)} />
          </section>
        </>
      ) : <Hidden what="태어난 순간의 하늘 그림과 행성 열 개" />}
      <Compare tab="stars" guest={!!r.guest} self={selfOf(r)} topic={m && main !== undefined
        ? { type: 'share', light: true, size: 4, mine: main, key: (_c, _t, at) => elementOn(at.day, at.hour), what: `${josa(ELEMENT4[main], '이/가')} 제일 많아요`, names: ELEMENT4 }
        : { type: 'share', light: true, size: 12, mine: moon, key: (_c, _t, at) => signsOn(at.day)[1], what: `달이 ${SIGNS[moon]}에 있어요` }} />
    </>
  )
}
const Hidden = ({ what }: { what: string }) => <section className="card lines"><h2>국물 아래 더 있어요</h2><p className="note plain">{josa(what, '은/는')} 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.</p></section>

/** 열두 칸 판 */
function BoardMap({ b }: { b: Board }) {
  return (
    <div className="board" role="img" aria-label={PALACES.map((n, p) => `${n} ${seatOf(b, p).borrowed ? '비어 있음' : seatOf(b, p).stars.map((i) => MAIN[i]).join(' ')}`).join(', ')}>
      {CELL.map(([x, y], branch) => {
        const p = palaceAt(b, branch), s = seatOf(b, p)
        return (
          <div key={branch} className={p === 0 ? 'life' : branch === b.body ? 'body' : ''} style={{ gridColumn: x + 1, gridRow: y + 1 } as CSSProperties}>
            <small>{PALACES[p]}</small>
            {s.borrowed ? <i>비어 있음</i> : s.stars.map((i) => <b key={i}>{MAIN[i]}</b>)}
            {s.hua.length > 0 && <em>{s.hua.map(([k]) => HUA[k][1]).join(' ')}</em>}
          </div>
        )
      })}
      <div className="center"><StarCup mind={seatOf(b, 0).stars[0]} size={84} /></div>
    </div>
  )
}
const GUK: Record<number, string> = { 2: '물', 3: '나무', 4: '쇠', 5: '흙', 6: '불' }
const DEEP: [number, Say[], string][] = [[2, SPOUSE, '연애'], [4, MONEY, '돈'], [8, WORK, '일'], [7, FRIEND, '사람'], [6, MOVE, '바깥'], [10, MIND, '마음'], [11, LEARN, '배움']]
const lunarOn = new Map<number, ReturnType<typeof solarToLunar>>()

export function Ziwei({ r, onShare }: Props) {
  const m = mixOf(r), b = m?.board ?? null, code = guestCode(r)
  const star = b ? seatOf(b, 0).stars[0] : r.guest ? code[0] : null
  useShare(onShare, star === null ? null : shareZiwei(star))
  if (star === null) return (
    <>
      <section className="intro"><Cup flavor="ziwei" size={176} steam /><h1>자미두수는 태어난 시간이 있어야 끓어요</h1><p>시간에 따라 별 열네 개가 앉는 칸이 전부 달라져요.</p></section>
      <Hint to="#input/ziwei">부모님께 태어난 시간을 여쭤보고 오세요</Hint>
      <Compare tab="ziwei" self={selfOf(r)} topic={{ type: 'share', light: true, size: 9, mine: m!.digit - 1, key: (_c, _t, at) => oneDigit(lifeNumber(birthSum(dateOfDay(at.day)))) - 1, what: `탄생 숫자가 ${m!.digit}이에요`, names: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] }} />
    </>
  )
  const age = b && r.today.y - r.birth!.solar.y + 1
  const now = b?.decade && age !== null ? b.decade.findIndex((d) => age >= d.from && age < d.from + 10) : -1
  const dec = b?.decade?.[now], decPalace = b && dec ? palaceAt(b, dec.branch) : 0
  const bodyAt = b ? palaceAt(b, b.body) : 0, yearAt = b ? palaceAt(b, mod(r.year - 4, 12)) : 0
  const powers = b ? PALACES.map((_, p) => seatPower(b, p)) : [], best = Math.max(...powers), low = Math.min(...powers)
  return (
    <>
      <section className="intro"><StarCup mind={star} size={176} steam label={MAIN[star]} /><p>{MAIN[star]} · {STAR[star].nick}</p><h1>{LIFE[star][0]}</h1></section>
      <section className="card lines">
        <h2>타고난 별</h2>
        <Read text={`${b ? seatWhy(b, 0) : `${josa(MAIN[star], '이/가')} ${code[2] ? '맞은편에서 비추고' : '타고난 자리에 앉아'} 있어요. ${josa(MAIN[star], '은/는')} ${STAR[star].is}.`} ${LIFE[star][1]}`} />
        {b && seatOf(b, 0).stars[1] !== undefined && <><h2>같이 앉은 별 <b className="tag">{MAIN[seatOf(b, 0).stars[1]]}</b></h2><Read text={LIFE[seatOf(b, 0).stars[1]][1]} /></>}
        {b && <Extras s={seatOf(b, 0)} />}
      </section>
      {b ? (
        <>
          <section className="card lines">
            <h2>열두 칸 도시락</h2>
            <BoardMap b={b} />
            <p className="note">음력 생일과 태어난 시로 별을 놓았어요. {GUK[b.ju]} 기운의 판이에요. 빨간 칸이 타고난 자리, 노란 칸이 서른 이후 힘이 실리는 자리예요.</p>
          </section>
          <section className="card lines">
            <h2>어느 칸이 제일 든든할까</h2>
            <Meter label="열두 칸의 힘" rows={PALACE_JOB.map((n, p) => ({ name: n, n: powers[p], on: powers[p] === best }))} />
            <Read plain text={`${PALACE_JOB[powers.indexOf(best)]} 칸이 ${best}점으로 제일 든든해요. *힘들 때 여기로 돌아오면 풀려요*. ${PALACE_JOB[powers.indexOf(low)]} 칸은 ${low}점이라 욕심내기보다 천천히 채우면 돼요.`} />
          </section>
          <section className="card lines">
            <h2>칸마다 떠보면</h2>
            {DEEP.map(([p, text, tag]) => { const s = seatOf(b, p); return <Pic key={p} art={<StarCup mind={s.stars[0]} size={80} />} tag={`${tag} · ${PALACES[p]} · ${s.stars.map((i) => MAIN[i]).join(', ')}`} say={text[s.stars[0]]} /> })}
          </section>
          <section className="card lines">
            <h2>태어날 때 받은 양념 넷</h2>
            <ul className="extras">{b.hua.map((x, k) => { const p = palaceAt(b, x < 14 ? b.main[x] : b.minor[x - 14]); return <li key={k}><b className={`tag hua${k}`}>{HUA[k]}</b><span><b>{PALACE_JOB[p]} 칸</b><br />{HUA_SAY[k]}</span></li> })}</ul>
            <h2>서른 이후의 자리 <b className="tag">{PALACES[bodyAt]}</b></h2>
            <Read text={BODY[bodyAt]} />
          </section>
          <section className="card lines">
            {dec && b.decade ? <>
              <h2>지금의 10년 <b className="tag">{dec.from}~{dec.from + 9}살</b></h2>
              <div className="decades" aria-hidden="true">{b.decade.slice(0, 9).map((d, i) => <span key={d.from} className={i === now ? 'on' : ''}><i style={{ height: `${powers[palaceAt(b, d.branch)] * 0.6}px` }} />{d.from}</span>)}</div>
              <Read text={`세는나이로 ${dec.from}살부터 ${dec.from + 9}살까지는 ${PALACES[decPalace]}에서 살아요. ${josa(PALACE_JOB[decPalace], '이/가')} 삶의 한가운데 오는 때예요. *이 칸의 힘은 ${powers[decPalace]}점이에요*. ${powers[decPalace] >= 70 ? '밀어붙여도 되는 십 년이니 미루던 일을 꺼내세요.' : powers[decPalace] >= 55 ? '애쓴 만큼 돌아오는 십 년이니 꾸준함이 답이에요.' : '욕심을 줄이면 오히려 단단해지는 십 년이에요.'}`} />
            </> : <><h2>지금의 10년</h2><p className="note plain">{b.decade ? '첫 십 년이 아직 시작되지 않았어요.' : '성별을 넣으면 십 년마다 어느 칸에서 사는지 나와요.'}</p></>}
            <h2>{r.year}년의 자리 <b className="tag">{PALACES[yearAt]}</b></h2>
            <Read text={r.say(YEAR_SEAT[yearAt][1])} />
          </section>
        </>
      ) : <Hidden what="열두 칸 판과 십 년마다의 흐름" />}
      <Compare tab="ziwei" guest={!!r.guest} self={selfOf(r)} topic={{
        type: 'share', light: true, size: 14, mine: star, what: `${josa(MAIN[star], '을/를')} 타고났어요`,
        key: (_c, _t, at) => {
          let l = lunarOn.get(at.day)
          if (!l) lunarOn.set(at.day, (l = solarToLunar(dateOfDay(at.day))))
          return seatOf(boardOf(l, at.hour ?? mod(at.day, 12), ''), 0).stars[0]
        },
        more: (s) => `제일 흔한 별은 ${MAIN[s.indexOf(Math.max(...s))]}, 제일 드문 별은 ${MAIN[s.indexOf(Math.min(...s))]}예요.`.replace(/([가-힣])예요\.$/, (_, c: string) => `${josa(c, '이에요/예요')}.`),
      }} />
    </>
  )
}

function NameTiles({ m }: { m: Mix }) {
  const n = m.name!
  return (
    <div className="tiles" role="img" aria-label={[...n.text].map((c, i) => `${c} ${ELEMENTS[n.elements[i]].name}`).join(', ')}>
      {[...n.text].map((c, i) => <span key={i} className={`el-${ELEMENTS[n.elements[i]].key}`}>{i > 0 && <em className={n.flow[i - 1]}>{{ help: '→', same: '=', clash: '×' }[n.flow[i - 1]]}</em>}<b>{c}</b><small>{ELEMENTS[n.elements[i]].name} · {n.strokes[i]}획</small></span>)}
    </div>
  )
}
/** 오늘을 가운데 둔 스무하루의 물결 */
function Rhythm({ days }: { days: number }) {
  const C = ['#ee5a3d', '#3f86d1', '#4c9f4f']
  const line = (k: number) => Array.from({ length: 43 }, (_, i) => `${i ? 'L' : 'M'}${(i / 42) * 300 + 10} ${70 - rhythm(days - 10.5 + i / 2, k) * 50}`).join('')
  return (
    <svg className="rhythm" viewBox="0 0 320 150" role="img" aria-label={`오늘 몸 ${pct(days, 0)}, 마음 ${pct(days, 1)}, 머리 ${pct(days, 2)}`}>
      <path d="M10 70h300" stroke="#e6d8bc" strokeWidth="2" /><path d="M160 12v116" stroke="#33201a" strokeWidth="2" strokeDasharray="4 5" />
      {C.map((c, k) => <g key={k}><path d={line(k)} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" /><circle cx="160" cy={70 - rhythm(days, k) * 50} r="7" fill={c} stroke="#fffdf5" strokeWidth="3" /></g>)}
      <text x="160" y="146" textAnchor="middle" fontSize="13" fill="#33201a">오늘</text><text x="10" y="146" fontSize="12" fill="#6b5247">열흘 전</text><text x="310" y="146" textAnchor="end" fontSize="12" fill="#6b5247">열흘 뒤</text>
    </svg>
  )
}
const pct = (days: number, k: number) => Math.round((rhythm(days, k) + 1) * 50)
const RHYTHM_NAME = ['몸', '마음', '머리'], RHYTHM_CLASS = ['fire', 'water', 'wood']
const RHYTHM_TOP = ['몸이 제일 가벼운 날이에요. *미룬 청소나 운동을 하기 좋아요*.', '마음이 제일 말랑한 날이에요. *사람을 만나거나 연락하기 좋아요*.', '머리가 제일 맑은 날이에요. *어려운 일이나 공부를 먼저 하세요*.']

const NumCup = ({ n }: { n: number }) => (
  <Cup band="#5aa7a0" size={176} steam label={`탄생 숫자 ${n}`} top={<g stroke="#33201a" strokeWidth="4" strokeLinejoin="round"><rect x="58" y="12" width="84" height="80" rx="10" fill="#fffdf5" /><path d="M58 24q0-12 10-12h64q10 0 10 12v6H58z" fill="#5aa7a0" /><text x="100" y="71" textAnchor="middle" fontSize="42" stroke="none" fill="#33201a" className="jua">{n}</text></g>} />
)
export function NamePage({ r, onShare }: Props) {
  const m = mixOf(r), sum = m ? m.sum : guestCode(r)[0], life = lifeNumber(sum), digit = oneDigit(life)
  const cards = birthCards(sum)
  useShare(onShare, shareName(life))
  const solar = r.birth?.solar, n = m?.name
  return (
    <>
      <section className="intro"><NumCup n={life} /><p>탄생 숫자 {life}</p><h1>{LIFE_NUMBER[life][0]}</h1></section>
      <section className="card lines">
        <h2>탄생 숫자</h2>
        {solar && <p className="sum" aria-label={`생년월일 숫자를 모두 더하면 ${sum}`}>{[...`${solar.y}${solar.m}${solar.d}`].join(' + ')} = <b>{sum}</b>{sum !== life && <> → <b>{life}</b></>}</p>}
        <Read text={`생년월일 숫자를 다 더해서 나온 숫자예요. ${LIFE_NUMBER[life][1]}`} />
      </section>
      <section className="card lines">
        <h2>타고난 타로 카드</h2>
        {cards.map((c, i) => (
          <div key={c} className="big-card">
            <TarotCard n={c} name={TAROT[c].name} width={150} />
            <p className="ask-line center">{i ? '속에 숨은 카드' : '겉으로 드러난 카드'}</p><h3>{TAROT[c].say[0]}</h3>
            <Read text={TAROT[c].say[1]} />
          </div>
        ))}
      </section>
      {m && solar ? (
        <>
          {n ? (
            <section className="card lines">
              <h2>이름 풀이</h2>
              <NameTiles m={m} />
              <Read text={`첫소리로 보면 ${[...n.text].map((c, i) => `${josa(c, '은/는')} ${ELEMENTS[n.elements[i]].name}`).join(', ')}이에요. ${josa([...n.text][0], '은/는')} ${SOUND[n.elements[0]]}예요. ${[...new Set(n.flow)].map((f) => FLOW_SAY[f]).join('. ')}. *${NAME_NUMBER[n.number - 1]}이에요*. ${n.bright > n.dark ? '밝은 모음이 많아서 부를 때 목소리가 올라가요.' : n.dark > n.bright ? '깊은 모음이 많아서 부를 때 차분해져요.' : '밝은 모음과 깊은 모음이 고르게 섞였어요.'}`} />
              <h2>이름과 사주</h2>
              <h3>{nameSay(r, n, 'year')[0]}</h3>
              <Read text={nameSay(r, n, 'year')[1]} />
              <p className="note">한글 소리와 획수로만 봤어요. 작명에서 널리 쓰는 방식이고, 한자 뜻은 넣지 않았어요.</p>
            </section>
          ) : <Hint to="#input/name">이름을 넣으면 소리와 획수로 풀어줘요</Hint>}
          <AgeCard m={m} />
          <section className="card lines">
            <h2>{r.year}년의 숫자</h2>
            <Wheel at={yearNumber(solar, r.year)} />
            <h3>{r.say(YEAR_NUMBER[yearNumber(solar, r.year) - 1][0])}</h3>
            <Read text={r.say(YEAR_NUMBER[yearNumber(solar, r.year) - 1][1])} />
          </section>
          <section className="card lines">
            <h2>오늘의 컨디션</h2>
            <Rhythm days={m.days} />
            <div className="legend">{RHYTHM_NAME.map((x, k) => <span key={x} className={`el-${RHYTHM_CLASS[k]}`}><i />{x} {pct(m.days, k)}</span>)}</div>
            <Read text={RHYTHM_TOP[[0, 1, 2].sort((a, b) => pct(m.days, b) - pct(m.days, a))[0]]} />
            <p className="note">태어난 날부터 몸 {CYCLE[0]}일, 마음 {CYCLE[1]}일, 머리 {CYCLE[2]}일마다 오르내린다고 보는 바이오리듬이에요.</p>
          </section>
          <section className="card lines">
            <h2>생일에 딸려온 것들</h2>
            <Gifts d={solar} />
          </section>
        </>
      ) : <Hidden what="이름 풀이와 나이로 본 이야기" />}
      <Compare tab="name" guest={!!r.guest} self={selfOf(r)} topic={{
        type: 'share', light: true, size: 9, mine: digit - 1, key: (_c, _t, at) => oneDigit(lifeNumber(birthSum(dateOfDay(at.day)))) - 1, what: `탄생 숫자가 ${digit}${life !== digit ? `(${life})` : ''}이에요`, names: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      }} />
    </>
  )
}
/** 나이로 보기: 목성은 열두 해, 토성은 스물아홉 해 반마다 태어난 자리로 돌아온다 */
function AgeCard({ m }: { m: Mix }) {
  const years = m.days / 365.2425, J = 11.862, S = 29.457
  const next = Math.ceil((m.days + 1) / 1000) * 1000
  const ring = (span: number, R: number, color: string) => { const len = 2 * Math.PI * R; return <><circle cx="100" cy="100" r={R} fill="none" stroke="#eee2c8" strokeWidth="15" /><circle cx="100" cy="100" r={R} fill="none" stroke={color} strokeWidth="15" strokeLinecap="round" strokeDasharray={`${((years % span) / span) * len} ${len}`} transform="rotate(-90 100 100)" /></> }
  const jup = (years % J) / J, sat = Math.floor(years / S)
  return (
    <section className="card lines">
      <h2>나이로 보면</h2>
      <svg className="rings" viewBox="0 0 200 200" role="img" aria-label={`만 ${m.age}살. 목성은 ${Math.round(jup * 100)}퍼센트, 토성은 ${Math.round(((years % S) / S) * 100)}퍼센트 돌았어요`}>
        {ring(J, 84, '#f0a534')}{ring(S, 62, '#7f8fa6')}
        <text x="100" y="98" textAnchor="middle" fontSize="34" fill="#33201a" className="jua">{m.age}살</text><text x="100" y="120" textAnchor="middle" fontSize="13" fill="#6b5247">{m.days.toLocaleString()}일째</text>
      </svg>
      <div className="legend"><span className="el-earth"><i />목성 {Math.round(jup * 100)}%</span><span className="el-metal"><i />토성 {Math.round(((years % S) / S) * 100)}%</span></div>
      <Read text={`태어난 지 ${m.days.toLocaleString()}일째예요. 행운의 목성은 열두 해에 한 번 제자리로 돌아오는데 지금은 ${jup < 0.25 ? '막 새 바퀴를 시작해서 *심는 때예요*' : jup < 0.5 ? '첫 고비를 넘어 *키우는 때예요*' : jup < 0.75 ? '반환점을 돌아 *거두는 때예요*' : '한 바퀴가 끝나가서 *정리하는 때예요*'}. ${sat === 0 ? `어른 시험이라는 토성의 첫 바퀴는 만 29살 무렵에 끝나요. ${m.age >= 27 ? '요즘 유독 진지해졌다면 그 때문이에요.' : '그전까지는 마음껏 틀려봐도 돼요.'}` : sat === 1 ? '토성의 첫 바퀴를 넘겨서 이제 남의 기준보다 본인 기준으로 사는 때예요.' : '토성을 두 바퀴나 돌아서 이제 가르치고 나눠줄 게 많은 때예요.'}`} />
      <p className="note">{next.toLocaleString()}일째 되는 날까지 {(next - m.days).toLocaleString()}일 남았어요. 그날은 케이크 먹는 날이에요.</p>
    </section>
  )
}
function Gifts({ d }: { d: { y: number; m: number; d: number } }) {
  const [stone, color, flower] = STONE[d.m - 1], [count, seal] = mayaOf(dayNoOf(d))
  return (
    <ul className="gifts">
      <li><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M20 16h40l14 18-34 36L6 34z" fill={color} stroke="#33201a" strokeWidth="4" strokeLinejoin="round" /><path d="M6 34h68M20 16l10 18 10 36 10-36 10-18" fill="none" stroke="#33201a" strokeWidth="2.500" /></svg><small>탄생석</small><b>{stone}</b></li>
      <li><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 78V44" stroke="#5fb35f" strokeWidth="5" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="40" cy="18" rx="10" ry="14" fill="#f7a8bd" stroke="#33201a" strokeWidth="3" transform={`rotate(${a} 40 32)`} />)}<circle cx="40" cy="32" r="8" fill="#ffd95a" stroke="#33201a" strokeWidth="3" /></svg><small>탄생화</small><b>{flower}</b></li>
      <li><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M6 72h68L62 58h-6V46h-6V34h-6V22h-8v12h-6v12h-6v12h-6z" fill="#e3a85c" stroke="#33201a" strokeWidth="4" strokeLinejoin="round" /><circle cx="64" cy="16" r="9" fill="#ffb52e" stroke="#33201a" strokeWidth="3" /></svg><small>마야 달력</small><b>{count}번 {MAYA[seal][0]}</b><span>{MAYA[seal][1]}</span></li>
    </ul>
  )
}
