import { useEffect, useState } from 'react'
import { EMPTY, parseBirth, readSaju, type BirthInput, type Reading } from '../birth'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { relationOf } from '../engine/fortune'
import { decodePerson, encodePerson, matchOf, type Person } from '../engine/match'
import { branchElement, stemElement, tenGodOfBranch, yearPillar, type Traits } from '../engine/saju'
import {
  BOND_NEUTRAL, BOND_TEXT, LEVELS, LOVE_ME, LOVE_STAR, LOVE_STYLE, LOVE_TIP, LOVE_YEAR, MATCH_DAY, WORK_PLACE, WORK_STYLE, WORK_YEAR, WORRIES, comboOf, flavorOf, matchWord,
  type Pairing, type WorryId,
} from '../flavors'
import { track, useResultLog, type EventProps } from '../log'
import { shareAsk, shareLove, shareMatch, shareWorry } from '../share'
import { Compare, selfOf } from './Compare'
import { Cup } from './Cup'
import { PairElements, PowerYears } from './Graphs'
import { BirthForm } from './Home'
import { DoDont, useShare, type Props } from './Result'

/** 올해 들어오는 기운 묶음: 0 비겁 1 식상 2 재성 3 관성 4 인성 */
function yearGroups(r: Reading, year = r.year): number[] {
  const yp = yearPillar(year), mine = stemElement(r.traits.me)
  return [stemElement(yp.s), branchElement(yp.b)].map((e) => (e - mine + 5) % 5)
}
/** 십성 갈래 중 제일 흔한 것과 나를 견주는 한 줄 */
const commonest = (styles: { title: string }[], mine: number) => (share: number[]) => {
  const top = share.indexOf(Math.max(...share))
  return top === mine ? '그중에서는 이 스타일이 제일 흔해요.' : `제일 흔한 건 "${styles[top].title}" (${Math.round(share[top])}명)`
}

export function Love({ r, onShare }: Props) {
  const { chart, traits, gender, say } = r
  const god = tenGodOfBranch(traits.me, chart.day.b)
  const style = LOVE_STYLE[god]
  const tip = LOVE_TIP[stemElement(traits.me)]
  // 전통 이론에서 인연으로 보는 기운: 여자는 관성, 남자는 재성
  const star = gender !== '' && yearGroups(r).includes(gender === 'f' ? 3 : 2)
  useShare(onShare, shareLove(god))
  return (
    <>
      <section className="intro">
        <Cup flavor="love" size={150} steam />
        <h1>{style.title}</h1>
      </section>
      <section className="card lines">
        <h2>연애할 때 나</h2><p>{LOVE_ME[traits.me]} {style.line}</p>
        <h2>{r.year}년에는</h2>
        <p>{say(LOVE_YEAR[relationOf(chart.day.b, yearPillar(r.year).b)])}{star && ` ${LOVE_STAR}`}</p>
      </section>
      <DoDont yes={tip.do} no={tip.dont} />
      <Compare tab="love" self={selfOf(r)} topic={{
        type: 'share', size: 10, mine: god, key: (c) => tenGodOfBranch(c.day.s, c.day.b), what: '이런 연애를 해요', more: commonest(LOVE_STYLE, god),
      }} />
    </>
  )
}

/** 고민에 걸린 기운이 0 없음, 1 적당, 2 많음. 나 자신은 빼고 센다 */
function levelOf(t: Traits, group: number): number {
  const n = t.counts[(stemElement(t.me) + group) % 5] - (group === 0 ? 1 : 0)
  return n <= 0 ? 0 : n <= 2 ? 1 : 2
}

