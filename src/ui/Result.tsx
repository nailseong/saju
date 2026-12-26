import { useEffect, useMemo, useState } from 'react'
import type { Reading } from '../birth'
import { binOf, buildCohort, type Cohort, type Group, type Lens } from '../engine/cohort'
import { relationOf, samjaeOf } from '../engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, branchElement, stemElement, tenGodOfBranch, tenGodOfStem, yearPillar, type Pillar } from '../engine/saju'
import {
  ADVICE, AGE_TEXT, DECADE_TEXT, ANIMALS, ANIMAL_YEAR_TEXT, DOMINANT_TEXT, ELEMENTS, GOD_NAMES, HOUR_TEXT, LACKING_TEXT, NO_LACKING,
  SAMJAE_TEXT, SEASONS, STEM_TEXT, YEAR_COLORS, YEAR_TEXT, balanceText, josa, meetText, scoreWord,
} from '../content'
import { Cup } from './Cup'
import { shareCrowd, shareMe, shareYear, type ShareCard } from '../share'
import { Radar } from './Radar'

export type Props = { r: Reading; onShare: (card: ShareCard) => void }
/** 이 화면의 공유 카드를 아래 공유 버튼에 알려준다 */
export const useShare = (onShare: Props['onShare'], card: ShareCard) => useEffect(() => onShare(card), [onShare, card.id])

export const DoDont = ({ yes, no }: { yes: string; no: string }) => (
  <dl className="dodont">
    <div><dt>해요</dt><dd>{yes}</dd></div>
    <div><dt>말아요</dt><dd>{no}</dd></div>
  </dl>
)

export function Me({ r, onShare }: Props) {
  const { chart, traits } = r
  const text = STEM_TEXT[traits.me]
  const lack = traits.lacking[0]
  useShare(onShare, shareMe(traits.me, traits.strong))
  const advice = ADVICE[traits.me][+traits.strong]
  const pillars: [string, Pillar | null][] = [['시', chart.hour], ['일', chart.day], ['월', chart.month], ['연', chart.year]]
  return (
    <>
      <section className="intro">
        <Cup stem={traits.me} size={176} steam label={`${text.topping} 컵`} />
        <h1>{text.title[+traits.strong]}</h1>
        <p>{STEMS[traits.me]}{'목화토금수'[stemElement(traits.me)]} · {text.image}</p>
      </section>

      <section className="card lines">
        <h2>기본 맛</h2><p>{text.trait}</p>
        <h2>진한 맛 <b className={`tag el-${ELEMENTS[traits.dominant].key}`}>{ELEMENTS[traits.dominant].name} {traits.counts[traits.dominant]}</b></h2>
        <p>{DOMINANT_TEXT[traits.dominant]}</p>
        <h2>빠진 맛 {lack !== undefined && <b className={`tag el-${ELEMENTS[lack].key}`}>{ELEMENTS[lack].name} 0</b>}</h2>
        <p>{lack === undefined ? NO_LACKING : LACKING_TEXT[lack]}</p>
      </section>

      <DoDont yes={advice.do} no={advice.dont} />

      <DecadeCard r={r} />

      <section className="card label">
        <h2>내 컵에 든 재료</h2>
        <Radar counts={traits.counts} />
        <p className="radar-note">
          {josa(ELEMENTS[traits.dominant].name, '이/가')} 제일 진하고, {traits.lacking.length ? `${josa(traits.lacking.map((e) => ELEMENTS[e].name).join('·'), '은/는')} 안 들었어요.` : '빠진 재료는 없어요.'}
        </p>
        <details>
          <summary>사주 글자로 보기</summary>
        <div className="pillars">
          {pillars.map(([name, p]) => (
            <div key={name}>
              <span>{name}</span>
              {p ? (
                <>
                  <span>{name === '일' ? '나' : GOD_NAMES[tenGodOfStem(traits.me, p.s)]}</span>
                  <b className={`el-${ELEMENTS[stemElement(p.s)].key}`}>{STEMS_HANJA[p.s]}<i>{STEMS[p.s]}</i></b>
                  <b className={`el-${ELEMENTS[branchElement(p.b)].key}`}>{BRANCHES_HANJA[p.b]}<i>{BRANCHES[p.b]}</i></b>
                  <span>{GOD_NAMES[tenGodOfBranch(traits.me, p.b)]}</span>
                </>
              ) : <><span>모름</span><b className="blank">?</b><b className="blank">?</b><span>모름</span></>}
            </div>
          ))}
        </div>
        </details>
        {!chart.hour && <p className="note">태어난 시간 없이 여섯 글자로 봤어요.{r.onBoundary && ' 절기가 바뀌는 날에 태어나서, 시간을 넣으면 연·월 기둥이 달라질 수 있어요.'}</p>}
      </section>
      <CrowdPeek r={r} about="nature" />
    </>
  )
}

