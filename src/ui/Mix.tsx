import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { anglesOf, bitesOf, type DeepTab } from '../deep'
import { dayNoOf } from '../engine/calendar'
import { shareBy } from '../engine/cohort'
import { mod } from '../engine/rise'
import { PLANETS, mainElement } from '../engine/sky'
import { HUA, MAIN, PALACES, palaceAt, seatOf, seatPower, yearHua, type Board } from '../engine/ziwei'
import { CYCLE, mayaOf, rhythm, yearNumber } from '../engine/number'
import type { WorryId } from '../menu'
import { blend, brothsOf, lookLine, lookOf, mixOf, nameLine, numberLine, seatLine, seatStar, topicElement, transitOf, verdict, type Mix, type MixTopic } from '../mix'
import type { Shown } from '../show'
import { LIFE_NUMBER, MAYA, NAME_NUMBER, STONE, TAROT, TOPIC_NAME, YEAR_NUMBER } from '../text/number'
import { ELEMENT4, ELEMENT4_SAY, HOUSE, JUPITER, MOON, RISE, SATURN, SIGNS, SUN } from '../text/stars'
import { HUA_SAY, LIFE, MIND, PALACE_JOB, STAR, YEAR_SEAT } from '../text/ziwei'
import { StarCup, TarotCard } from './Art'
import { selfOf, useSeen } from './Compare'
import { Cup } from './Cup'
import { Read } from './Read'

/** 결과 한 항목. 여러 방식에서 본 것을 한 문단으로 섞고, 무엇을 섞었는지는 밑에 작게 적는다 */
type Part = { ask: string; title: string; text: string; art: ReactNode; from: string[]; rare?: string; more?: ReactNode }
function Parts({ list, end }: { list: Part[]; end?: (el: HTMLDivElement | null) => void }) {
  return <>{list.map((p, i) => (
    <div className="pic" key={p.ask} ref={i === list.length - 1 ? end : undefined}>
      <div className="pic-head">{p.art}<div><p className="ask-line">{p.ask}{p.rare && <b className="tag">{p.rare}</b>}</p><h3>{p.title}</h3></div></div>
      {p.more}
      <Read text={p.text} />
      {p.from.length > 1 && <p className="from">{p.from.join(' + ')}</p>}
    </div>
  ))}</>
}
const Sign = ({ n }: { n: number }) => <StarCup sign={n} size={92} />
const Mind = ({ n }: { n: number }) => <StarCup mind={n} size={92} />
const Tarot = ({ n }: { n: number }) => <TarotCard n={n} name={TAROT[n].name} width={76} />

/** 가로 막대. on은 눈에 띄게 */
function Meter({ rows, label }: { rows: { name: string; n: number; on?: boolean }[]; label: string }) {
  return (
    <div className="meter" role="img" aria-label={`${label}. ${rows.map((x) => `${x.name} ${x.n}점`).join(', ')}`}>
      {rows.map((x) => <div key={x.name} className={x.on ? 'on' : ''}><span>{x.name}</span><i><u style={{ width: `${x.n}%` }} /></i><b>{x.n}</b></div>)}
    </div>
  )
}

const CELL: [number, number][] = [[2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3]] // 지지마다 [가로, 세로]
const NumCup = ({ n, size = 92 }: { n: number; size?: number }) => (
  <Cup band="#5aa7a0" size={size} label={`숫자 ${n}`} top={<g stroke="#33201a" strokeWidth="4" strokeLinejoin="round"><rect x="58" y="12" width="84" height="80" rx="10" fill="#fffdf5" /><path d="M58 24q0-12 10-12h64q10 0 10 12v6H58z" fill="#5aa7a0" /><text x="100" y="71" textAnchor="middle" fontSize="42" stroke="none" fill="#33201a" className="jua">{n}</text></g>} />
)

