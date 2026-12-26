import { useMemo, type ReactNode, type Ref } from 'react'
import type { Shown } from '../show'
import { shareBy } from '../engine/cohort'
import type { Person } from '../engine/match'
import { MONTH_TIP, anglesOf, bitesOf, pairBites, pairMonths, topicMonths, yearMonths, type Bite, type DeepTab, type MonthLine } from '../deep'
import type { Pairing } from '../menu'
import { selfOf, useSeen } from './Compare'
import { Read } from './Read'

const RARE = 15 // 100명 중 이만큼 이하면 드물다고 알려준다

const Bites = ({ list, end }: { list: (Bite & { rare?: string })[]; end?: Ref<HTMLDivElement> }) => <>{list.map((b, i) => (
  <div key={b.ask} className="bite" ref={i === list.length - 1 ? end : undefined}>
    <p className="ask-line">{b.ask}{b.rare && <b className="tag">{b.rare}</b>}</p>
    <h3>{b.title}</h3>
    <Read plain text={b.line} />
  </div>
))}</>

/** 1월부터 12월까지. 좋은 달은 빨갛게, 쉬어갈 달은 비워서 그린다 */
function Months({ title, data }: { title: string; data: MonthLine }) {
  return (
    <figure className="months">
      <figcaption>{title}</figcaption>
      <div role="img" aria-label={`좋은 달 ${data.best.join('월, ')}월${data.bad ? `, 쉬어갈 달 ${data.bad}월` : ''}`}>
        {data.level.map((x, i) => <span key={i} className={data.best.includes(i + 1) ? 'on' : data.bad === i + 1 ? 'off' : ''}><i><u style={{ height: `${10 + x * 90}%` }} /></i>{i + 1}</span>)}
      </div>
      <p>{data.text}</p>
    </figure>
  )
}

const Card = ({ children }: { children: ReactNode }) => <section className="card lines deep"><h2>국물까지 떠보면</h2>{children}</section>

/** 고른 주제만 세 각도로 더 판다 */
export function Deep({ tab, r }: { tab: DeepTab; r: Shown }) {
  const end = useSeen<HTMLDivElement>(tab, 'deep_view'), guest = !!r.guest
  const list = useMemo(() => {
    const angles = anglesOf(tab, r.year), bites = bitesOf(tab, r, r.year, guest)
    if (guest || tab === 'year') return bites // 신년운세는 태어난 날의 기운이 같으면 다 같아서 드물다고 할 게 없다
    const self = selfOf(r), who = `${String(self.birthYear).slice(2)}년생 100명 중`
    return bites.map((b) => {
      if (angles[b.i].even) return b
      const of = angles[b.i].of, mine = of(r)
      const n = Math.round(shareBy('age', self, 2, (chart, traits) => +(of({ chart, traits, gender: r.gender }) === mine))[1])
      return n <= RARE ? { ...b, rare: `${who} ${Math.max(1, n)}명` } : b
    })
  }, [tab, r])
  const hidden = anglesOf(tab, r.year).length - list.length
  return (
    <Card>
      <Bites list={list.map((b) => ({ ...b, ask: r.say(b.ask), line: r.say(b.line) }))} end={end} />
      {tab === 'year' ? <Months title={`${r.year}년 열두 달`} data={yearMonths(r, r.year)} />
        : !(guest && tab === 'love') && <Months title={`${r.year}년에 ${MONTH_TIP[tab].title}`} data={topicMonths(tab, r, r.year)} />}
      <p className="note">{hidden > 0 ? `${hidden}가지가 더 있는데, 친구 생일이 드러날 수 있어서 가렸어요. 직접 먹으면 다 나와요.` : '사주의 달은 매달 5일쯤 바뀌어요.'}</p>
    </Card>
  )
}

export function PairDeep({ kind, a, b, names }: { kind: Pairing; a: Person; b: Person; names: [string, string] }) {
  const end = useSeen<HTMLDivElement>(kind, 'deep_view')
  return <Card><Bites list={pairBites(kind, a, b, names)} end={end} /><Months title={kind === 'idol' ? '덕질하기 좋은 달' : '둘이 잘 맞는 달'} data={pairMonths(kind, a, b)} /></Card>
}