function DecadeCard({ r }: { r: Reading }) {
  if (!r.daeun) {
    return <a className="card hint" href="#input/me">성별을 넣으면 지금의 10년(대운)도 볼 수 있어요 <b>넣기</b></a>
  }
  const list = r.daeun.decades
  const i = list.findIndex((d) => r.year >= d.from && r.year <= d.to)
  const name = (p: Pillar) => STEMS[p.s] + BRANCHES[p.b]
  if (i < 0) {
    return (
      <section className="card lines">
        <h2>지금의 10년</h2>
        <p>{r.year < list[0].from ? `첫 대운은 ${list[0].from}년 ${name(list[0].pillar)}부터예요. 그전까지는 타고난 사주대로 흘러가요.` : '열 번의 대운을 모두 지났어요.'}</p>
      </section>
    )
  }
  const now = list[i], next = list[i + 1]
  const late = r.year - now.from >= 5 // 앞 5년은 천간, 뒤 5년은 지지를 본다
  const god = late ? tenGodOfBranch(r.traits.me, now.pillar.b) : tenGodOfStem(r.traits.me, now.pillar.s)
  return (
    <section className="card lines">
      <h2>지금의 10년 <b className="tag">{now.from}~{now.to}</b></h2>
      <p>{DECADE_TEXT[god >> 1][+r.traits.strong]}</p>
      <p className="note">{name(now.pillar)} 대운의 {late ? '뒤' : '앞'} 5년이에요.{next && ` ${next.from}년에 ${name(next.pillar)} 대운으로 바뀌어요.`}</p>
    </section>
  )
}

export function Year({ r, onShare }: Props) {
  const { fortune: f, traits, say } = r
  const yp = yearPillar(r.year)
  const text = YEAR_TEXT[f.god][+traits.strong]
  useShare(onShare, shareYear(r.year, f.god, traits.strong))
  return (
    <>
      <section className="intro">
        <p>{r.year} {STEMS[yp.s]}{BRANCHES[yp.b]}년 · {YEAR_COLORS[stemElement(yp.s)]} {ANIMALS[yp.b]}의 해</p>
        <div className="score"><strong>{f.score}</strong><span>점</span></div>
        <p className="word">{scoreWord(f.score)}</p>
        <h1>{text.title}</h1>
      </section>
      <section className="card lines">
        <h2>큰 흐름</h2><p>{say(text.line)}</p>
        <h2>기운</h2><p>{balanceText(f.balance)}</p>
        <h2>변화</h2><p>{say(meetText(f.meet))}</p>
      </section>
      <DoDont yes={text.do} no={text.dont} />
      <CrowdPeek r={r} about="year" />
    </>
  )
}

const LENSES: Lens[] = ['age', 'animal', 'hour', 'nature']

const KINDS: Record<Lens, string> = { age: '같은 년생', animal: '같은 띠', hour: '같은 생시', nature: '같은 기운' }

function useCohort(r: Reading) {
  const [lens, setLens] = useState<Lens>('age')
  const { chart, traits, birthYear, year } = r
  const names: Record<Lens, string> = {
    age: `${String(birthYear).slice(2)}년생`,
    animal: `${ANIMALS[chart.year.b]}띠`,
    hour: chart.hour ? `${BRANCHES[chart.hour.b]}시생` : '?',
    nature: STEM_TEXT[traits.me].topping,
  }
  const cohort = useMemo(
    () => (lens === 'hour' && !chart.hour ? null : buildCohort(lens, chart, birthYear, year)),
    [lens, chart, birthYear, year],
  )
  return { lens, setLens, names, cohort }
}

function LensPicker({ lenses, lens, names, onPick }: { lenses: Lens[]; lens: Lens; names: Record<Lens, string>; onPick: (l: Lens) => void }) {
  return (
    <div className="lenses" role="group" aria-label="비교할 사람들">
      {lenses.map((l) => <button key={l} aria-pressed={l === lens} onClick={() => onPick(l)}><span>{KINDS[l]}</span>{names[l]}</button>)}
    </div>
  )
}

