import { useContext, useEffect } from 'react'
import type { Reading } from '../birth'
import type { Shown } from '../show'
import type { Lens } from '../engine/cohort'
import { fortuneOf, relationOf, samjaeOf } from '../engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, branchElement, stemElement, tenGodOfBranch, tenGodOfStem, yearPillar, type Pillar } from '../engine/saju'
import {
  ADVICE, AGE_TEXT, DECADE_TEXT, ANIMALS, ANIMAL_YEAR_TEXT, DOMINANT_TEXT, ELEMENTS, GOD_NAMES, HOUR_TEXT, LACKING_TEXT, NO_LACKING,
  SAMJAE_TEXT, STEM_TEXT, YEAR_COLORS, YEAR_TEXT, balanceText, josa, meetText, scoreWord,
} from '../content'
import { Cup } from './Cup'
import type { Tab } from '../flavors'
import { HOT_ADVICE, HOT_DECADE, HOT_DOMINANT, HOT_LACKING, HOT_ME, HOT_NO_LACKING, HOT_YEAR, hotBalance, hotMeet, hotScoreWord } from '../spicy'
import { shareHotMe, shareHotYear, shareMe, shareYear, type ShareCard } from '../share'
import { Compare, selfOf } from './Compare'
import { YearScores } from './Graphs'
import { Radar } from './Radar'
import { Hot } from './heat'

export const SHARE = '지금 본 결과 공유하기'
/** 공유 버튼에 넘기는 것. hash는 링크에 실을 값인데, 혼자 보는 결과는 Page가 채운다. viewer면 남의 결과를 보는 중이라 공유 대신 '나도 먹어보기'가 나온다 */
export type Shared = { card: ShareCard; label: string; hash: string; viewer?: boolean }
/** r.guest가 있으면 친구가 보여준 결과다. 생일과 여덟 글자를 모르니 그런 칸은 뺀다 */
export type Props = { r: Shown; tab: Tab; onShare: (s: Shared | null) => void }
export const useShare = (onShare: Props['onShare'], card: ShareCard | null, label = SHARE, hash = '', viewer = false) =>
  useEffect(() => onShare(card && { card, label, hash, viewer }), [onShare, card?.id, label, hash, viewer])

export const DoDont = ({ yes, no }: { yes: string; no: string }) => (
  <dl className="dodont">
    <div><dt>해요</dt><dd>{yes}</dd></div>
    <div><dt>말아요</dt><dd>{no}</dd></div>
  </dl>
)

export function Me({ r, onShare }: Props) {
  const { chart, traits } = r
  const hot = useContext(Hot)
  const text = STEM_TEXT[traits.me]
  const lack = traits.lacking[0]
  useShare(onShare, hot ? shareHotMe(traits.me) : shareMe(traits.me, traits.strong))
  const advice = hot ? HOT_ADVICE[traits.me] : ADVICE[traits.me][+traits.strong]
  const pillars: [string, Pillar | null][] = [['시', chart.hour], ['일', chart.day], ['월', chart.month], ['연', chart.year]]
  return (
    <>
      <section className="intro">
        <Cup stem={traits.me} size={176} steam label={`${text.topping} 컵`} />
        <h1>{hot ? HOT_ME[traits.me].title : text.title[+traits.strong]}</h1>
        <p>{STEMS[traits.me]}{'목화토금수'[stemElement(traits.me)]} · {text.image}</p>
      </section>

      <section className="card lines">
        <h2>기본 맛</h2><p>{hot ? HOT_ME[traits.me].line : text.trait}</p>
        <h2>진한 맛 <b className={`tag el-${ELEMENTS[traits.dominant].key}`}>{ELEMENTS[traits.dominant].name} {traits.counts[traits.dominant]}</b></h2>
        <p>{(hot ? HOT_DOMINANT : DOMINANT_TEXT)[traits.dominant]}</p>
        <h2>빠진 맛 {lack !== undefined && <b className={`tag el-${ELEMENTS[lack].key}`}>{ELEMENTS[lack].name} 0</b>}</h2>
        <p>{lack === undefined ? (hot ? HOT_NO_LACKING : NO_LACKING) : (hot ? HOT_LACKING : LACKING_TEXT)[lack]}</p>
      </section>

      <DoDont yes={advice.do} no={advice.dont} />

      {!r.guest && <DecadeCard r={r} />}

      <section className="card label">
        <h2>{r.guest ? '컵에 든 재료' : '내 컵에 든 재료'}</h2>
        <Radar counts={traits.counts} />
        <p className="radar-note">
          {josa(ELEMENTS[traits.dominant].name, '이/가')} 제일 진하고, {traits.lacking.length ? `${josa(traits.lacking.map((e) => ELEMENTS[e].name).join('·'), '은/는')} 안 들었어요.` : '빠진 재료는 없어요.'}
        </p>
        {!r.guest && <details>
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
        </details>}
        {!r.guest && !chart.hour && <p className="note">태어난 시간 없이 여섯 글자로 봤어요.{r.onBoundary && ' 절기가 바뀌는 날에 태어나서, 시간을 넣으면 연·월 기둥이 달라질 수 있어요.'}</p>}
      </section>
      <Compare tab="me" guest={!!r.guest} self={selfOf(r)} topic={{
        type: 'share', size: 5, mine: traits.dominant, key: (_, t) => t.dominant, what: `${josa(ELEMENTS[traits.dominant].name, '이/가')} 제일 많아요`, names: ELEMENTS.map((e) => e.name),
      }} />
    </>
  )
}

