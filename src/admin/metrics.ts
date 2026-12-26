import { FLAVORS } from '../menu'

/** 서버에 쌓인 기록 한 줄 */
export type Row = { t: number; u: string; s: string; i: string; e: string; p: Record<string, string | number | boolean | undefined> }

export const DAY_MS = 86_400_000
const HOUR = 3_600_000
/** 한국 날짜 번호 */
export const dayOf = (t: number) => Math.floor((t + 9 * 3_600_000) / DAY_MS)
export const dayStart = (day: number) => day * DAY_MS - 9 * 3_600_000

export type Rate = { hit: number; of: number }
export type Step = { name: string; n: number }
export type TabStat = { id: string; name: string; viewers: number; sharers: number; sec: number; compared: number; spicy: number }
export type Visit = { id: string; start: number; who: string; fresh: boolean; from: string; device: string; steps: string[] }
export type Report = ReturnType<typeof analyze>

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const own = (r: Row) => r.e === 'result' && r.p.by !== 'reply' // 상대가 보내준 결과를 연 것은 "자기 결과"로 치지 않는다
const nameOf = (id: string) => (id === 'year' ? '신년운세' : FLAVORS.find((f) => f.id === id)?.name ?? id)
/** 매운맛으로 결과를 본 기록. spicy는 결과 끝 버튼이던 때의 이름 */
const ate = (r: Row) => r.e === 'spicy' || (r.e === 'result' && !!r.p.hot)
const users = (rows: Row[]) => new Set(rows.map((r) => r.u))
const both = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x)).length

/** 겹친 기록과 만든 사람의 기록을 빼고, 카톡에서 사파리로 넘어온 사람을 한 사람으로 합친다 */
export function clean(rows: Row[]): Row[] {
  const seen = new Set<string>()
  const all = rows.filter((r) => !seen.has(r.i) && seen.add(r.i)).sort((a, b) => a.t - b.t)
  // 만든 사람이 자기 브라우저라고 알린 번호는 지난 기록까지 뺀다. 마지막에 알린 값이 맞다
  const mine = new Map(all.filter((r) => r.e === 'mine').map((r) => [r.u, !!r.p.on]))
  const list = all.filter((r) => r.e !== 'mine' && !mine.get(r.u))
  const same = new Map<string, string>() // 넘어온 번호 → 원래 번호
  const last = new Map<string, { t: number; os: string }>()
  return list.map((r) => {
    const prev = str(r.p.prev), was = last.get(prev)
    // 카톡으로 받은 친구는 카톡 안에서 연다. 같은 기종의 일반 브라우저로 한 시간 안에 이어 열었을 때만 같은 사람으로 본다
    const moved = r.e === 'visit' && !!r.p.fresh && r.p.app === 'browser' && !!was && was.os === r.p.os && r.t - was.t < HOUR
    if (moved) same.set(r.u, same.get(prev) ?? prev)
    if (r.e === 'visit') last.set(r.u, { t: r.t, os: str(r.p.os) })
    else if (last.has(r.u)) last.get(r.u)!.t = r.t
    const u = same.get(r.u)
    return u ? { ...r, u, p: moved ? { ...r.p, fresh: false } : r.p } : r
  })
}