/** 결과 아래에 이어붙이는 한 장짜리 비교. nature는 타고난 기운, year는 올해 점수를 견준다. */
function CrowdPeek({ r, about }: { r: Reading; about: 'nature' | 'year' }) {
  const { lens, setLens, names, cohort: k } = useCohort(r)
  if (!k) return null
  const mine = r.traits.dominant
  const same = Math.round(k.dominantShare[mine])
  const top = Math.max(...k.dominantShare)
  return (
    <section className="card peek">
      <LensPicker lenses={r.chart.hour ? LENSES : LENSES.filter((l) => l !== 'hour')} lens={lens} names={names} onPick={setLens} />
      {about === 'year' ? (
        <>
          <h2>{names[lens]} 100명 중 {rankOf(k)}번째로 잘 풀려요</h2>
          <Histogram k={k} name={names[lens]} score={r.fortune.score} />
        </>
      ) : (
        <>
          <h2>{names[lens]} 100명 중 {same < 1 ? '1명도 안 되게' : `${same}명이`} 나처럼 {josa(ELEMENTS[mine].name, '이/가')} 제일 많아요</h2>
          <div className="shares" role="img" aria-label={ELEMENTS.map((e, i) => `${e.name} ${Math.round(k.dominantShare[i])}명`).join(', ')}>
            {ELEMENTS.map((e, i) => (
              <span key={e.key} className={i === mine ? 'mine' : ''}>
                <b>{Math.round(k.dominantShare[i])}</b><i style={{ height: `${Math.max(4, (k.dominantShare[i] / top) * 56)}px` }} />{e.name}
              </span>
            ))}
          </div>
        </>
      )}
      <p className="note">실제 이용자가 아니라 가능한 사주를 모두 계산한 결과예요.</p>
    </section>
  )
}

export function Crowd({ r, onShare }: Props) {
  const { lens, setLens, names, cohort } = useCohort(r)
  const { chart, traits, fortune, birthYear, say } = r
  const rank = cohort && rankOf(cohort)
  useShare(onShare, rank ? shareCrowd(rank, r.year) : shareYear(r.year, fortune.god, traits.strong))
  const common: Record<Lens, string> = {
    age: AGE_TEXT[(((birthYear - 4) % 10) + 10) % 10 >> 1],
    animal: [ANIMAL_YEAR_TEXT[relationOf(chart.year.b, yearPillar(r.year).b)], SAMJAE_TEXT[samjaeOf(chart.year.b, r.year)]].join(' '),
    hour: chart.hour ? HOUR_TEXT[chart.hour.b] : '',
    nature: STEM_TEXT[traits.me].trait,
  }
  return (
    <>
      <LensPicker lenses={LENSES} lens={lens} names={names} onPick={setLens} />
      {!cohort ? (
        <section className="card empty">
          <Cup stem={null} size={110} />
          <p>태어난 시간을 넣으면 같은 시간에 태어난 사람들과 비교할 수 있어요.</p>
          <a className="primary" href="#input/crowd">시간 넣으러 가기</a>
        </section>
      ) : (
        <CohortView key={lens} k={cohort} name={names[lens]} common={say(common[lens])} r={r} score={fortune.score} />
      )}
    </>
  )
}

const rankOf = (k: Cohort) => Math.min(100, Math.max(1, Math.round(100 - k.higherThan)))

