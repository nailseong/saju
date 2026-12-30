import type { ReactNode, Ref } from 'react'
import type { Shown } from '../show'
import type { Person } from '../engine/match'
import { MONTH_TIP, pairBites, pairMonths, topicMonths, yearMonths, type Bite, type DeepTab, type MonthLine } from '../deep'
import type { Pairing } from '../menu'
import { useSeen } from './Compare'
import { Read } from './Read'

const Bites = ({ list, end }: { list: Bite[]; end?: Ref<HTMLDivElement> }) => <>{list.map((b, i) => (
  <div key={b.ask} className="bite" ref={i === list.length - 1 ? end : undefined}>
    <p className="ask-line">{b.ask}</p>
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

const NOTE = <p className="note">사주의 달은 매달 5일쯤 바뀌어요.</p>
/** 그 주제의 기운이 진한 달 */
export const TopicMonths = ({ tab, r }: { tab: Exclude<DeepTab, 'year'>; r: Shown }) => <div className="deep"><Months title={`${r.year}년에 ${MONTH_TIP[tab].title}`} data={topicMonths(tab, r, r.year)} />{NOTE}</div>
export const YearMonths = ({ r }: { r: Shown }) => <div className="deep"><Months title={`${r.year}년 열두 달`} data={yearMonths(r, r.year)} />{NOTE}</div>

export function PairDeep({ kind, a, b, names }: { kind: Pairing; a: Person; b: Person; names: [string, string] }) {
  const end = useSeen<HTMLDivElement>(kind, 'deep_view')
  return <Card><Bites list={pairBites(kind, a, b, names)} end={end} /><Months title={kind === 'idol' ? '덕질하기 좋은 달' : '둘이 잘 맞는 달'} data={pairMonths(kind, a, b)} /></Card>
}