/** rows는 clean을 거친 전체 기록, from부터 now까지를 센다. 공유 출처를 찾을 때는 from 이전 기록도 본다 */
export function analyze(rows: Row[], from: number, now: number) {
  const inside = rows.filter((r) => r.t >= from && r.t <= now)
  const pick = (e: string) => inside.filter((r) => r.e === e)

  // 공유 링크마다: 누가 보냈고, 누가 열었나 (보낸 사람이 직접 연 것은 뺀다)
  type Link = { ref: string; u: string; kind: string; t: number; done: boolean; opened: Row[] }
  const links = new Map<string, Link>()
  for (const r of rows) {
    if (r.e !== 'share_tap' && r.e !== 'share_done') continue
    const ref = str(r.p.ref), was = links.get(ref)
    if (was) was.done ||= r.e === 'share_done'
    else links.set(ref, { ref, u: r.u, kind: str(r.p.kind), t: r.t, done: r.e === 'share_done', opened: [] })
  }
  const opens: { row: Row; link: Link | undefined }[] = []
  for (const r of rows) {
    if (r.e !== 'visit' || r.p.src !== 'share') continue
    const link = links.get(str(r.p.ref))
    if (link?.u === r.u) continue
    link?.opened.push(r)
    if (r.t >= from && r.t <= now) opens.push({ row: r, link })
  }

  const visitors = users(inside)
  const viewers = users(inside.filter(own))
  const sharers = users(pick('share_done'))
  const ownAfter = (open: Row) => inside.some((r) => r.u === open.u && r.t >= open.t && own(r))

  const invited = opens.filter((o) => o.link?.kind !== 'pair' && !(Number(o.row.p.codes) >= 2))
  const invitedUsers = new Set(invited.map((o) => o.row.u))
  const invitedOk = new Set(invited.filter((o) => ownAfter(o.row)).map((o) => o.row.u))
  const brought = new Set(opens.filter((o) => o.row.p.fresh && viewers.has(o.row.u)).map((o) => o.row.u))

  const tabsOf = new Map<string, Set<string>>()
  for (const r of inside.filter(own)) tabsOf.set(r.u, (tabsOf.get(r.u) ?? new Set()).add(str(r.p.tab)))
  const tabCount = [...tabsOf.values()].reduce((a, s) => a + s.size, 0)

  const days = new Map<string, Set<number>>()
  for (const r of inside) days.set(r.u, (days.get(r.u) ?? new Set()).add(dayOf(r.t)))
  const couldReturn = [...days].filter(([, d]) => Math.min(...d) < dayOf(now))

  // 처음 온 사람의 퍼널. 앞 단계를 모두 거친 사람만 다음 단계에 센다. 결과를 받아서 연 사람은 입력이 필요 없어 뺀다
  const fresh = users(pick('visit').filter((r) => r.p.fresh && !(Number(r.p.codes) >= 2)))
  const steps: [string, (r: Row) => boolean][] = [
    ['생일 화면 봄', (r) => r.e === 'form'], ['생일 넣음', (r) => r.e === 'submit'], ['결과 봄', own],
    ['비교 카드까지 봄', (r) => r.e === 'compare_view'], ['공유 누름', (r) => r.e === 'share_tap'], ['공유 보냄', (r) => r.e === 'share_done'],
  ]
  let left = fresh
  const funnel: Step[] = [{ name: '처음 방문', n: fresh.size }]
  for (const [name, is] of steps) {
    const did = users(inside.filter(is))
    left = new Set([...left].filter((u) => did.has(u)))
    funnel.push({ name, n: left.size })
  }

  // 궁합 물어보기 링크 하나가 어디까지 갔나
  const asks = [...links.values()].filter((l) => l.kind === 'ask' && l.t >= from && l.t <= now && (l.done || l.opened.length))
  const openedBy = (l: Link) => new Map(l.opened.map((r) => [r.u, r.t]))
  const did = (l: Link, is: (r: Row) => boolean) => { const o = openedBy(l); return rows.some((r) => o.has(r.u) && r.t >= o.get(r.u)! && is(r)) }
  const replies = (l: Link) => { const o = openedBy(l); return [...links.values()].filter((x) => x.kind === 'pair' && x.done && o.has(x.u) && x.t >= o.get(x.u)!) }
  const opened = asks.filter((l) => l.opened.length)
  const answered = opened.filter((l) => did(l, (r) => r.e === 'result' && r.p.by === 'invited'))
  const replied = answered.filter((l) => replies(l).length)
  const invite: Step[] = [
    { name: '물어보기 링크 보냄', n: asks.length }, { name: '상대가 열어봄', n: opened.length }, { name: '상대가 궁합 결과 봄', n: answered.length },
    { name: '상대가 결과를 또 공유함', n: replied.length }, { name: '그 결과도 열림', n: replied.filter((l) => replies(l).some((x) => x.opened.length)).length },
  ]

  // 공유한 결과가 새 사람을 부르고, 그 사람이 또 공유하나. 매운맛 카드도 여기 들어간다
  const sent = [...links.values()].filter((l) => l.kind === 'result' && l.t >= from && l.t <= now && (l.done || l.opened.length))
  const tasted = sent.filter((l) => did(l, own))
  const spread: Step[] = [
    { name: '결과 공유함', n: sent.length }, { name: '친구가 열어봄', n: sent.filter((l) => l.opened.length).length },
    { name: '나도 먹어보기 누름', n: sent.filter((l) => did(l, (r) => r.e === 'try' || own(r))).length }, { name: '친구도 자기 결과를 봄', n: tasted.length },
    { name: '그 친구도 공유함', n: tasted.filter((l) => did(l, (r) => r.e === 'share_done')).length },
  ]

  // 단톡방 초대 링크 하나가 어디까지 갔나
  const calls = [...links.values()].filter((l) => l.kind === 'room' && l.t >= from && l.t <= now && (l.done || l.opened.length))
  const joined = calls.filter((l) => did(l, (r) => r.e === 'room_join' && !r.p.made))
  const joins = pick('room_join')
  const room: Step[] = [
    { name: '냄비 링크 던짐', n: calls.length }, { name: '누가 열어봄', n: calls.filter((l) => l.opened.length).length }, { name: '냄비에 들어옴', n: joined.length },
    { name: '들어온 사람이 또 초대함', n: joined.filter((l) => { const o = openedBy(l); return calls.some((x) => o.has(x.u) && x.t >= o.get(x.u)!) }).length },
  ]
  const pots = { made: joins.filter((r) => r.p.made).length, joined: joins.filter((r) => !r.p.made).length, biggest: Math.max(0, ...joins.map((r) => Number(r.p.size))) }

  // 매운맛이 공유를 더 부르나. 사람이 아니라 결과를 본 횟수로 나눈다
  const heat = [false, true].map((hot) => {
    const same = (r: Row) => !!r.p.hot === hot
    return { hit: pick('share_done').filter(same).length, of: pick('result').filter((r) => own(r) && same(r)).length }
  })
  const eaters = { hit: both(users(inside.filter(ate)), viewers), of: viewers.size }

  const tabs: TabStat[] = FLAVORS.map(({ id }) => {
    const mine = inside.filter((r) => r.p.tab === id)
    const seen = users(mine.filter((r) => r.e === 'result'))
    const sec = mine.filter((r) => r.e === 'leave').reduce((a, r) => a + Number(r.p.sec), 0)
    return {
      id, name: nameOf(id), viewers: seen.size, sec: seen.size ? Math.round(sec / seen.size) : 0,
      sharers: both(users(mine.filter((r) => r.e === 'share_done')), seen), compared: both(users(mine.filter((r) => r.e === 'compare_view')), seen), spicy: both(users(mine.filter(ate)), seen),
    }
  }).sort((a, b) => b.viewers - a.viewers)

  const first = Math.max(dayOf(from), inside.length ? dayOf(inside[0].t) : dayOf(now), dayOf(now) - 29)
  const daily = Array.from({ length: dayOf(now) - first + 1 }, (_, k) => {
    const day = first + k, rs = inside.filter((r) => dayOf(r.t) === day)
    return { day, visitors: users(rs).size, viewers: users(rs.filter(own)).size, shares: rs.filter((r) => r.e === 'share_done').length }
  })

  const tally = (list: string[]) => [...list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n)
  const submits = pick('submit')
  return {
    rows: inside.length,
    visitors: visitors.size,
    kpi: {
      viral: { hit: brought.size, of: viewers.size },
      finish: { hit: both(viewers, visitors), of: visitors.size },
      share: { hit: both(sharers, viewers), of: viewers.size },
      invite: { hit: invitedOk.size, of: invitedUsers.size },
      tabs: { hit: tabCount, of: viewers.size },
      back: { hit: couldReturn.filter(([, d]) => d.size > 1).length, of: couldReturn.length },
    } satisfies Record<string, Rate>,
    funnel, invite, spread, room, pots, heat, eaters, tabs, daily,
    sources: tally(pick('visit').map((r) => (r.p.src === 'share' ? '공유 링크' : '직접 접속'))),
    devices: tally(pick('visit').map(deviceOf)),
    friction: {
      dateErrors: pick('form_error').filter((r) => r.p.field === 'date').length, timeErrors: pick('form_error').filter((r) => r.p.field === 'time').length,
      noTime: { hit: submits.filter((r) => !r.p.timed).length, of: submits.length }, gender: { hit: submits.filter((r) => r.p.gender).length, of: submits.length },
      cancelled: { hit: Math.max(0, pick('share_tap').length - pick('share_done').length), of: pick('share_tap').length },
    },
    errors: tally(pick('error').map((r) => str(r.p.msg))),
    visits: visitsOf(inside),
  }
}