const RARE = 15 // 100명 중 이만큼 이하면 드물다고 알려준다
type Solo = Exclude<MixTopic, 'year'>
/** 세 질문마다 사주에 무엇을 섞을지. 글끼리 뜻이 이어지는 것으로 골랐다 */
type Extra = 'seat' | 'number' | 'moon' | 'rise' | null
const RECIPE: Record<Solo, [Extra, Extra, Extra]> = {
  love: ['rise', 'seat', 'number'], confess: ['seat', 'number', 'moon'], work: ['seat', 'number', null], money: ['seat', 'number', null],
  people: ['number', 'seat', null], study: ['seat', 'number', null], gloom: ['seat', 'number', null],
}
/** 주제 하나를 여러 방식으로 섞어 푼 카드. main은 사주에서 본 첫 풀이 */
export function Blend({ tab, r, main }: { tab: Solo; r: Shown; main: { ask: string; title: string; text: string; tail?: { ask: string; title: string; text: string } } }) {
  const m = mixOf(r), end = useSeen<HTMLDivElement>(tab, 'deep_view')
  const list = useMemo(() => {
    const cup = <Cup stem={r.traits.me} size={92} />, b = m?.board, self = selfOf(r)
    const angles = anglesOf(tab as DeepTab, r.year)
    // 직장은 첫 풀이가 이미 길어서 "맞는 자리"에 별자리를 섞는다. 나머지는 첫 풀이에 섞는다
    const look = m && lookOf(m, tab)
    const first: Part = main.tail
      ? { ...main, art: cup, from: ['사주'] }
      : { ...main, text: blend(main.text, m && lookLine(m, tab)), art: look ? <Sign n={look.sign} /> : cup, from: ['사주', ...(m ? ['별자리'] : [])] }
    const tail: Part[] = main.tail ? [{ ...main.tail, text: blend(main.tail.text, m && lookLine(m, tab)), art: look ? <Sign n={look.sign} /> : cup, from: ['사주', ...(m ? ['별자리'] : [])] }] : []
    const rest = bitesOf(tab as DeepTab, r, r.year, !!r.guest).map((x): Part => {
      const how = RECIPE[tab][x.i], of = angles[x.i].of
      let rare: string | undefined
      if (!r.guest && !angles[x.i].even) {
        const mine = of(r), n = Math.round(shareBy('age', self, 2, (chart, traits) => +(of({ chart, traits, gender: r.gender }) === mine))[1])
        if (n <= RARE) rare = `${String(self.birthYear).slice(2)}년생 100명 중 ${Math.max(1, n)}명`
      }
      const base = { ask: r.say(x.ask), title: x.title, rare }, line = r.say(x.line)
      if (m && how === 'seat' && b) return { ...base, text: `${line} ${seatLine(b, tab)}`, art: <Mind n={seatStar(b, tab)} />, from: ['사주', '자미두수'] }
      if (m && how === 'number') return { ...base, text: `${line} ${numberLine(m, tab)}`, art: <NumCup n={m.life} />, from: ['사주', '탄생 숫자'] }
      if (m && how === 'moon') return { ...base, text: `${line} 속마음을 맡은 달은 ${josa(SIGNS[m.sky.sign[1]], '이에요/예요')}. ${MOON[m.sky.sign[1]][1]}`, art: <Sign n={m.sky.sign[1]} />, from: ['사주', '별자리'] }
      if (m && how === 'rise' && m.sky.asc !== null) return { ...base, text: `${line} 첫인상을 맡은 별자리는 ${josa(SIGNS[m.sky.first], '이에요/예요')}. ${RISE[m.sky.first][1]}`, art: <Sign n={m.sky.first} />, from: ['사주', '별자리'] }
      return { ...base, text: line, art: cup, from: ['사주'] }
    })
    return [first, ...tail, ...rest, ...(m ? [pinch(r, m, tab)] : [])]
  }, [tab, r])
  const hidden = r.guest ? anglesOf(tab as DeepTab, r.year).length - bitesOf(tab as DeepTab, r, r.year, true).length : 0
  return (
    <>
      <section className="card lines">
        <Parts list={list} end={end as never} />
        {r.guest && <p className="note">{hidden ? `${hidden}가지와 ` : ''}별자리, 자미두수, 이름까지 섞은 풀이는 친구 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.</p>}
      </section>
      {m && <Taste tab={tab} r={r} m={m} />}
      {m && <Missing tab={tab} m={m} />}
    </>
  )
}
/** 마지막 한 꼬집: 타로 카드와 이름 */
function pinch(r: Shown, m: Mix, tab: Solo): Part {
  const c = TAROT[m.cards[0]], n = m.name
  return {
    ask: '마지막 한 꼬집', title: c.say[0], art: <Tarot n={m.cards[0]} />, from: ['타로', ...(n ? ['이름', '사주'] : [])],
    text: blend(`타고난 카드는 ${josa(c.name, '이에요/예요')}. ${c.say[1]}`, n && nameLine(n, topicElement(r, tab), `${TOPIC_NAME[tab]}을 채우는 오행`)),
  }
}
function Taste({ tab, r, m }: { tab: Solo; r: Shown; m: Mix }) {
  const list = brothsOf(r, m, tab), all = Math.round(list.reduce((a, x) => a + x.score, 0) / list.length), top = Math.max(...list.map((x) => x.score))
  return (
    <section className="card lines">
      <h2>다 섞은 {TOPIC_NAME[tab]}은</h2>
      <p className="total"><strong>{all}</strong>점</p>
      <Meter label={TOPIC_NAME[tab]} rows={list.map((x) => ({ name: x.name, n: x.score, on: x.score === top }))} />
      <Read plain text={verdict(list, tab)} />
    </section>
  )
}
/** 시간이나 이름이 빠졌으면 무엇이 덜 들어갔는지 알려준다 */
function Missing({ tab, m }: { tab: string; m: Mix }) {
  const what = [!m.board && '태어난 시간', !m.name && '이름'].filter(Boolean)
  return what.length ? <a className="card hint" href={`#input/${tab}`}><span>{josa(what.join('과 '), '을/를')} 넣으면 재료가 더 들어가요</span><b>넣기</b></a> : null
}

