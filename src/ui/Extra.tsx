import { useEffect, useState } from 'react'
import { EMPTY, parseBirth, readSaju, type BirthInput, type Reading } from '../birth'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { relationOf } from '../engine/fortune'
import { decodePerson, encodePerson, matchOf, type Person } from '../engine/match'
import { branchElement, stemElement, tenGodOfBranch, yearPillar, type Traits } from '../engine/saju'
import {
  BOND_NEUTRAL, BOND_TEXT, FILL_TEXT, IDOL_NEUTRAL, LEVELS, LOVE_STYLE, LOVE_TIP, WORK_PLACE, WORK_STYLE, WORK_YEAR, WORRIES, bondWhy, comboOf, flavorOf, matchDay, loveYear, matchWord, scoreWhy,
  type Pairing, type WorryId,
} from '../flavors'
import { track, useResultLog, type EventProps } from '../log'
import { levelOf, powerOf } from '../show'
import { shareAsk, shareLove, shareMatch, shareWorry } from '../share'
import { Compare, selfOf } from './Compare'
import { Cup } from './Cup'
import { PairElements, PowerYears } from './Graphs'
import { BirthForm } from './Home'
import { PairDeep, TopicMonths } from './Deep'
import { lookOf, mixOf } from '../mix'
import { Blend } from './Mix'
import { Read } from './Read'
import { DoDont, SHARE, useShare, type Props } from './Result'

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
      <Blend tab="love" r={r} main={{ ask: '연애할 때', title: r.birth ? lookOf(mixOf(r)!, 'love').say[0] : '타고난 연애의 밑국물', text: style.line }} />
      <section className="card lines">
        <h2>{r.year}년에는</h2>
        <Read text={say(loveYear(relationOf(chart.day.b, yearPillar(r.year).b), star))} />
        {!r.guest && <TopicMonths tab="love" r={r} />}
      </section>
      <DoDont yes={tip.do} no={tip.dont} />
      <Compare tab="love" guest={!!r.guest} self={selfOf(r)} topic={{
        type: 'share', size: 10, mine: god, key: (c) => tenGodOfBranch(c.day.s, c.day.b), what: '이런 연애를 해요', more: commonest(LOVE_STYLE, god),
      }} />
    </>
  )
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
      <Blend tab={id} r={r} main={job === null
        ? { ask: '타고난 맛', title: r.birth ? lookOf(mixOf(r)!, id).say[0] : `${w.power} 기운이 ${LEVELS[level]}`, text: w.me[level] }
        : { ask: '일할 때', title: WORK_STYLE[job].title, text: `${WORK_STYLE[job].line} ${w.me[level]}`, tail: { ask: '맞는 자리', title: r.birth ? lookOf(mixOf(r)!, id).say[0] : '이런 일이 맞아요', text: WORK_PLACE[traits.dominant] } }} />
      <section className="card lines">
        <h2>{r.year}년에는</h2><Read text={r.say(answer.line)} />
        <PowerYears power={w.power} data={Array.from({ length: 10 }, (_, k) => ({ year: r.year + k, n: yearGroups(r, r.year + k).filter((g) => g === w.group).length }))} />
        <TopicMonths tab={id} r={r} />
      </section>
      {job !== null && <DoDont yes={jobYear.do} no={jobYear.dont} />}
      <Compare tab={id} guest={!!r.guest} self={selfOf(r)} topic={job !== null
        ? { type: 'share', size: 10, mine: job, key: (c) => tenGodOfBranch(c.day.s, c.month.b), what: '이런 식으로 일해요', more: commonest(WORK_STYLE, job) }
        : !r.guest ? {
          type: 'rank', mark: { name: '나', value: powerOf(traits, w.group) }, score: (_, t) => powerOf(t, w.group), axis: ['약함', '강함'],
          title: (who, rank) => `${who} 중\n${w.power} 기운이 ${rank}번째로 세요`, more: () => '글자 수에 태어난 계절까지 넣어서 따졌어요.',
        }
        // 공유 링크에는 생일이 드러나지 않게 세 단계만 담겨 있어 등수를 낼 수 없다
        : { type: 'share', size: 3, mine: level, key: (_, t) => levelOf(t, w.group), what: `${w.power} 기운이 ${LEVELS[level]}`, names: ['없음', '적당', '많음'] }} />
    </>
  )
}

const WHO: Record<Pairing, string> = { match: '친구', lover: '애인', idol: '최애' }