export function Worry({ r, tab, onShare }: Props) {
  const id = tab as WorryId
  const { chart, traits } = r
  const w = WORRIES[id]
  const now = yearGroups(r).includes(w.group) ? 1 : 0
  const answer = w.now[now]
  const level = levelOf(traits, w.group)
  const job = id === 'work' ? tenGodOfBranch(traits.me, chart.month.b) : null
  const jobYear = WORK_YEAR[yearGroups(r)[0]][+traits.strong]
  useShare(onShare, shareWorry(id, now))
  return (
    <>
      <section className="intro">
        <Cup flavor={id} size={150} steam />
        <p>{flavorOf(id).name}</p>
        <h1>{answer.title}</h1>
      </section>
      <section className="card lines">
        {job === null
          ? <><h2>내 사주로 보면</h2><p>{w.me[level]}</p></>
          : <><h2>일할 때 나</h2><p><b>{WORK_STYLE[job].title}</b><br />{WORK_STYLE[job].line}</p><h2>맞는 자리</h2><p>{WORK_PLACE[traits.dominant]}</p></>}
        <h2>{r.year}년에는</h2><p>{r.say(answer.line)}</p>
        <PowerYears power={w.power} data={Array.from({ length: 10 }, (_, k) => ({ year: r.year + k, n: yearGroups(r, r.year + k).filter((g) => g === w.group).length }))} />
      </section>
      {job !== null && <DoDont yes={jobYear.do} no={jobYear.dont} />}
      <Compare tab={id} self={selfOf(r)} topic={job !== null
        ? { type: 'share', size: 10, mine: job, key: (c) => tenGodOfBranch(c.day.s, c.month.b), what: '이런 식으로 일해요', more: commonest(WORK_STYLE, job) }
        : { type: 'share', size: 3, mine: level, key: (_, t) => levelOf(t, w.group), what: `${w.power} 기운이 ${LEVELS[level]}`, names: ['없음', '적당', '많음'] }} />
    </>
  )
}

const WHO: Record<Pairing, string> = { match: '친구', lover: '애인' }

/**
 * 궁합. 링크의 arg로 들어오는 경우가 둘 있다.
 * - 코드 하나: 상대가 나에게 물어본 것. 내 생일만 있으면 바로 결과가 나온다.
 * - 코드 둘(보낸 사람.상대): 결과를 보내온 것. 내 생일이 없어도 볼 수 있다. 여는 사람이 둘 중 하나가 아닐 수도 있어서
 *   저장된 내 생일이 둘 중 하나와 같을 때만 "나"라고 부르고, 아니면 토핑 이름으로 부른다.
 */
export function MatchView({ kind, r, arg, onShare }: { kind: Pairing; r: Reading | null; arg: string; onShare: Props['onShare'] }) {
  const [typed, setTyped] = useState<BirthInput | null>(null) // 상대 생일은 저장하지 않는다
  const [first, second] = arg.split('.').map(decodePerson)
  const mine = r && encodePerson(r)
  let me: Person | null = r, you: Person | null = null
  let outsider = false // 결과 링크를 연 사람이 둘 중 누구인지 모를 때
  if (first && second) {
    ;[me, you] = mine === encodePerson(second) ? [second, first] : [first, second]
    outsider = mine !== encodePerson(me)
  }
  else if (first && mine !== encodePerson(first)) you = first
  else if (typed) {
    const p = parseBirth(typed)
    you = p.ok ? readSaju(p.solar, p.time, undefined, typed) : null
  }
  const by = second ? 'reply' : you && !typed ? 'invited' : 'typed'
  if (me && you) return <Pair outsider={outsider} by={by} kind={kind} me={me} you={you} r={mine === encodePerson(me) ? r : null} onShare={onShare} onAgain={() => { setTyped(null); location.hash = kind; scrollTo(0, 0) }} />
  return r && <Ask kind={kind} r={r} onShare={onShare} onType={(v) => { setTyped(v); scrollTo(0, 0) }} />
}

function Ask({ kind, r, onShare, onType }: { kind: Pairing; r: Reading; onShare: Props['onShare']; onType: (v: BirthInput) => void }) {
  const who = WHO[kind]
  useEffect(() => track('ask_view', { tab: kind }), [kind])
  useShare(onShare, shareAsk(kind), `${who}한테 물어보기`, encodePerson(r))
  return (
    <>
      <section className="intro">
        <Cup flavor={kind} size={140} steam />
        <h1>{who}한테 물어볼까요?</h1>
        <p>링크를 보내면 {josa(who, '은/는')} 자기 생일만 넣으면 돼요.</p>
      </section>
      <h2 className="or">{who} 생일을 알면 바로 보기</h2>
      <BirthForm initial={EMPTY} submitLabel="궁합 보기" quiet withGender={false} onSubmit={onType} />
      <p className="fine">{who} 생일은 저장하지 않아요. 링크에도 내 생일 대신 궁합에 쓰는 기운만 담겨요.</p>
    </>
  )
}