function DecadeCard({ r }: { r: Reading }) {
  const hot = useContext(Hot)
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
      <p>{hot ? HOT_DECADE[god >> 1] : DECADE_TEXT[god >> 1][+r.traits.strong]}</p>
      <p className="note">{name(now.pillar)} 대운의 {late ? '뒤' : '앞'} 5년이에요.{next && ` ${next.from}년에 ${name(next.pillar)} 대운으로 바뀌어요.`}</p>
    </section>
  )
}

export function Year({ r, onShare }: Props) {
  const { fortune: f, traits, say } = r
  const yp = yearPillar(r.year)
  const hot = useContext(Hot)
  const text = hot ? HOT_YEAR[f.god >> 1][+traits.strong] : YEAR_TEXT[f.god][+traits.strong]
  const { chart, birthYear } = r
  const theirs = (t: string) => (r.guest ? t.replace('내 사주', '사주').replace('나와 가장', '본인과 가장') : t)
  const common: Record<Lens, string> = {
    age: birthYear === null ? '' : AGE_TEXT[(((birthYear - 4) % 10) + 10) % 10 >> 1],
    animal: [ANIMAL_YEAR_TEXT[relationOf(chart.year.b, yp.b)], SAMJAE_TEXT[samjaeOf(chart.year.b, r.year)]].join(' ').trim(),
    hour: chart.hour ? HOUR_TEXT[chart.hour.b] : '',
    nature: hot ? HOT_ME[traits.me].line : STEM_TEXT[traits.me].trait,
  }
  useShare(onShare, hot ? shareHotYear(r.year, f.god >> 1, traits.strong) : shareYear(r.year, f.god, traits.strong))
  return (
    <>
      <section className="intro">
        <p>{r.year} {STEMS[yp.s]}{BRANCHES[yp.b]}년 · {YEAR_COLORS[stemElement(yp.s)]} {ANIMALS[yp.b]}의 해</p>
        <div className="score"><strong>{f.score}</strong><span>점</span></div>
        <p className="word">{(hot ? hotScoreWord : scoreWord)(f.score)}</p>
        <h1>{text.title}</h1>
      </section>
      <section className="card lines">
        <h2>큰 흐름</h2><p>{say(text.line)}</p>
        <h2>기운</h2><p>{hot ? hotBalance(f.balance) : theirs(balanceText(f.balance))}</p>
        <h2>변화</h2><p>{say(hot ? hotMeet(f.meet) : theirs(meetText(f.meet)))}</p>
      </section>
      {!r.guest && <section className="card peek">
        <p className="peek-title">해마다 이렇게 흘러요</p>
        <YearScores now={r.year} data={r.scores.map((score, i) => ({ year: r.year - 1 + i, score }))} />
      </section>}
      <DoDont yes={text.do} no={text.dont} />
      <Compare tab="year" self={selfOf(r)} topic={{
        type: 'rank', mark: { name: r.guest ? '친구' : '나', value: f.score }, score: (c, t) => fortuneOf(c, t, r.year).score,
        title: (name, rank) => `${name} 중 ${rank}번째로 잘 풀려요`, axis: ['쉬어가는 해', '잘 풀리는 해'], more: (lens) => say(common[lens]),
      }} />
    </>
  )
}