/** 신년운세. main은 사주에서 본 큰 흐름, 기운, 변화 */
export function YearBlend({ r, main }: { r: Shown; main: [string, string, string]; }) {
  const m = mixOf(r), end = useSeen<HTMLDivElement>('year', 'deep_view'), { say } = r
  const cup = () => <Cup stem={r.traits.me} size={92} />, b = m?.board
  const seat = b ? palaceAt(b, mod(r.year - 4, 12)) : -1, t = m && transitOf(r, m), hua = b && yearHua(b, r.year)
  const n = m ? yearNumber(r.birth!.solar, r.year) : 0
  const bites = bitesOf('year', r, r.year, !!r.guest)
  const extra = [
    hua && `자미두수로는 ${PALACE_JOB[hua[0]]} 칸이 제일 달콤해요. *애쓴 것보다 많이 돌아오는 쪽이니 돈도 시간도 여기에 먼저 쓰세요*.`,
    hua && `자미두수로는 ${PALACE_JOB[hua[2]]} 쪽에서 도와주는 사람이 나타나고, ${PALACE_JOB[hua[3]]} 쪽은 자꾸 신경이 쓰여요. *고마운 사람에게 먼저 연락하세요*.`,
    t && `숙제를 내주는 토성은 ${josa(HOUSE[t.saturn - 1], '을/를')} 맡은 자리를 지나요. ${SATURN[t.saturn - 1]}`,
  ]
  const list: Part[] = [
    { ask: '큰 흐름', title: b ? YEAR_SEAT[seat][0] : '한 해의 밑국물', text: say(blend(main[0], b && YEAR_SEAT[seat][1])), art: b ? <Mind n={seatOf(b, seat).stars[0]} /> : cup(), from: ['사주', ...(b ? ['자미두수'] : [])] },
    { ask: '기운', title: t ? `${josa(HOUSE[t.jupiter - 1], '이/가')} 넓어져요` : '들어오는 기운', text: say(blend(main[1], t && `행운의 목성은 ${josa(HOUSE[t.jupiter - 1], '을/를')} 맡은 자리를 지나요. ${JUPITER[t.jupiter - 1]}`)), art: t ? <Sign n={t.signs[0]} /> : cup(), from: ['사주', ...(t ? ['별자리'] : [])] },
    { ask: '변화', title: m ? say(YEAR_NUMBER[n - 1][0]) : '움직이는 것', text: say(blend(main[2], m && `숫자로는 구 년 바퀴의 ${n}번째 해예요. ${YEAR_NUMBER[n - 1][1]}`)), art: m ? <NumCup n={n} /> : cup(), from: ['사주', ...(m ? ['탄생 숫자'] : [])] },
    ...bites.map((x): Part => { const e = m && extra[x.i]; return { ask: say(x.ask), title: x.title, text: say(e ? `${x.line} ${e}` : x.line), art: e && x.i === 2 && t ? <Sign n={t.signs[1]} /> : e && hua && b ? <Mind n={seatOf(b, hua[x.i === 0 ? 0 : 2]).stars[0]} /> : cup(), from: ['사주', ...(e ? [x.i === 2 ? '별자리' : '자미두수'] : [])] } }),
  ]
  return (
    <>
      <section className="card lines">
        <Parts list={list} end={end as never} />
        {r.guest && <p className="note">별자리, 자미두수, 숫자까지 섞은 풀이는 친구 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.</p>}
      </section>
      {m && !m.board && <Missing tab="year" m={{ ...m, name: m.name ?? ({} as never) }} />}
    </>
  )
}