function Histogram({ k, name, score }: { k: Cohort; name: string; score: number }) {
  const top = Math.max(...k.histogram)
  return (
    <div>
      <div className="hist" role="img" aria-label={`${name} 점수 분포. 평균 ${k.avg}점, 나는 ${score}점`}>
        {k.histogram.map((n, i) => (
          <span key={i} className={i === binOf(score) ? 'mine' : ''}>
            {i === binOf(score) && <em>나</em>}
            <i style={{ height: `${Math.max(3, (n / top) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="axis" aria-hidden="true"><span>쉬어가는 해</span><span>잘 풀리는 해</span></div>
    </div>
  )
}

function CohortView({ k, name, common, r, score }: { k: Cohort; name: string; common: string; r: Reading; score: number }) {
  const rank = rankOf(k)
  const diff = score - k.avg
  const mine = r.traits.dominant
  const usual = k.dominantShare.indexOf(Math.max(...k.dominantShare))
  const pct = (n: number) => (n < 1 ? '1% 미만' : `${Math.round(n)}%`)

  // 가장 좋은 쪽, 내가 속한 쪽, 가장 쉬어가는 쪽. 겹치면 중간에서 채운다
  const me = k.groups.find((g) => g.key === k.myGroup)!
  const groups = k.groups.filter((g) => g === me || g.share >= 1) // 너무 드문 묶음은 뺀다
  const best = groups[0], last = groups[groups.length - 1]
  const picks = new Set<Group>([best, me, last])
  for (const g of groups.slice(Math.floor(groups.length / 2))) if (picks.size < 3) picks.add(g)
  const neighbors = groups.filter((g) => picks.has(g))

  const label = (g: Group) =>
    k.lens === 'age' ? `기운 ${g.key % 2 ? '센' : '여린'} ${STEM_TEXT[g.key >> 1].topping}`
    : k.lens === 'animal' ? `${SEASONS[g.key]}에 태어난 ${name}`
    : k.lens === 'hour' ? `${name} ${ANIMALS[g.key]}띠`
    : `${josa(ELEMENTS[g.key].name, '이/가')} 많은 ${name}`
  const story = (g: Group) => {
    if (k.lens === 'animal' || k.lens === 'hour') {
      const n = Math.round(g.good / 10)
      return n === 0 ? '대부분 천천히 가는 해예요' : n === 10 ? '거의 다 잘 풀려요' : `10명 중 ${n}명은 잘 풀려요`
    }
    const stem = k.lens === 'age' ? g.key >> 1 : r.traits.me
    const strong = g === me ? r.traits.strong : g.strong
    return YEAR_TEXT[tenGodOfStem(stem, yearPillar(r.year).s)][+strong].short
  }
  const badge = (g: Group) => [g === best && '제일 잘 풀려요', g === last && '천천히 가요', g === me && '나도 여기'].filter(Boolean) as string[]

  return (
    <>
      <section className="card rank">
        <p>{name} 100명을 잘 풀리는 순서로 세우면</p>
        <h1>나는 {rank}번째</h1>
        <Histogram k={k} name={name} score={score} />
        <p className="versus"><span>평균 <b>{k.avg}점</b></span><span>나 <b>{score}점</b></span><span>{diff === 0 ? '딱 평균' : <b>{diff > 0 ? '+' : '−'}{Math.abs(diff)}</b>}</span></p>
      </section>

      <section className="card lines">
        <h2>우리의 공통점</h2><p>{common}</p>
        <h2>{mine === usual ? '나도 비슷한 점' : '내가 다른 점'}</h2>
        <p>
          {mine === usual
            ? `${josa(ELEMENTS[mine].name, '이/가')} 제일 많은 사람이 가장 흔한데(${pct(k.dominantShare[mine])}), 나도 그래요.`
            : `보통은 ${josa(ELEMENTS[usual].name, '이/가')} 제일 많아요(${pct(k.dominantShare[usual])}). 나는 ${josa(ELEMENTS[mine].name, '이/가')} 제일 많고, 이런 사람은 ${pct(k.dominantShare[mine])}예요.`}
        </p>
      </section>

      <section className="neighbors">
        <h2>같은 {name}, 다른 {r.year}년</h2>
        <ul>
          {neighbors.map((g) => (
            <li key={g.key} className={g === me ? 'card is-me' : 'card'}>
              {(k.lens === 'age' || k.lens === 'nature') && <Cup stem={k.lens === 'age' ? g.key >> 1 : r.traits.me} size={54} />}
              <div>
                <p className="badges">{badge(g).map((b) => <span key={b}>{b}</span>)}</p>
                <h3>{label(g)}</h3>
                <p>{story(g)}</p>
              </div>
              <strong>{g.avg}<small>점</small></strong>
            </li>
          ))}
        </ul>
      </section>
      <p className="fine">
        실제 이용자 통계가 아니에요. 조건이 같은 생년월일시 조합 {k.size.toLocaleString('ko-KR')}개를 모두 계산한 결과이고, 카드 점수는 평균이에요.
        {k.lens !== 'age' && ' 1960~2019년생 기준이에요.'}
        {k.lens === 'animal' && r.chart.sajuYear !== r.birthYear && ` 입춘 전에 태어나서 사주로는 ${ANIMALS[r.chart.year.b]}띠예요.`}
      </p>
    </>
  )
}
