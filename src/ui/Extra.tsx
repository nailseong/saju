import { useState } from 'react'
import { EMPTY, parseBirth, readSaju, type BirthInput, type Reading } from '../birth'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { relationOf } from '../engine/fortune'
import { matchOf } from '../engine/match'
import { branchElement, stemElement, tenGodOfBranch, yearPillar } from '../engine/saju'
import {
  BOND_TEXT, LOVE_ME, LOVE_STAR, LOVE_STYLE, LOVE_TIP, LOVE_YEAR, MATCH_DAY, WORK_PLACE, WORK_STYLE, WORK_YEAR, WORRIES, matchWord,
} from '../flavors'
import { Cup } from './Cup'
import { BirthForm } from './Home'
import { DoDont, useShare, type Props } from './Result'

/** 올해 들어오는 기운 묶음: 0 비겁 1 식상 2 재성 3 관성 4 인성 */
function yearGroups(r: Reading): number[] {
  const yp = yearPillar(r.year), mine = stemElement(r.traits.me)
  return [stemElement(yp.s), branchElement(yp.b)].map((e) => (e - mine + 5) % 5)
}

export function Love({ r, onShare }: Props) {
  const { chart, traits, gender, say } = r
  const style = LOVE_STYLE[tenGodOfBranch(traits.me, chart.day.b)]
  const tip = LOVE_TIP[stemElement(traits.me)]
  // 전통 이론에서 인연으로 보는 기운: 여자는 관성, 남자는 재성
  const star = gender !== '' && yearGroups(r).includes(gender === 'f' ? 3 : 2)
  useShare(onShare, `내 연애 스타일은 "${style.title}"래. 너는?`)
  return (
    <>
      <section className="intro">
        <Cup flavor="love" size={150} steam />
        <h1>{style.title}</h1>
      </section>
      <section className="card lines">
        <h2>연애할 때 나</h2><p>{LOVE_ME[traits.me]} {style.line}</p>
        <h2>{r.year}년 애정운</h2>
        <p>{say(LOVE_YEAR[relationOf(chart.day.b, yearPillar(r.year).b)])}{star && ` ${LOVE_STAR}`}</p>
      </section>
      <DoDont yes={tip.do} no={tip.dont} />
    </>
  )
}

export function Work({ r, onShare }: Props) {
  const { chart, traits, say } = r
  const style = WORK_STYLE[tenGodOfBranch(traits.me, chart.month.b)]
  const now = WORK_YEAR[yearGroups(r)[0]][+traits.strong]
  useShare(onShare, `일할 때 나는 "${style.title}"래. 너는?`)
  return (
    <>
      <section className="intro">
        <Cup flavor="work" size={150} steam />
        <h1>{style.title}</h1>
      </section>
      <section className="card lines">
        <h2>일할 때 나</h2><p>{style.line}</p>
        <h2>맞는 자리</h2><p>{WORK_PLACE[traits.dominant]}</p>
        <h2>{r.year}년 직장운</h2><p>{say(now.line)}</p>
      </section>
      <DoDont yes={now.do} no={now.dont} />
    </>
  )
}

export function Worry({ r, onShare }: Props) {
  const [pick, setPick] = useState<number | null>(null)
  const w = pick === null ? null : WORRIES[pick]
  const mine = w ? r.traits.counts[(stemElement(r.traits.me) + w.group) % 5] - (w.group === 0 ? 1 : 0) : 0 // 나 자신은 빼고 센다
  const answer = w && w.now[+yearGroups(r).includes(w.group)]
  useShare(onShare, w && answer ? `"${w.q}" 물어봤더니 "${answer.title}"래. 너도 물어봐.` : '고민을 고르면 사주로 짧게 답해줘. 너도 물어봐.')
  return (
    <>
      <section className="intro">
        <Cup flavor="worry" size={answer ? 110 : 150} steam />
        <h1>{answer ? answer.title : '무슨 고민이에요?'}</h1>
      </section>
      {w && answer && (
        <section className="card lines">
          <h2>내 사주로 보면</h2><p>{w.me[mine <= 0 ? 0 : mine <= 2 ? 1 : 2]}</p>
          <h2>{r.year}년에는</h2><p>{r.say(answer.line)}</p>
          {pick === WORRIES.length - 1 && <p className="note solo">많이 힘든 날은 혼자 견디지 말고 <a href="tel:109">109</a>에 전화하세요. 24시간 들어줘요.</p>}
        </section>
      )}
      <div className="worries" role="group" aria-label="고민 고르기">
        {WORRIES.map((x, i) => <button key={x.q} aria-pressed={i === pick} onClick={() => { setPick(i); scrollTo(0, 0) }}>{x.q}</button>)}
      </div>
    </>
  )
}

export function MatchView({ r, onShare }: Props) {
  // 친구 생일은 저장하지 않는다
  const [friend, setFriend] = useState<BirthInput | null>(null)
  const p = friend && parseBirth(friend)
  const f = friend && p?.ok ? readSaju(p.solar, p.time, undefined, friend) : null
  const m = f && matchOf(r, f)
  const [a, b] = [r, f].map((x) => x && STEM_TEXT[x.traits.me].topping)
  useShare(onShare, m ? `우리 궁합 ${m.score}점! ${a}랑 ${josa(b!, '은/는')} "${BOND_TEXT[m.bond].title}"래.` : '우리 궁합 몇 점인지 보자. 너도 생일 넣어봐.')
  if (!f || !m) {
    return (
      <>
        <section className="intro">
          <Cup flavor="match" size={130} steam />
          <h1>친구 생일은요?</h1>
        </section>
        <BirthForm initial={EMPTY} submitLabel="궁합 보기" withGender={false} onSubmit={(v) => { setFriend(v); scrollTo(0, 0) }} />
        <p className="fine">친구 생일은 저장하지 않아요.</p>
      </>
    )
  }
  const el = (e: number) => josa(ELEMENTS[e].name, '이/가')
  const fill =
    m.iGet !== null && m.theyGet !== null ? `나에게 없는 ${el(m.iGet)} 친구에게 있고, 친구에게 없는 ${el(m.theyGet)} 나에게 있어요. 서로 빈 데를 채워줘요.`
    : m.iGet !== null ? `나에게 없는 ${el(m.iGet)} 친구에게 넉넉해요. 같이 있으면 내가 편해져요.`
    : m.theyGet !== null ? `친구에게 없는 ${el(m.theyGet)} 나에게 넉넉해요. 내가 힘이 되는 사이예요.`
    : '서로 크게 채워줄 빈자리가 없어요. 각자 잘 지내면서 만나는 사이예요.'
  return (
    <>
      <section className="intro">
        <div className="pair"><figure><Cup stem={r.traits.me} size={124} /><figcaption>나 · {a}</figcaption></figure><figure><Cup stem={f.traits.me} size={124} /><figcaption>친구 · {b}</figcaption></figure></div>
        <div className="score"><strong>{m.score}</strong><span>점</span></div>
        <p className="word">{matchWord(m.score)}</p>
        <h1>{BOND_TEXT[m.bond].title}</h1>
      </section>
      <section className="card lines">
        <h2>둘 사이</h2><p>{BOND_TEXT[m.bond].line}</p>
        <h2>같이 지내면</h2><p>{MATCH_DAY[m.day]}</p>
        <h2>채워주는 것</h2><p>{fill}</p>
      </section>
      <button className="secondary" onClick={() => { setFriend(null); scrollTo(0, 0) }}>다른 친구랑 보기</button>
    </>
  )
}