/** 나의 사주. main은 [기본 맛, 진한 맛, 빠진 맛] */
export function MeBlend({ r, main }: { r: Shown; main: { base: string; rich: string; lack: string } }) {
  const m = mixOf(r), { traits } = r, cup = <Cup stem={traits.me} size={92} />
  const top = ELEMENTS[traits.dominant], lack = traits.lacking[0]
  if (!m) return (
    <section className="card lines">
      <Parts list={[
        { ask: '기본 맛', title: STEM_TEXT[traits.me].image, text: main.base, art: cup, from: [] },
        { ask: '진한 맛', title: `${top.name} ${traits.counts[traits.dominant]}`, text: main.rich, art: cup, from: [] },
        { ask: '빠진 맛', title: lack === undefined ? '없음' : `${ELEMENTS[lack].name} 0`, text: main.lack, art: cup, from: [] },
      ]} />
      <p className="note">첫인상, 속마음, 이름까지 섞은 풀이는 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.</p>
    </section>
  )
  const { sky, board: b, name: n } = m, sign = sky.sign, el = mainElement(sky.elements, sign), card = TAROT[m.cards[0]]
  const life = b && seatOf(b, 0).stars[0], mind = b && seatOf(b, 10).stars[0]
  const nick = n && `이름은 ${josa(NAME_NUMBER[n.number - 1], '이에요/예요')}.`
  const list: Part[] = [
    { ask: '기본 맛', title: SUN[sign[0]][0], text: blend(main.base, `해는 ${josa(SIGNS[sign[0]], '이에요/예요')}. ${SUN[sign[0]][1]}`), art: <Sign n={sign[0]} />, from: ['사주', '별자리'] },
    ...(sky.asc !== null ? [{ ask: '남들이 보는 맛', title: RISE[sky.first][0], text: `태어난 순간 동쪽에 ${josa(SIGNS[sky.first], '이/가')} 떠오르고 있었어요. ${nick ? `${nick} ` : ''}${RISE[sky.first][1]}`, art: <Sign n={sky.first} />, from: ['별자리', ...(n ? ['이름'] : [])], more: n && <NameTiles m={m} /> }]
      : n ? [{ ask: '남들이 보는 맛', title: NAME_NUMBER[n.number - 1], text: `${nick} 부르는 소리만으로도 *첫인상의 절반은 정해져요*. 오늘 누가 이름을 불러주면 한 번 더 크게 대답해보세요.`, art: <Cup stem={traits.me} size={92} />, from: ['이름'], more: <NameTiles m={m} /> }] : []),
    { ask: '혼자 있을 때 맛', title: MOON[sign[1]][0], text: blend(mind !== null && mind !== undefined && `마음 칸에는 ${josa(MAIN[mind], '이/가')} 있어요. ${MIND[mind][1]}`, `달은 ${josa(SIGNS[sign[1]], '이에요/예요')}. ${MOON[sign[1]][1]}`), art: <Sign n={sign[1]} />, from: [...(b ? ['자미두수'] : []), '별자리'] },
    { ask: '타고난 재주', title: life !== null ? LIFE[life][0] : LIFE_NUMBER[m.life][0], text: blend(life !== null && `타고난 자리의 별은 ${josa(MAIN[life], '이에요/예요')}. ${STAR[life].is}. ${LIFE[life][1]}`, `생년월일 숫자를 다 더하면 ${m.life}${/[2459]$/.test(`${m.life}`) ? '가' : '이'} 나와요. ${LIFE_NUMBER[m.life][1]}`), art: life !== null ? <Mind n={life} /> : <NumCup n={m.life} />, from: [...(b ? ['자미두수'] : []), '탄생 숫자'] },
    { ask: '진한 맛', title: `사주는 ${top.name}, 별자리는 ${ELEMENT4[el]}`, text: blend(main.rich, ELEMENT4_SAY[el]), art: <Cup stem={traits.dominant * 2} size={92} />, from: ['사주', '별자리'] },
    { ask: '빠진 맛', title: lack === undefined ? '빠진 재료가 없어요' : `${josa(ELEMENTS[lack].name, '이/가')} 안 들었어요`, text: n && lack !== undefined ? blend(main.lack, nameLine(n, lack, '모자란 오행')) : main.lack, art: <Cup stem={(lack ?? traits.dominant) * 2 + 1} size={92} />, from: ['사주', ...(n && lack !== undefined ? ['이름'] : [])] },
    { ask: '마지막 한 꼬집', title: card.say[0], text: `타고난 타로 카드는 ${josa(card.name, '이에요/예요')}. ${card.say[1]}`, art: <Tarot n={m.cards[0]} />, from: [] },
  ]
  return <><section className="card lines"><Parts list={list} /></section><Missing tab="me" m={m} /></>
}

