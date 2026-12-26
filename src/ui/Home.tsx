import { useRef, useState, type FormEvent } from 'react'
import { EMPTY, parseBirth, type BirthInput } from '../birth'
import { Cup } from './Cup'

const digits = (s: string, n: number) => s.replace(/\D/g, '').slice(0, n)

export function Home({ saved, onSubmit, onForget }: {
  saved: BirthInput | null
  onSubmit: (v: BirthInput) => void
  onForget: () => void
}) {
  const [v, setV] = useState<BirthInput>(saved ?? EMPTY)
  const [error, setError] = useState<{ field: 'date' | 'time'; message: string } | null>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const timeRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<BirthInput>) => { setV({ ...v, ...patch }); setError(null) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const p = parseBirth(v)
    if (p.ok) return onSubmit(v)
    setError(p)
    ;(p.field === 'date' ? dateRef : timeRef).current?.focus()
  }
  const errorOf = (field: 'date' | 'time') =>
    error?.field === field && <p className="error" id={`${field}-error`} role="alert">{error.message}</p>

  return (
    <div className="page home">
      <header className="top"><span className="logo">한컵사주</span></header>
      <main>
        <div className="hero">
          <h1>생일 넣고,<br />물 붓고, 끝.</h1>
          <Cup stem={null} size={156} steam />
        </div>
        <form className="card form" onSubmit={submit} noValidate>
          <div className="field">
            <div className="label-row">
              <label htmlFor="date">생년월일</label>
              <div className="switch" role="group" aria-label="달력 종류">
                <button type="button" aria-pressed={!v.lunar} onClick={() => set({ lunar: false, leap: false })}>양력</button>
                <button type="button" aria-pressed={v.lunar} onClick={() => set({ lunar: true })}>음력</button>
              </div>
            </div>
            <input
              id="date" ref={dateRef} inputMode="numeric" autoComplete="off" placeholder="19950821" value={v.date}
              aria-invalid={error?.field === 'date'} aria-describedby={error?.field === 'date' ? 'date-error' : undefined}
              onChange={(e) => {
                const date = digits(e.target.value, 8)
                set({ date })
                if (date.length === 8 && v.date.length < 8 && !v.unknownTime && !v.time) timeRef.current?.focus()
              }}
            />
            {v.lunar && (
              <label className="check"><input type="checkbox" checked={v.leap} onChange={(e) => set({ leap: e.target.checked })} />윤달에 태어났어요</label>
            )}
            {errorOf('date')}
          </div>
          <div className="field">
            <div className="label-row">
              <label htmlFor="time">태어난 시간</label>
              <button type="button" className="unknown" aria-pressed={v.unknownTime} onClick={() => set({ unknownTime: !v.unknownTime, time: '' })}>몰라요</button>
            </div>
            <input
              id="time" className={v.unknownTime ? 'muted' : undefined} ref={timeRef} inputMode="numeric" autoComplete="off" value={v.time}
              placeholder={v.unknownTime ? '시간 없이 볼게요' : '1530 (오후 3시 30분)'}
              aria-invalid={error?.field === 'time'} aria-describedby={error?.field === 'time' ? 'time-error' : undefined}
              onChange={(e) => set({ time: digits(e.target.value, 4), unknownTime: false })}
            />
            {errorOf('time')}
          </div>
          <button className="primary" type="submit">물 붓기</button>
        </form>
        <p className="fine">
          생일은 이 기기에만 저장돼요.
          {saved && <button type="button" onClick={() => { onForget(); setV(EMPTY); setError(null) }}>저장된 생일 지우기</button>}
        </p>
      </main>
    </div>
  )
}
