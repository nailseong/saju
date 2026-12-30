import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EMPTY, parseBirth, type BirthInput } from '../birth'
import { DEFAULT_PLACE, KOREA, WORLD } from '../engine/calendar'
import { ambiguityOf, isKorea } from '../engine/saju'
import { FLAVORS, type Tab } from '../menu'
import { track } from '../log'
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
  const [error, setError] = useState<{ field: 'date' | 'time' | 'place' | 'name'; message: string } | null>(null)
  const [abroad, setAbroad] = useState(!isKorea(v.place))
  const dateRef = useRef<HTMLInputElement>(null)
  const timeRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<BirthInput>) => { setV((old) => ({ ...old, ...patch })); setError(null) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const p = parseBirth(v)
    if (p.ok && abroad && isKorea(v.place)) {
      track('form_error', { field: 'place' })
      return setError({ field: 'place', message: '태어난 나라를 골라주세요.' })
    }
    if (p.ok) return onSubmit(v)
    setError(p)
    track('form_error', { field: p.field })
    ;({ date: dateRef, time: timeRef, name: nameRef })[p.field].current?.focus()
  }
  const parsed = parseBirth(v)
  const ask = parsed.ok && parsed.time ? ambiguityOf(parsed.solar, parsed.time, v.place) : null
  const errorOf = (field: 'date' | 'time' | 'place' | 'name') =>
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
          <div className="field">
            <div className="label-row flat">
              <span id="abroad-label"><b>태어난 곳</b></span>
              <div className="switch" role="group" aria-labelledby="abroad-label">
                <button type="button" aria-pressed={!abroad} onClick={() => { setAbroad(false); if (!isKorea(v.place)) set({ place: DEFAULT_PLACE }) }}>한국</button>
                <button type="button" aria-pressed={abroad} onClick={() => setAbroad(true)}>외국</button>
              </div>
            </div>
            {abroad && (
              <div className="ask">
                <p>시간은 태어난 곳의 현지 시간으로 넣어주세요.</p>
                <WorldPicker place={isKorea(v.place) ? '' : v.place} onPick={(place) => set({ place })} />
                {errorOf('place')}
              </div>
            )}
            {!abroad && ask?.place && (
              <div className="ask">
                <p>지역에 따라 결과가 갈리는 시간이에요. 어디서 태어났나요?</p>
                <KoreaPicker place={v.place} onPick={(place) => set({ place })} />
              </div>
            )}
          </div>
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
            <span id="gender-label"><b>성별</b> 10년 흐름 볼 때 써요</span>
            <div className="switch" role="group" aria-labelledby="gender-label">
              {(['f', 'm'] as const).map((g) => (
                <button key={g} type="button" aria-pressed={v.gender === g} onClick={() => set({ gender: v.gender === g ? '' : g })}>{g === 'f' ? '여자' : '남자'}</button>
              ))}
            </div>
          </div>
          )}
          {withGender && (
            <div className="field">
              <div className="label-row"><label htmlFor="name">이름 <small>안 넣어도 돼요</small></label></div>
              <input
                id="name" ref={nameRef} autoComplete="off" placeholder="한글 이름" value={v.name}
                aria-invalid={error?.field === 'name'} aria-describedby={error?.field === 'name' ? 'name-error' : undefined}
                onChange={(e) => set({ name: e.target.value.slice(0, 12) })}
              />
              {errorOf('name')}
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
  useEffect(() => track('menu', {}), [])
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
          생일과 이름은 이 기기에만 저장돼요. 더 맛있게 고치려고 익명 이용 기록을 남겨요.
          {saved && <button type="button" onClick={onForget}>저장된 생일 지우기</button>}
        </p>
      </main>
    </div>
  )
}

