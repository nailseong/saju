import { useRef, useState, type FormEvent } from 'react'
import { EMPTY, parseBirth, type BirthInput } from '../birth'
import { josa } from '../content'
import { PLACES } from '../engine/calendar'
import { ambiguityOf } from '../engine/saju'
import { FLAVORS, type Tab } from '../flavors'
import { Cup } from './Cup'

const digits = (s: string, n: number) => s.replace(/\D/g, '').slice(0, n)

export function BirthForm({ initial, submitLabel, withGender = true, quiet = false, onSubmit }: {
  initial: BirthInput | null
  submitLabel: string
  withGender?: boolean
  quiet?: boolean // 화면에 더 중요한 버튼이 따로 있을 때
  onSubmit: (v: BirthInput) => void
}) {
  const [v, setV] = useState<BirthInput>(initial ?? EMPTY)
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
  const parsed = parseBirth(v)
  const ask = parsed.ok && parsed.time ? ambiguityOf(parsed.solar, parsed.time, v.place) : null
  const errorOf = (field: 'date' | 'time') =>
    error?.field === field && <p className="error" id={`${field}-error`} role="alert">{error.message}</p>

  return (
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
          {ask?.place && (
            <div className="field ask">
              <label htmlFor="place">시주가 갈리는 시간이에요. 어디서 태어났나요?</label>
              <select id="place" value={v.place} onChange={(e) => set({ place: e.target.value })}>
                {PLACES.map(([name]) => <option key={name}>{name}</option>)}
              </select>
            </div>
          )}
          {ask?.midnight && (
            <div className="field ask">
              <p id="midnight-label">자정 무렵은 날짜를 보는 기준이 둘이에요. 모르면 그대로 두세요.</p>
              <div className="switch wide" role="group" aria-labelledby="midnight-label">
                <button type="button" aria-pressed={!v.midnight} onClick={() => set({ midnight: false })}>자시부터 다음 날</button>
                <button type="button" aria-pressed={v.midnight} onClick={() => set({ midnight: true })}>자정부터 다음 날</button>
              </div>
            </div>
          )}
          {withGender && (
          <div className="label-row gender">
            <span id="gender-label"><b>성별</b> 대운 볼 때만 써요</span>
            <div className="switch" role="group" aria-labelledby="gender-label">
              {(['f', 'm'] as const).map((g) => (
                <button key={g} type="button" aria-pressed={v.gender === g} onClick={() => set({ gender: v.gender === g ? '' : g })}>{g === 'f' ? '여자' : '남자'}</button>
              ))}
            </div>
          </div>
          )}
          <button className={quiet ? 'primary quiet' : 'primary'} type="submit">{submitLabel}</button>
        </form>
  )
}

const GROUPS = [...new Set(FLAVORS.map((f) => f.group))]

/** 맛 고르기 */
export function Menu({ saved, year, onPick, onForget }: {
  saved: BirthInput | null
  year: number
  onPick: (t: Tab) => void
  onForget: () => void
}) {
  const birthday = saved && `${saved.date.slice(0, 4)}.${saved.date.slice(4, 6)}.${saved.date.slice(6)}`
  return (
    <div className="page home">
      <header className="top"><span className="logo">한컵사주</span></header>
      <main>
        <h1 className="ask-flavor">오늘은 무슨 맛?</h1>
        <p className="lead">{birthday ? <>{birthday} {saved.lunar ? '음력' : ''} <a href="#input">생일 바꾸기</a></> : '고르고, 생일 넣고, 물 부으면 끝.'}</p>
        {GROUPS.map((group) => {
          const list = FLAVORS.filter((f) => f.group === group)
          return (
            <section key={group}>
              <h2 className="menu-title">{group}</h2>
              <ul className="menu">
                {list.map((f, i) => {
                  const wide = list.length % 2 === 1 && i === list.length - 1
                  return (
                    <li key={f.id} className={wide ? 'wide' : undefined}>
                      <button className="card" onClick={() => onPick(f.id)}>
                        <Cup flavor={f.id} size={wide ? 84 : 104} />
                        <span><b>{f.id === 'year' ? `${year}년 운세` : f.name}</b><small>{f.taste}</small></span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        <p className="fine">
          생일은 이 기기에만 저장돼요.
          {saved && <button type="button" onClick={onForget}>저장된 생일 지우기</button>}
        </p>
      </main>
    </div>
  )
}

/** 생일 입력 화면 */
export function BirthPage({ saved, flavor, invitedBy, onSubmit }: { saved: BirthInput | null; flavor: Tab; invitedBy?: string; onSubmit: (v: BirthInput) => void }) {
  return (
    <div className="page home">
      <header className="top"><a className="logo" href="#">한컵사주</a><a className="again" href="#">다른 맛 고르기</a></header>
      <main>
        <div className={invitedBy ? 'hero invited' : 'hero'}>
          {invitedBy ? <h1>{josa(invitedBy, '이/가')}<br />궁합을 물어봤어요</h1> : <h1>생일 넣고,<br />물 붓고, 끝.</h1>}
          <Cup flavor={flavor} size={150} steam />
        </div>
        {invitedBy && <p className="lead">내 생일만 넣으면 바로 나와요.</p>}
        <BirthForm initial={saved} submitLabel={invitedBy ? '궁합 보기' : '물 붓기'} onSubmit={onSubmit} />
        <p className="fine">생일은 이 기기에만 저장돼요.</p>
      </main>
    </div>
  )
}