/**
 * 궁합. 링크의 arg로 들어오는 경우가 둘 있다.
 * - 코드 하나: 상대가 나에게 물어본 것. 내 생일만 있으면 바로 결과가 나온다.
 * - 코드 둘(보낸 사람.상대): 결과를 보내온 것. 내 생일이 없어도 볼 수 있다. 여는 사람이 둘 중 하나가 아닐 수도 있어서
 *   저장된 내 생일이 둘 중 하나와 같을 때만 "나"라고 부르고, 아니면 토핑 이름으로 부른다.
 */
export function MatchView({ kind, r, arg, onShare }: { kind: Pairing; r: Reading | null; arg: string; onShare: Props['onShare'] }) {
  const [typed, setTyped] = useState<BirthInput | null>(null) // 상대 생일과 이름은 저장하지 않는다
  const [name, setName] = useState('')
  const [first, second] = arg.split('.').map(decodePerson)
  const mine = r && encodePerson(r)
  let me: Person | null = r, you: Person | null = null
  let outsider = false // 결과 링크를 연 사람이 둘 중 누구인지 모를 때
  if (first && second) {
    ;[me, you] = kind !== 'idol' && mine === encodePerson(second) ? [second, first] : [first, second]
    outsider = mine !== encodePerson(me)
  }
  else if (first && kind !== 'idol' && mine !== encodePerson(first)) you = first
  else if (typed) {
    const p = parseBirth(typed)
    if (p.ok) you = readSaju(p.solar, p.time, undefined, typed)
  }
  const by = second ? 'reply' : you && !typed ? 'invited' : 'typed'
  if (me && you) return <Pair name={typed && kind === 'idol' ? name : ''} outsider={outsider} by={by} kind={kind} me={me} you={you} r={mine === encodePerson(me) ? r : null} onShare={onShare} onAgain={() => { setTyped(null); location.hash = kind; scrollTo(0, 0) }} />
  const onType = (v: BirthInput) => { setTyped(v); scrollTo(0, 0) }
  if (kind === 'idol') return r && <AskIdol name={name} onName={setName} onShare={onShare} onType={onType} />
  return r && <Ask kind={kind} r={r} onShare={onShare} onType={onType} />
}

/** 최애에게는 링크를 보낼 수 없으니 생일을 직접 넣는다. 유명인 목록은 두지 않는다 */
function AskIdol({ name, onName, onShare, onType }: { name: string; onName: (v: string) => void; onShare: Props['onShare']; onType: (v: BirthInput) => void }) {
  useEffect(() => track('ask_view', { tab: 'idol' }), [])
  useShare(onShare, null)
  return (
    <>
      <section className="intro">
        <Cup flavor="idol" size={140} steam />
        <h1>최애 생일이 언제예요?</h1>
        <p>아이돌도 배우도 캐릭터도 다 돼요.</p>
      </section>
      <div className="card field">
        <div className="label-row"><label htmlFor="idol-name">최애 이름 <small>안 넣어도 돼요</small></label></div>
        <input id="idol-name" className="nick" autoComplete="off" maxLength={10} placeholder="최애" value={name} onChange={(e) => onName(e.target.value)} />
      </div>
      <BirthForm initial={{ ...EMPTY, unknownTime: true }} submitLabel="궁합 보기" withGender={false} onSubmit={onType} />
      <p className="fine">이름과 생일은 이 화면에서만 써요. 저장하지 않고 링크에도 안 담겨요.</p>
    </>
  )
}