function KoreaPicker({ place, onPick }: { place: string; onPick: (id: string) => void }) {
  const [, area, city = ''] = place.split('/')
  const cities = KOREA[area]
  const pick = (a: string, c: string) => onPick(['KR', a, c].filter(Boolean).join('/'))
  return (
    <div className="picks">
      <select aria-label="시·도" value={area} onChange={(e) => pick(e.target.value, KOREA[e.target.value][0][0])}>
        {Object.keys(KOREA).map((a) => <option key={a}>{a}</option>)}
      </select>
      {cities.length > 1 && (
        <select aria-label="시·군" value={city} onChange={(e) => pick(area, e.target.value)}>
          {cities.map(([c]) => <option key={c}>{c}</option>)}
        </select>
      )}
    </div>
  )
}

const COMMON = ['US', 'CN', 'JP', 'CA', 'AU', 'VN', 'DE', 'GB', 'PH', 'RU']
const countryName = (() => {
  const names = new Intl.DisplayNames('ko', { type: 'region' })
  return (code: string) => names.of(code) ?? code
})()
const COUNTRIES = Object.keys(WORLD).sort((a, b) => countryName(a).localeCompare(countryName(b), 'ko'))

function WorldPicker({ place, onPick }: { place: string; onPick: (id: string) => void }) {
  const [country, city = ''] = place.split('/')
  const cities = WORLD[country] ?? []
  const pick = (c: string, t: string) => onPick([c, t].filter(Boolean).join('/'))
  const option = (c: string) => <option key={c} value={c}>{countryName(c)}</option>
  return (
    <div className="picks">
      <select aria-label="나라" value={country} onChange={(e) => pick(e.target.value, WORLD[e.target.value][0][0])}>
        {!country && <option value="" disabled>나라 고르기</option>}
        <optgroup label="많이 찾는 나라">{COMMON.map(option)}</optgroup>
        <optgroup label="모든 나라">{COUNTRIES.filter((c) => !COMMON.includes(c)).map(option)}</optgroup>
      </select>
      {cities.length > 1 && (
        <select aria-label="가장 가까운 도시" value={city} onChange={(e) => pick(country, e.target.value)}>
          {cities.map(([c]) => <option key={c}>{c}</option>)}
        </select>
      )}
      {cities.length > 1 && <small>없으면 가장 가까운 도시를 고르세요.</small>}
    </div>
  )
}

const INVITE = {
  match: { title: ['친구가', '궁합을 물어봤어요'], lead: '내 생일만 넣으면 바로 나와요.', submit: '궁합 보기' },
  lover: { title: ['애인이', '궁합을 물어봤어요'], lead: '내 생일만 넣으면 바로 나와요.', submit: '궁합 보기' },
  room: { title: ['단톡방에서', '라면 끓이는 중'], lead: '내 생일만 넣으면 같은 냄비에 들어가요.', submit: '물 붓기' },
}

/** 생일 입력 화면. invite는 링크로 초대받아 왔을 때 */
export function BirthPage({ saved, flavor, invite, onSubmit }: { saved: BirthInput | null; flavor: Tab; invite?: keyof typeof INVITE; onSubmit: (v: BirthInput) => void }) {
  useEffect(() => track('form', { tab: flavor, invited: !!invite }), [])
  const text = invite && INVITE[invite]
  return (
    <div className="page home">
      <header className="top"><a className="logo" href="#">한컵사주</a><a className="again" href="#">다른 맛 고르기</a></header>
      <main>
        <div className={text ? 'hero invited' : 'hero'}>
          {text ? <h1>{text.title[0]}<br />{text.title[1]}</h1> : <h1>생일 넣고,<br />물 붓고, 끝.</h1>}
          <Cup flavor={flavor} size={150} steam />
        </div>
        {text && <p className="lead">{text.lead}</p>}
        <BirthForm initial={saved} submitLabel={text ? text.submit : '물 붓기'} onSubmit={onSubmit} />
        <p className="fine">생일과 이름은 이 기기에만 저장돼요. 더 맛있게 고치려고 익명 이용 기록을 남겨요.</p>
      </main>
    </div>
  )
}
