import { useEffect } from 'react'
import type { Reading } from '../birth'
import type { Shown } from '../show'
import type { Lens } from '../engine/cohort'
import { fortuneOf, relationOf, samjaeOf } from '../engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, branchElement, stemElement, tenGodOfBranch, tenGodOfStem, yearPillar, type Pillar } from '../engine/saju'
import {
  AGE_TEXT, DECADE_TEXT, ANIMALS, ANIMAL_YEAR_TEXT, DOMINANT_TEXT, ELEMENTS, FLAVOR, GOD_NAMES, GOD_YEAR, HOUR_TEXT, LACKING_TEXT, NO_LACKING,
  SAMJAE_TEXT, STEM_TEXT, YEAR_COLORS, YEAR_TEXT, balanceText, josa, meetText, recipeOf, scoreWord,
} from '../content'
import { Cup } from './Cup'
import type { Tab } from '../flavors'
import { shareMe, shareYear, type ShareCard } from '../share'
import { Compare, selfOf, useSeen } from './Compare'
import { YearScores } from './Graphs'
import { Radar } from './Radar'
import { Deep } from './Deep'
import { MeMix, MixCards } from './Mix'
import { Read } from './Read'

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
  const text = STEM_TEXT[traits.me]
  const lack = traits.lacking[0]
  const letters = traits.counts.reduce((a, b) => a + b, 0) === 8 ? '여덟' : '여섯'
  useShare(onShare, shareMe(traits.me, traits.strong))
  const pillars: [string, Pillar | null][] = [['시', chart.hour], ['일', chart.day], ['월', chart.month], ['연', chart.year]]
  return (
    <>
      <section className="intro">
        <Cup stem={traits.me} size={176} steam label={`${text.topping} 컵`} />
        <h1>{text.title[+traits.strong]}</h1>
        <p>{STEMS[traits.me]}{'목화토금수'[stemElement(traits.me)]} · {text.image}</p>
      </section>

      <MeMix r={r} />

      <section className="card lines">
        <h2>기본 맛</h2><Read text={`${text.trait} ${text.more[+traits.strong]}`} />
        <h2>진한 맛 <b className={`tag el-${ELEMENTS[traits.dominant].key}`}>{ELEMENTS[traits.dominant].name} {traits.counts[traits.dominant]}</b></h2>
        <Read text={`${letters} 글자 중에 ${josa(ELEMENTS[traits.dominant].name, '이/가')} ${traits.counts[traits.dominant]}개예요. ${DOMINANT_TEXT[traits.dominant]}`} />
        <h2>빠진 맛 {lack !== undefined && <b className={`tag el-${ELEMENTS[lack].key}`}>{ELEMENTS[lack].name} 0</b>}</h2>
        <Read text={lack === undefined ? NO_LACKING : `${letters} 글자 중에 ${josa(ELEMENTS[lack].name, '은/는')} 하나도 없어요. ${LACKING_TEXT[lack]}`} />
      </section>

      <Recipe r={r} />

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

const Colors = ({ of }: { of: [string, string][] }) => <>{of.map(([name, hex]) => <span key={name}><i style={{ background: hex }} />{name}</span>)}</>

function Recipe({ r }: { r: Shown }) {
  const box = useSeen('me', 'recipe_view')
  const { good, much, why } = recipeOf(r.traits), yes = FLAVOR[good], no = FLAVOR[much]
  return (
    <section ref={box} className="card lines">
      <h2>{r.guest ? '이 컵' : '내 컵'} 더 맛있게 먹는 법</h2>
      <table className="recipe">
        <thead><tr><td /><th scope="col">넣으면 꿀맛<b className={`tag el-${ELEMENTS[good].key}`}>{ELEMENTS[good].name}</b></th><th scope="col">많이 넣으면 텁텁<b className={`tag el-${ELEMENTS[much].key}`}>{ELEMENTS[much].name}</b></th></tr></thead>
        <tbody>
          <tr><th scope="row">컵 색</th><td><Colors of={yes.colors} /></td><td><Colors of={no.colors} /></td></tr>
          <tr><th scope="row">먹는 곳</th><td>{yes.place}</td><td>{no.place}</td></tr>
          <tr><th scope="row">곁들임</th><td>{yes.food}</td><td>{no.much}</td></tr>
        </tbody>
      </table>
      <Read text={why} />
    </section>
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
      <Read text={DECADE_TEXT[god >> 1][+r.traits.strong]} />
      <p className="note">{name(now.pillar)} 대운의 {late ? '뒤' : '앞'} 5년이에요.{next && ` ${next.from}년에 ${name(next.pillar)} 대운으로 바뀌어요.`}</p>
    </section>
  )
}

export function Year({ r, onShare }: Props) {
  const { fortune: f, traits, say } = r
  const yp = yearPillar(r.year)
  const text = YEAR_TEXT[f.god][+traits.strong]
  const { chart, birthYear } = r
  const common: Record<Lens, string> = {
    age: birthYear === null ? '' : AGE_TEXT[(((birthYear - 4) % 10) + 10) % 10 >> 1],
    animal: [ANIMAL_YEAR_TEXT[relationOf(chart.year.b, yp.b)], SAMJAE_TEXT[samjaeOf(chart.year.b, r.year)]].join(' ').trim(),
    hour: chart.hour ? HOUR_TEXT[chart.hour.b] : '',
    nature: STEM_TEXT[traits.me].brief, all: '',
  }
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
        <h2>큰 흐름</h2><Read text={say(`${GOD_YEAR[f.god]} ${text.line}`)} />
        <h2>기운</h2><Read text={say(balanceText(f.balance))} />
        <h2>변화</h2><Read text={say(meetText(f.meet))} />
      </section>
      {!r.guest && <section className="card peek">
        <p className="peek-title">해마다 이렇게 흘러요</p>
        <YearScores now={r.year} data={r.scores.map((score, i) => ({ year: r.year - 1 + i, score }))} />
      </section>}
      <Deep tab="year" r={r} />
      <MixCards tab="year" r={r} />
      <DoDont yes={text.do} no={text.dont} />
      <Compare tab="year" self={selfOf(r)} topic={{
        type: 'rank', mark: { name: r.guest ? '친구' : '나', value: f.score }, score: (c, t) => fortuneOf(c, t, r.year).score,
        title: (name, rank) => `${name} 중 ${rank}번째로 잘 풀려요`, axis: ['쉬어가는 해', '잘 풀리는 해'], more: (lens) => say(common[lens]),
      }} />
    </>
  )
}
