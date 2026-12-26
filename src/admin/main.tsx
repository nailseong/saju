import { StrictMode, useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '../fonts/fonts.css'
import './admin.css'
import { LOG_API, STAFF, skipMe } from '../log'
import { analyze, clean, dayOf, dayStart, type Rate, type Report, type Row, type Step } from './metrics'

const TOKEN = 'hancup.admin'
const PERIODS = [['오늘', 1], ['7일', 7], ['30일', 30], ['전체', 0]] as const
const pct = (r: Rate) => (r.of ? Math.round((r.hit / r.of) * 100) : 0)
const ENOUGH = 20 // 이보다 적으면 비율로 판단하지 않는다

/** 핵심 지표와 "먹힌다"고 볼 기준. 기준은 출시 전에 정한 가설이라 숫자가 쌓이면 고친다 */
const KPIS: { id: keyof Report['kpi']; name: string; ask: string; unit: '%' | '개'; goal: number; count: (r: Rate) => string }[] = [
  { id: 'finish', name: '완주율', ask: '들어온 사람이 자기 결과까지 봤나?', unit: '%', goal: 60, count: (r) => `${r.of}명 중 ${r.hit}명` },
  { id: 'share', name: '공유율', ask: '결과를 본 사람이 보내고 싶어 했나?', unit: '%', goal: 20, count: (r) => `${r.of}명 중 ${r.hit}명` },
  { id: 'invite', name: '초대 성공률', ask: '링크를 연 사람도 자기 결과를 봤나?', unit: '%', goal: 40, count: (r) => `${r.of}명 중 ${r.hit}명` },
  { id: 'tabs', name: '1인당 맛 개수', ask: '하나 보고 또 먹고 싶어 했나?', unit: '개', goal: 2.5, count: (r) => `${r.of}명이 ${r.hit}가지` },
  { id: 'back', name: '재방문율', ask: '다른 날 다시 왔나?', unit: '%', goal: 10, count: (r) => `하루 지난 ${r.of}명 중 ${r.hit}명` },
]

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN))
  const [rows, setRows] = useState<Row[] | null>(null)
  const [at, setAt] = useState(0)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState<number>(7)
  const [staff, setStaff] = useState(() => !!localStorage.getItem(STAFF))

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch(`${LOG_API}/events`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.status === 401) { localStorage.removeItem(TOKEN); setToken(null); return }
      if (!res.ok) throw new Error()
      setRows(clean((await res.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row)))
      setAt(Date.now()); setError('')
    } catch { setError('서버에 닿지 않아요. 맥미니가 켜져 있는지 확인해 주세요.') }
  }, [token])
  useEffect(() => { void load(); const id = setInterval(load, 60_000); return () => clearInterval(id) }, [load])

  const mark = (v: boolean) => { setStaff(v); void skipMe(v).then(load) }
  useEffect(() => { if (staff) void skipMe() }, []) // 로그인하기 전에 쌓인 이 기기의 기록도 뺀다
  const report = useMemo(() => rows && analyze(rows, period ? dayStart(dayOf(at) - period + 1) : 0, at), [rows, period, at])

  if (!token) return <Login onDone={(t) => { localStorage.setItem(TOKEN, t); setToken(t); mark(true) }} />
  return (
    <main>
      <header>
        <h1>한컵사주 어드민</h1>
        <div className="tools">
          <div className="switch" role="group" aria-label="기간">
            {PERIODS.map(([name, d]) => <button key={name} aria-pressed={d === period} onClick={() => setPeriod(d)}>{name}</button>)}
          </div>
          <label><input type="checkbox" checked={staff} onChange={(e) => mark(e.target.checked)} />이 기기는 기록에서 빼기</label>
          <button className="text" onClick={() => { void fetch(`${LOG_API}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {}); localStorage.removeItem(TOKEN); setToken(null) }}>로그아웃</button>
        </div>
      </header>
      <SkipLink />
      {error && <p className="alert" role="alert">{error}</p>}
      {!report ? !error && <p className="quiet">불러오는 중이에요.</p> : <Dashboard r={report} at={at} />}
    </main>
  )
}

/** 카톡 안 브라우저처럼 어드민에 로그인하기 어려운 곳에서 내 기록을 빼는 링크 */
function SkipLink() {
  const url = new URL(`${import.meta.env.BASE_URL}?mine=1`, location.origin).href
  const [done, setDone] = useState(false)
  return (
    <p className="quiet">
      카톡 안에서 보는 내 기록도 빼려면 이 링크를 나와의 채팅에 보내고 카톡에서 한 번 여세요. 다른 사람에게 보내면 그 사람 기록이 빠져요.{' '}
      <button className="text" onClick={() => { void navigator.clipboard.writeText(url).then(() => setDone(true), () => prompt('이 주소를 복사하세요', url)) }}>{done ? '복사했어요' : '내 기록 빼기 링크 복사'}</button>
    </p>
  )
}

function Login({ onDone }: { onDone: (token: string) => void }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(`${LOG_API}/login`, { method: 'POST', body: JSON.stringify({ password: pw }) })
      const j = await res.json()
      if (res.ok) onDone(j.token)
      else setError(j.error)
    } catch { setError('서버에 닿지 않아요. 맥미니가 켜져 있는지 확인해 주세요.') }
  }
  return (
    <form className="card login" onSubmit={submit}>
      <h1>한컵사주 어드민</h1>
      <label htmlFor="pw">비밀번호</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      {error && <p className="alert" role="alert">{error}</p>}
      <button className="go" type="submit">들어가기</button>
    </form>
  )
}

const Card = ({ title, note, wide, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) => (
  <section className={wide ? 'card wide' : 'card'}><h2>{title}</h2>{note && <p className="quiet">{note}</p>}{children}</section>
)

function Verdict({ ok, enough }: { ok: boolean; enough: boolean }) {
  return !enough ? <span className="verdict">… 더 모아야 해요</span> : ok ? <span className="verdict good">✓ 기준 넘음</span> : <span className="verdict low">▼ 기준 아래</span>
}

function Dashboard({ r, at }: { r: Report; at: number }) {
  const v = r.kpi.viral, viral = v.of ? v.hit / v.of : 0
  return (
    <>
      <p className="quiet">{new Date(at).toLocaleTimeString('ko-KR')} 기준 · 방문자 {r.visitors}명 · 기록 {r.rows.toLocaleString('ko-KR')}개 · 1분마다 새로고침</p>
      <div className="grid">
        <section className="card hero">
          <div>
            <h2>바이럴 계수</h2>
            <p className="quiet">결과를 본 한 사람이, 자기 결과까지 보는 새 사람을 몇 명 데려왔나</p>
          </div>
          <strong>{viral.toFixed(2)}</strong>
          <p>{v.of}명이 새 사람 {v.hit}명을 데려왔어요 <Verdict ok={viral >= 0.3} enough={v.of >= ENOUGH} /></p>
          <p className="quiet">0.3을 넘으면 입소문이 도는 것, 1을 넘으면 광고 없이 저절로 커지는 것으로 봐요.</p>
        </section>
        {KPIS.map((k) => {
          const x = r.kpi[k.id], value = k.unit === '%' ? pct(x) : x.of ? x.hit / x.of : 0
          return (
            <section className="card kpi" key={k.id}>
              <h2>{k.name}</h2>
              <p className="quiet">{k.ask}</p>
              <strong>{x.of ? (k.unit === '%' ? value : value.toFixed(1)) : '–'}<small>{x.of ? k.unit : ''}</small></strong>
              <p>{k.count(x)}</p>
              <p><Verdict ok={value >= k.goal} enough={x.of >= ENOUGH} /> <span className="quiet">기준 {k.goal}{k.unit}</span></p>
            </section>
          )
        })}

        <Card title="처음 온 사람은 어디서 나가나" note="앞 단계를 모두 거친 사람 수예요."><Funnel steps={r.funnel} unit="명" /></Card>
        <Card title="궁합 물어보기는 돌아오나" note="보낸 링크 하나하나가 어디까지 갔는지예요."><Funnel steps={r.invite} unit="개" /></Card>
        <Card title="공유한 결과가 퍼지나" note="결과를 공유한 링크 하나하나가 어디까지 갔는지예요."><Funnel steps={r.spread} unit="개" /></Card>
        <Card title="단톡방 라면은 퍼지나" note={`냄비 ${r.pots.made}개에 ${r.pots.joined}명이 들어왔어요. 제일 큰 냄비는 ${r.pots.biggest}명이에요.`}><Funnel steps={r.room} unit="개" /></Card>

        <Card title="매운맛이 먹히나" note={`결과를 본 ${r.eaters.of}명 중 ${r.eaters.hit}명이 매운맛을 먹었어요.`} wide>
          <table>
            <thead><tr><th>맛</th><th>결과 본 횟수</th><th>공유한 횟수</th><th>공유 비율</th></tr></thead>
            <tbody>{r.heat.map((h, i) => <tr key={i}><th scope="row">{i ? '매운맛' : '순한맛'}</th><td>{h.of}번</td><td>{h.hit}번</td><td>{h.of ? `${pct(h)}%` : '–'}</td></tr>)}</tbody>
          </table>
        </Card>

        <Card title="날짜별" wide>
          <div className="trio">
            {([['visitors', '방문자', '명'], ['viewers', '결과 본 사람', '명'], ['shares', '공유', '번']] as const).map(([key, name, unit]) => (
              <Bars key={key} title={name} unit={unit} data={r.daily.map((d) => ({ day: d.day, n: d[key] }))} />
            ))}
          </div>
        </Card>

        <Card title="어떤 맛이 인기 있나" wide>
          <div className="scroll">
            <table>
              <thead><tr><th>맛</th><th>본 사람</th><th>공유한 사람</th><th>비교까지 본 사람</th><th>매운맛 먹은 사람</th><th>1인당 머문 시간</th></tr></thead>
              <tbody>
                {r.tabs.map((t) => (
                  <tr key={t.id}>
                    <th scope="row">{t.name}</th>
                    <td><Meter n={t.viewers} top={r.tabs[0].viewers} /></td>
                    <td>{t.sharers}명{t.viewers > 0 && <small> {pct({ hit: t.sharers, of: t.viewers })}%</small>}</td>
                    <td>{t.compared}명{t.viewers > 0 && <small> {pct({ hit: t.compared, of: t.viewers })}%</small>}</td>
                    <td>{t.spicy}명{t.viewers > 0 && <small> {pct({ hit: t.spicy, of: t.viewers })}%</small>}</td>
                    <td>{t.sec}초</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="어디서 왔나"><List items={r.sources} unit="번" /></Card>
        <Card title="무엇으로 봤나"><List items={r.devices} unit="번" /></Card>
        <Card title="막히는 곳">
          <dl>
            <div><dt>생일을 잘못 넣음</dt><dd>{r.friction.dateErrors}번</dd></div>
            <div><dt>시간을 잘못 넣음</dt><dd>{r.friction.timeErrors}번</dd></div>
            <div><dt>태어난 시간 모름</dt><dd>{pct(r.friction.noTime)}% <small>{r.friction.noTime.of}번 중 {r.friction.noTime.hit}번</small></dd></div>
            <div><dt>성별 넣음</dt><dd>{pct(r.friction.gender)}% <small>{r.friction.gender.of}번 중 {r.friction.gender.hit}번</small></dd></div>
            <div><dt>공유 누르고 그만둠</dt><dd>{pct(r.friction.cancelled)}% <small>{r.friction.cancelled.of}번 중 {r.friction.cancelled.hit}번</small></dd></div>
          </dl>
        </Card>
        <Card title="화면 오류">{r.errors.length ? <List items={r.errors} unit="번" /> : <p className="quiet">없어요.</p>}</Card>

        <Card title="최근 방문 따라가기" note="한 줄이 한 번의 방문이에요. 이름 대신 임의로 붙은 네 글자로 구분해요." wide>
          <ul className="visits">
            {r.visits.map((x) => (
              <li key={x.id}>
                <p><b>{x.who}</b> {x.fresh ? '처음 옴' : '다시 옴'} · {x.from} · {x.device} · {new Date(x.start).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                <p className="steps">{x.steps.join(' → ') || '바로 나감'}</p>
              </li>
            ))}
            {!r.visits.length && <li className="quiet">아직 방문이 없어요.</li>}
          </ul>
        </Card>
      </div>
    </>
  )
}

const Meter = ({ n, top }: { n: number; top: number }) => <span className="meter"><i style={{ width: `${top ? (n / top) * 120 : 0}px` }} /><b>{n}명</b></span>

function Funnel({ steps, unit }: { steps: Step[]; unit: string }) {
  const top = steps[0].n
  // 바로 앞 단계에서 가장 많이 빠진 곳
  const loss = steps.map((s, i) => (i ? steps[i - 1].n - s.n : 0)), worst = Math.max(...loss)
  return (
    <ol className="funnel">
      {steps.map((s, i) => (
        <li key={s.name}>
          <span>{s.name}</span><span><b>{s.n}{unit}</b>{i > 0 && steps[i - 1].n > 0 && <small> 앞 단계의 {Math.round((s.n / steps[i - 1].n) * 100)}%</small>}</span>
          <i><u style={{ width: `${top ? (s.n / top) * 100 : 0}%` }} /></i>
          {worst > 0 && loss[i] === worst && loss.indexOf(worst) === i && <em>▼ 여기서 제일 많이 나가요 ({worst}{unit})</em>}
        </li>
      ))}
    </ol>
  )
}

const dayName = (day: number) => { const d = new Date(day * 86_400_000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}` }

function Bars({ title, unit, data }: { title: string; unit: string; data: { day: number; n: number }[] }) {
  const [on, setOn] = useState<number | null>(null)
  const top = Math.max(1, ...data.map((d) => d.n)), last = data[data.length - 1]
  const now = data[on ?? data.length - 1] ?? last
  return (
    <figure>
      <figcaption>{title} <b>{now.n}{unit}</b> <small>{dayName(now.day)}</small></figcaption>
      <div className="bars" onPointerLeave={() => setOn(null)}>
        {data.map((d, i) => (
          <button key={d.day} aria-label={`${dayName(d.day)} ${d.n}${unit}`} className={on === i ? 'on' : ''} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}>
            <i style={{ height: `${(d.n / top) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="axis"><span>{dayName(data[0].day)}</span>{data.length > 1 && <span>{dayName(last.day)}</span>}</div>
    </figure>
  )
}

function List({ items, unit }: { items: { name: string; n: number }[]; unit: string }) {
  const all = items.reduce((a, x) => a + x.n, 0)
  if (!all) return <p className="quiet">아직 없어요.</p>
  return <dl>{items.slice(0, 8).map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.n}{unit} <small>{Math.round((x.n / all) * 100)}%</small></dd></div>)}</dl>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