const APP: Record<string, string> = { kakao: '카톡', instagram: '인스타', browser: '브라우저' }
const OS: Record<string, string> = { ios: '아이폰', android: '안드로이드', pc: 'PC' }
const deviceOf = (r: Row) => `${OS[str(r.p.os)] ?? '?'} ${APP[str(r.p.app)] ?? '?'}`

/** 최근 방문 40개를 사람이 읽을 수 있게 */
function visitsOf(rows: Row[]): Visit[] {
  const by = new Map<string, Row[]>()
  for (const r of rows) by.set(r.s, [...(by.get(r.s) ?? []), r])
  return [...by.values()].sort((a, b) => b[0].t - a[0].t).slice(0, 40).map((rs) => {
    const v = rs.find((r) => r.e === 'visit')
    return {
      id: rs[0].s, start: rs[0].t, who: rs[0].u.slice(0, 4), fresh: !!v?.p.fresh,
      from: v?.p.src === 'share' ? '공유 링크' : '직접', device: v ? deviceOf(v) : '', steps: rs.map(tell).filter((x): x is string => !!x),
    }
  })
}

function tell(r: Row): string | null {
  const tab = nameOf(str(r.p.tab))
  switch (r.e) {
    case 'menu': return '홈'
    case 'form': return r.p.invited ? '초대받아 생일 화면' : '생일 화면'
    case 'form_error': return r.p.field === 'date' ? '생일 오류' : '시간 오류'
    case 'submit': return '생일 넣음'
    case 'ask_view': return `${tab} 첫 화면`
    case 'result': return `${tab} 결과${r.p.hot ? '(매운맛)' : ''}`
    case 'heat': return r.p.on ? '매운맛 켬' : '매운맛 끔'
    case 'leave': return `${r.p.sec}초 머묾`
    case 'try': return '나도 먹어보기 누름'
    case 'spicy': return '매운맛 먹음'
    case 'compare_lens': return '비교 바꿔봄'
    case 'room_join': return r.p.made ? '냄비 올림' : `냄비에 들어감(${r.p.size}명째)`
    case 'share_done': return r.p.kind === 'room' ? '단톡방에 링크 던짐' : r.p.kind === 'ask' ? '물어보기 보냄' : '공유 보냄'
    case 'error': return '오류'
    default: return null
  }
}
