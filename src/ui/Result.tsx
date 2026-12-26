import { useMemo, useState } from 'react'
import type { Reading } from '../birth'
import { binOf, buildCohort, type Cohort, type Group, type Lens } from '../engine/cohort'
import { relationOf, samjaeOf } from '../engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, branchElement, stemElement, tenGodOfStem, yearPillar, type Pillar } from '../engine/saju'
import {
  ADVICE, AGE_TEXT, ANIMALS, ANIMAL_YEAR_TEXT, DOMINANT_TEXT, ELEMENTS, GOD_NAMES, HOUR_TEXT, LACKING_TEXT, NO_LACKING,
  SAMJAE_TEXT, SEASONS, STEM_TEXT, YEAR_COLORS, YEAR_TEXT, balanceText, josa, meetText, scoreWord,
} from '../content'
import { Cup } from './Cup'
import type { Tab } from './App'

type Props = { r: Reading; go: (t: Tab) => void }

const DoDont = ({ yes, no }: { yes: string; no: string }) => (
  <dl className="dodont">
    <div><dt>해요</dt><dd>{yes}</dd></div>
    <div><dt>말아요</dt><dd>{no}</dd></div>
  </dl>
)

export function Me({ r, go }: Props) {
  const { chart, traits } = r
  const text = STEM_TEXT[traits.me]
  const lack = traits.lacking[0]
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

      <section className="card label">
        <h2>원재료 표시</h2>
        <div className="pillars">
          {pillars.map(([name, p]) => (
            <div key={name}>
              <span>{name}</span>
              {p ? (
                <>
                  <b className={`el-${ELEMENTS[stemElement(p.s)].key}`}>{STEMS_HANJA[p.s]}<i>{STEMS[p.s]}</i></b>
                  <b className={`el-${ELEMENTS[branchElement(p.b)].key}`}>{BRANCHES_HANJA[p.b]}<i>{BRANCHES[p.b]}</i></b>
                </>
              ) : <><b className="blank">?</b><b className="blank">?</b></>}
            </div>
          ))}
        </div>
        <ul className="ingredients">
          {ELEMENTS.map((e, i) => (
            <li key={e.key}>
              <span>{e.name}</span>
              <span className="dots" aria-hidden="true">{Array.from({ length: traits.counts[i] }, (_, k) => <i key={k} className={`el-${e.key}`} />)}</span>
              <b>{traits.counts[i]}</b>
            </li>
          ))}
        </ul>
        {!chart.hour && <p className="note">태어난 시간 없이 여섯 글자로 봤어요.{r.onBoundary && ' 절기가 바뀌는 날에 태어나서, 시간을 넣으면 연·월 기둥이 달라질 수 있어요.'}</p>}
      </section>
      <button className="primary" onClick={() => go('year')}>{r.year} 운세 보기</button>
    </>
  )
}

export function Year({ r, go }: Props) {
  const { fortune: f, traits, say } = r
  const yp = yearPillar(r.year)
  const text = YEAR_TEXT[f.god][+traits.strong]
  const [copied, setCopied] = useState('')
  const share = async () => {
    const message = `내 ${r.year}년은 ${f.score}점, "${text.title}"래. 너는?`
    const url = location.origin + location.pathname
    if (navigator.share) {
      try { await navigator.share({ text: message, url }) } catch { /* 공유 창을 닫은 경우 */ }
      return
    }
    try {
      await navigator.clipboard.writeText(`${message} ${url}`)
      setCopied('복사했어요')
    } catch {
      setCopied('복사가 안 됐어요')
    }
  }
  return (
    <>
      <section className="intro">
        <p>{r.year} {STEMS[yp.s]}{BRANCHES[yp.b]}년 · {YEAR_COLORS[stemElement(yp.s)]} {ANIMALS[yp.b]}의 해</p>
        <div className="score"><strong>{f.score}</strong><span>점</span></div>
        <p className="word">{scoreWord(f.score)}</p>
        <h1>{text.title}</h1>
      </section>
      <section className="card lines">
        <h2>큰 흐름 <b className="tag">{GOD_NAMES[f.god]}</b></h2><p>{say(text.line)}</p>
        <h2>기운</h2><p>{balanceText(f.balance)}</p>
        <h2>변화</h2><p>{say(meetText(f.meet))}</p>
      </section>
      <DoDont yes={text.do} no={text.dont} />
      <button className="primary" onClick={() => go('crowd')}>남들은 어떤지 보기</button>
      <button className="secondary" onClick={share}>{copied || '친구에게 보내기'}</button>
    </>
  )
}

const LENSES: Lens[] = ['age', 'animal', 'hour', 'nature']

export function Crowd({ r }: { r: Reading }) {
  const [lens, setLens] = useState<Lens>('age')
  const { chart, traits, fortune, birthYear, say } = r
  const topping = STEM_TEXT[traits.me].topping
  const names: Record<Lens, string> = {
    age: `${String(birthYear).slice(2)}년생`,
    animal: `${ANIMALS[chart.year.b]}띠`,
    hour: chart.hour ? `${BRANCHES[chart.hour.b]}시생` : '같은 생시',
    nature: topping,
  }
  const kinds: Record<Lens, string> = { age: '같은 년생', animal: '같은 띠', hour: '같은 생시', nature: '같은 기운' }
  const cohort = useMemo(
    () => (lens === 'hour' && !chart.hour ? null : buildCohort(lens, chart, birthYear, r.year)),
    [lens, chart, birthYear, r.year],
  )
  const common: Record<Lens, string> = {
    age: AGE_TEXT[(((birthYear - 4) % 10) + 10) % 10 >> 1],
    animal: [ANIMAL_YEAR_TEXT[relationOf(chart.year.b, yearPillar(r.year).b)], SAMJAE_TEXT[samjaeOf(chart.year.b, r.year)]].join(' '),
    hour: chart.hour ? HOUR_TEXT[chart.hour.b] : '',
    nature: STEM_TEXT[traits.me].trait,
  }
  return (
    <>
      <div className="lenses" role="group" aria-label="비교할 사람들">
        {LENSES.map((l) => (
          <button key={l} aria-pressed={l === lens} onClick={() => setLens(l)}><span>{kinds[l]}</span>{l === 'hour' && !chart.hour ? '?' : names[l]}</button>
        ))}
      </div>
      {!cohort ? (
        <section className="card empty">
          <Cup stem={null} size={110} />
          <p>태어난 시간을 넣으면 같은 시간에 태어난 사람들과 비교할 수 있어요.</p>
          <a className="primary" href="#">시간 넣으러 가기</a>
        </section>
      ) : (
        <CohortView key={lens} k={cohort} name={names[lens]} common={say(common[lens])} r={r} score={fortune.score} />
      )}
    </>
  )
}

function CohortView({ k, name, common, r, score }: { k: Cohort; name: string; common: string; r: Reading; score: number }) {
  const rank = Math.min(100, Math.max(1, Math.round(100 - k.higherThan)))
  const diff = score - k.avg
  const top = Math.max(...k.histogram)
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
        <div className="hist" role="img" aria-label={`${name} 점수 분포. 평균 ${k.avg}점, 나는 ${score}점`}>
          {k.histogram.map((n, i) => (
            <span key={i} className={i === binOf(score) ? 'mine' : ''}>
              {i === binOf(score) && <em>나</em>}
              <i style={{ height: `${Math.max(3, (n / top) * 100)}%` }} />
            </span>
          ))}
        </div>
        <div className="axis" aria-hidden="true"><span>쉬어가는 해</span><span>잘 풀리는 해</span></div>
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