function Ask({ kind, r, onShare, onType }: { kind: 'match' | 'lover'; r: Reading; onShare: Props['onShare']; onType: (v: BirthInput) => void }) {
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

function Pair({ name, outsider, by, kind, me, you, r, onShare, onAgain }: { name: string; outsider: boolean; by: EventProps['result']['by']; kind: Pairing; me: Person; you: Person; r: Reading | null; onShare: Props['onShare']; onAgain: () => void }) {
  const who = name.trim() || WHO[kind], couple = kind === 'lover', idol = kind === 'idol'
  const m = matchOf(me, you, couple)
  useResultLog(kind, by)
  const a = me.traits.me, b = you.traits.me, why = scoreWhy(m)
  const [ta, tb] = [STEM_TEXT[a].topping, STEM_TEXT[b].topping]
  const [na, nb] = outsider && idol ? [ta, who] : outsider ? (a === b ? [`앞 ${ta}`, `뒤 ${tb}`] : [ta, tb]) : ['나', who]
  const fit = (t: string) => t.replaceAll('{a}', na).replaceAll('{b}', nb)
  const bond = (!outsider ? BOND_TEXT[kind] : idol ? IDOL_NEUTRAL : BOND_NEUTRAL)[m.bond]
  const text = { title: fit(bond.title), line: `${bondWhy(a, b, m.bond, na, nb)} ${fit(bond.line)}` }
  const link = `${encodePerson(me)}.${encodePerson(you)}`
  useShare(onShare, shareMatch(kind, a, b), SHARE, link, outsider)
  const is = (n: string) => (n === '나' ? '내가' : josa(n, '이/가'))
  const fillOne = (e: number, x: string, y: string) => `${x}에게 하나도 없는 ${josa(ELEMENTS[e].name, '이/가')} ${y}에게는 넉넉해요. ${FILL_TEXT[e].replace('{x}', is(x)).replace('{y}', is(y))}`
  const fill = [m.iGet !== null && fillOne(m.iGet, na, nb), m.theyGet !== null && fillOne(m.theyGet, nb, na)].filter(Boolean).join(' ') + (idol && m.theyGet !== null ? ' 물론 최애는 아직 모르지만요.' : '')
    || (idol ? '서로 없는 기운을 채워주는 사이는 아니에요. 그런데도 이만큼 좋아한다면 사주가 아니라 순수한 취향이에요. 취향은 이길 수가 없어요.' : '한쪽에 없는 걸 다른 쪽이 넉넉히 채워주는 사이는 아니에요. 서로가 없으면 안 되는 관계라기보다, 각자 잘 살면서 만나는 관계예요. 상대가 채워주길 기다리면 서운해지니 필요한 건 말로 하세요.')
  const self = r ? selfOf(r)
    : { yearB: me.chart.year.b, dayS: me.traits.me, timed: me.traits.counts.reduce((a, b) => a + b, 0) === 8, hourB: null, birthYear: null }
  return (
    <>
      <section className="intro">
        <div className="pair">
          {([[na, a], [nb, b]] as const).map(([name, stem]) => (
            <figure key={name}><Cup stem={stem} size={78} /><figcaption>{outsider && !(idol && name === nb) ? name : `${name} · ${STEM_TEXT[stem].topping}`}</figcaption></figure>
          ))}
        </div>
        <Cup pair={[a, b]} size={160} steam />
        <p>둘이 합치면</p>
        <h1>{comboOf(a, b)}</h1>
        <p className="combo-score"><strong>{m.score}점</strong> {matchWord(m.score)}</p>
        {why.up.length + why.down.length > 0 && <ul className="why" aria-label="점수를 올리고 깎은 것">{why.up.map((t) => <li key={t}><b aria-label="올림">+</b>{t}</li>)}{why.down.map((t) => <li key={t} className="down"><b aria-label="깎음">−</b>{t}</li>)}</ul>}
      </section>
      <section className="card lines">
        <h2>{text.title}</h2><Read text={text.line} />
        <h2>{idol ? '덕질하면' : '같이 지내면'}</h2><Read text={matchDay(kind, m.day)} />
        <h2>채워주는 것</h2><Read text={fill} />
        <PairElements names={[na, nb]} counts={[me.traits.counts, you.traits.counts]} />
      </section>
      <PairDeep kind={kind} a={me} b={you} names={[na, nb]} />
      <Compare tab={kind} id={kind + link + who} self={self} topic={{
        type: 'rank', mark: { name: idol ? na : nb, value: m.score }, axis: ['덜 맞음', '잘 맞음'],
        // 최애 궁합은 내 또래 팬들과 나를, 나머지는 상대를 다른 사람들과 견준다
        score: (chart, traits) => (idol ? matchOf({ chart, traits }, you) : matchOf(me, { chart, traits }, couple)).score,
        title: (peers, rank) =>
          idol ? `${josa(nb, '이랑/랑')} ${peers}의 궁합을 보면\n${outsider ? josa(na, '이/가') : '내가'} ${rank}등이에요`
          : outsider ? `${josa(na, '이랑/랑')} ${peers}의 궁합을 보면\n${josa(nb, '이/가')} ${rank}등이에요`
          : `나랑 ${peers}의 궁합을 보면\n${couple ? '내 애인이' : '이 친구가'} ${rank}등이에요`,
      }} />
      {!outsider && <button className="secondary" onClick={onAgain}>{idol ? '다른 최애랑 보기' : couple ? '다시 물어보기' : '다른 친구랑 보기'}</button>}
    </>
  )
}