function Pair({ outsider, by, kind, me, you, r, onShare, onAgain }: { outsider: boolean; by: EventProps['result']['by']; kind: Pairing; me: Person; you: Person; r: Reading | null; onShare: Props['onShare']; onAgain: () => void }) {
  const who = WHO[kind], couple = kind === 'lover'
  const m = matchOf(me, you, couple)
  useResultLog(kind, by)
  const a = me.traits.me, b = you.traits.me
  const [ta, tb] = [STEM_TEXT[a].topping, STEM_TEXT[b].topping]
  const [na, nb] = outsider ? (a === b ? [`앞 ${ta}`, `뒤 ${tb}`] : [ta, tb]) : ['나', who]
  const fit = (t: string) => t.replaceAll('{a}', na).replaceAll('{b}', nb)
  const text = outsider ? { title: fit(BOND_NEUTRAL[m.bond].title), line: fit(BOND_NEUTRAL[m.bond].line) } : BOND_TEXT[kind][m.bond]
  const link = `${encodePerson(me)}.${encodePerson(you)}`
  useShare(onShare, shareMatch(kind, a, b), '결과 공유하기', link)
  const el = (e: number) => josa(ELEMENTS[e].name, '이/가')
  const fill =
    m.iGet !== null && m.theyGet !== null ? `${na}에게 없는 ${el(m.iGet)} ${nb}에게 있고, ${nb}에게 없는 ${el(m.theyGet)} ${na}에게 있어요. 서로 빈 데를 채워줘요.`
    : m.iGet !== null ? `${na}에게 없는 ${el(m.iGet)} ${nb}에게 넉넉해요. ${outsider ? `같이 있으면 ${na} 쪽이 편해져요.` : '같이 있으면 내가 편해져요.'}`
    : m.theyGet !== null ? `${nb}에게 없는 ${el(m.theyGet)} ${na}에게 넉넉해요. ${outsider ? `${na} 쪽이 힘이 되는 사이예요.` : '내가 힘이 되는 사이예요.'}`
    : '서로 크게 채워줄 빈자리가 없어요. 각자 잘 지내면서 만나는 사이예요.'
  const self = r ? selfOf(r)
    : { yearB: me.chart.year.b, dayS: me.traits.me, timed: me.traits.counts.reduce((a, b) => a + b, 0) === 8, hourB: null, birthYear: null }
  return (
    <>
      <section className="intro">
        <div className="pair">
          {([[na, a], [nb, b]] as const).map(([name, stem]) => (
            <figure key={name}><Cup stem={stem} size={78} /><figcaption>{outsider ? name : `${name} · ${STEM_TEXT[stem].topping}`}</figcaption></figure>
          ))}
        </div>
        <Cup pair={[a, b]} size={160} steam />
        <p>둘이 합치면</p>
        <h1>{comboOf(a, b)}</h1>
        <p className="combo-score"><strong>{m.score}점</strong> {matchWord(m.score)}</p>
      </section>
      <section className="card lines">
        <h2>{text.title}</h2><p>{text.line}</p>
        <h2>같이 지내면</h2><p>{MATCH_DAY[kind][m.day]}</p>
        <h2>채워주는 것</h2><p>{fill}</p>
        <PairElements names={[na, nb]} counts={[me.traits.counts, you.traits.counts]} />
      </section>
      <Compare tab={kind} id={kind + link} self={self} topic={{
        type: 'rank', mark: { name: nb, value: m.score }, score: (chart, traits) => matchOf(me, { chart, traits }, couple).score,
        title: (name, rank) => outsider ? `${josa(na, '이랑/랑')} ${name}의 궁합을 보면\n${josa(nb, '이/가')} ${rank}등이에요` : `나랑 ${name}의 궁합을 보면\n${couple ? '내 애인이' : '이 친구가'} ${rank}등이에요`,
        axis: ['덜 맞음', '잘 맞음'],
      }} />
      <button className="secondary" onClick={onAgain}>{outsider ? '나도 궁합 보기' : couple ? '다시 물어보기' : '다른 친구랑 보기'}</button>
    </>
  )
}