/** 지금의 10년에 자미두수와 나이를 섞는다 */
export function decadeMix(r: Shown): { text: string; chart: ReactNode } | null {
  const m = mixOf(r), b = m?.board
  if (!m) return null
  const years = m.days / 365.2425, turn = Math.floor(years / 29.457)
  const saturn = turn === 0 ? (m.age >= 27 ? '별로 보면 토성이 첫 바퀴를 거의 다 돌아서 *요즘 유독 진지해지는 나이예요*.' : '별로 보면 토성이 아직 첫 바퀴라 *마음껏 틀려봐도 되는 나이예요*.') : turn === 1 ? '별로 보면 토성이 두 바퀴째라 *남의 기준보다 본인 기준으로 사는 나이예요*.' : '별로 보면 토성을 두 바퀴나 돌아서 *가르치고 나눠줄 게 많은 나이예요*.'
  const age = r.today.y - r.birth!.solar.y + 1, i = b?.decade ? b.decade.findIndex((d) => age >= d.from && age < d.from + 10) : -1
  if (!b?.decade || i < 0) return { text: saturn, chart: null }
  const d = b.decade[i], p = palaceAt(b, d.branch), power = seatPower(b, p)
  return {
    text: `자미두수로는 세는나이 ${d.from}살부터 ${d.from + 9}살까지 ${josa(PALACE_JOB[p], '이/가')} 한가운데 와요. ${saturn} ${power >= 70 ? '밀어붙여도 되는 때니까 미루던 일을 꺼내세요.' : power >= 55 ? '애쓴 만큼 돌아오는 때니까 꾸준함이 답이에요.' : '욕심을 줄이면 오히려 단단해지는 때예요.'}`,
    chart: <div className="decades" role="img" aria-label={`십 년마다의 힘. 지금은 ${power}점`}>{b.decade.slice(0, 9).map((x, k) => <span key={x.from} className={k === i ? 'on' : ''}><i style={{ height: `${seatPower(b, palaceAt(b, x.branch)) * 0.6}px` }} />{x.from}</span>)}</div>,
  }
}
/** 태어난 순간을 그림으로: 하늘과 열두 칸 판 */
export function Pictures({ r }: { r: Shown }) {
  const m = mixOf(r)
  if (!m) return null
  const b = m.board, days = m.days, low = [0, 1, 2].sort((x, y) => pct(days, y) - pct(days, x))[0]
  return (
    <>
      <section className="card lines">
        <h2>태어난 순간을 그리면</h2>
        <SkyMap m={m} />
        <p className="note">{m.sky.asc === null ? '시간을 몰라서 낮 열두 시 하늘로 그렸어요.' : '왼쪽 빨간 선이 그때의 동쪽 지평선이에요.'} 초록 선은 서로 돕는 별, 분홍 선은 부딪히는 별이에요.</p>
        {b && <>
          <BoardMap b={b} />
          <p className="note">자미두수로 별을 앉힌 열두 칸이에요. 빨간 칸이 타고난 자리, 노란 칸이 서른 이후 힘이 실리는 자리예요.</p>
          <ul className="extras">{b.hua.map((x, k) => { const p = palaceAt(b, x < 14 ? b.main[x] : b.minor[x - 14]); return <li key={k}><b className={`tag hua${k}`}>{HUA[k]}</b><span><b>{PALACE_JOB[p]} 칸</b><br />{HUA_SAY[k]}</span></li> })}</ul>
        </>}
      </section>
      <section className="card lines">
        <h2>오늘의 컨디션</h2>
        <Rhythm days={days} />
        <div className="legend">{RHYTHM_NAME.map((x, k) => <span key={x} className={`el-${RHYTHM_CLASS[k]}`}><i />{x} {pct(days, k)}</span>)}</div>
        <Read text={`태어난 지 ${days.toLocaleString()}일째예요. ${RHYTHM_TOP[low]}`} />
        <p className="note">몸 {CYCLE[0]}일, 마음 {CYCLE[1]}일, 머리 {CYCLE[2]}일마다 오르내린다고 보는 바이오리듬이에요.</p>
        <h2>생일에 딸려온 것들</h2>
        <Gifts d={r.birth!.solar} />
      </section>
    </>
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
