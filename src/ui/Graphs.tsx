import { ELEMENTS } from '../content'

/** 해마다 점수. 보고 있는 해만 진하게 */
export function YearScores({ data, now }: { data: { year: number; score: number }[]; now: number }) {
  // 점수는 36~98 사이라 30을 바닥으로 두고 그려야 차이가 보인다. 정확한 값은 막대 위에 적는다
  return (
    <div className="years" role="img" aria-label={data.map((d) => `${d.year}년 ${d.score}점`).join(', ')}>
      {data.map((d) => (
        <span key={d.year} className={d.year === now ? 'mine' : ''}>
          <b>{d.score}</b><i style={{ height: `${Math.max(6, (d.score - 30) * 1.15)}px` }} />{d.year}
        </span>
      ))}
    </div>
  )
}

/** 어떤 기운이 앞으로 10년 중 언제 들어오는지. n은 그해 천간·지지 중 몇 개가 그 기운인지(0~2) */
export function PowerYears({ power, data }: { power: string; data: { year: number; n: number }[] }) {
  const on = data.filter((d) => d.n > 0).map((d) => d.year)
  return (
    <figure className="power">
      <figcaption>{power} 기운이 들어오는 해</figcaption>
      <div role="img" aria-label={on.length ? `${on.join(', ')}년` : '앞으로 10년 안에는 없어요'}>
        {data.map((d) => <span key={d.year} className={d.n ? 'on' : ''}><i className={`n${d.n}`} />{String(d.year).slice(2)}</span>)}
      </div>
      <p>{data.some((d) => d.n > 1) ? '색칠한 해에 들어오고, 꽉 찬 해가 제일 진해요.' : '색칠한 해에 들어와요.'}</p>
    </figure>
  )
}

/** 두 사람의 오행 개수를 가운데에서 양쪽으로 */
export function PairElements({ names, counts }: { names: [string, string]; counts: [number[], number[]] }) {
  const top = Math.max(...counts[0], ...counts[1])
  return (
    <div className="versus" role="img" aria-label={ELEMENTS.map((e, i) => `${e.name} ${names[0]} ${counts[0][i]}, ${names[1]} ${counts[1][i]}`).join(' / ')}>
      <p><span>{names[0]}</span><span>{names[1]}</span></p>
      {ELEMENTS.map((e, i) => (
        <div key={e.key} className={`el-${e.key}`}>
          <b>{counts[0][i]}</b><i><u style={{ width: `${(counts[0][i] / top) * 100}%` }} /></i>
          <span>{e.name}</span>
          <i><u style={{ width: `${(counts[1][i] / top) * 100}%` }} /></i><b>{counts[1][i]}</b>
        </div>
      ))}
    </div>
  )
}
