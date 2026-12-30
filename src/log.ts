import { useEffect } from 'react'
import type { Tab } from './menu'

/**
 * 익명 이용 기록. 생일, 사주, 궁합 코드는 절대 넣지 않는다. 무엇을 눌렀는지만 남긴다.
 * 서버가 꺼져 있으면 기기에 모아 두었다가 다음에 보낸다. 같은 기록이 두 번 가도 어드민이 i로 걸러낸다.
 */
export const LOG_API: string = import.meta.env.VITE_LOG_API ?? (location.hostname === 'nailseong.github.io' ? 'https://macmini.taildd26e9.ts.net/saju' : '')

/** 공유 종류. ask 궁합 물어보기, room 단톡방 라면 초대, pair 궁합 결과 보내기, result 혼자 보는 결과 */
export type ShareKind = 'ask' | 'pair' | 'result' | 'room'
export type EventProps = {
  visit: { src: 'share' | 'direct'; ref: string; tab: string; codes: number; fresh: boolean; app: string; os: string; prev: string }
  menu: Record<never, never>
  pick: { tab: Tab }
  form: { tab: Tab; invited: boolean }
  form_error: { field: string }
  submit: { tab: Tab; timed: boolean; gender: boolean; lunar: boolean; named: boolean }
  ask_view: { tab: Tab }
  result: { tab: Tab; by: 'self' | 'typed' | 'invited' | 'reply' }
  leave: { tab: Tab; sec: number; depth: number }
  compare_view: { tab: Tab }
  deep_view: { tab: Tab } // '국물까지 떠보면' 카드를 끝까지 봄
  mix_view: { tab: Tab } // 자미두수, 별자리, 숫자, 이름으로 본 카드들을 끝까지 봄
  recipe_view: { tab: Tab } // 나의 사주의 '더 맛있게 먹는 법' 카드를 봄
  compare_lens: { tab: Tab; lens: string }
  share_tap: { tab: Tab; kind: ShareKind; ref: string; how: 'sheet' | 'copy' }
  share_done: { tab: Tab; kind: ShareKind; ref: string; how: 'sheet' | 'copy' }
  room_join: { made: boolean; size: number } // 방을 만들거나 들어감. size는 나를 넣은 인원
  try: { tab: Tab } // 남의 결과를 보고 '나도 먹어보기'를 누름
  again: { tab: Tab }
  error: { msg: string }
}
export type EventName = keyof EventProps
type Queued = { i: string; s: string; t: number; e: string; p: object }

export const STAFF = 'hancup.staff' // 값이 있으면 만든 사람의 기기라서 기록하지 않는다
const UID = 'hancup.uid', QUEUE = 'hancup.log', SESSION = 'hancup.session', IDLE = 30 * 60_000

export const newId = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join('')

const read = <T,>(store: Storage, key: string, or: T): T => { try { return JSON.parse(store.getItem(key) ?? 'null') ?? or } catch { return or } }
const write = (store: Storage, key: string, v: unknown) => { try { store.setItem(key, JSON.stringify(v)) } catch { /* 저장이 막힌 브라우저 */ } }

let on = false
let uid = '', session = ''
let queue: Queued[] = []
let timer = 0, sending = false

export function track<E extends EventName>(e: E, p: EventProps[E]) {
  if (!on) return
  const t = Date.now()
  queue.push({ i: newId(10), s: session, t, e, p })
  queue = queue.slice(-150)
  write(localStorage, QUEUE, queue)
  write(sessionStorage, SESSION, { id: session, t })
  clearTimeout(timer)
  timer = window.setTimeout(flush, 800)
}

async function flush() {
  if (!queue.length || sending) return
  sending = true
  const batch = queue.slice(0, 150)
  try {
    // 단순 요청(text/plain)이라 사전 확인 요청이 없고, keepalive라 화면을 닫아도 마저 간다
    const res = await fetch(`${LOG_API}/log`, { method: 'POST', keepalive: true, body: JSON.stringify({ u: uid, e: batch }) })
    if (res.ok || res.status === 400) {
      const sent = new Set(batch.map((x) => x.i))
      queue = queue.filter((x) => !sent.has(x.i))
      write(localStorage, QUEUE, queue)
      if (queue.length) timer = window.setTimeout(flush, 800)
    }
  } catch { /* 다음 기록 때 다시 보낸다 */ } finally { sending = false }
}

const MINE = 'hancup.mine'
/**
 * 만든 사람의 브라우저로 표시한다. 앞으로는 기록하지 않고, 이미 쌓인 기록은 어드민이 빼도록 방문 번호를 알린다.
 * 카톡 안과 사파리는 저장 공간이 따로라 각각 한 번씩 해야 한다. 어드민 로그인이나 ?mine=1 주소로 부른다
 */
export async function skipMe(mine = true) {
  if (mine) write(localStorage, STAFF, true); else localStorage.removeItem(STAFF)
  on = false; queue = []
  localStorage.removeItem(QUEUE)
  const id = read(localStorage, UID, '')
  if (!id || !LOG_API || read(localStorage, MINE, false) === mine) return true
  try {
    const res = await fetch(`${LOG_API}/log`, { method: 'POST', body: JSON.stringify({ u: id, e: [{ i: newId(10), s: newId(10), t: Date.now(), e: 'mine', p: { on: mine } }] }) })
    if (res.ok) write(localStorage, MINE, mine)
    return res.ok
  } catch { return false }
}

/** 화면을 그리기 전에 한 번. 공유 링크의 꼬리표(-xxxxxxxx)를 떼어내고 방문을 기록한다 */
export function startLog() {
  if (/[?&]mine=1/.test(location.search)) {
    history.replaceState(null, '', location.pathname)
    void skipMe().then((ok) => alert(ok ? '이 브라우저는 이제 기록에서 빠져요. 지난 기록도 어드민에서 빠졌어요.' : '앞으로는 기록하지 않아요. 지난 기록은 못 뺐으니 인터넷을 확인하고 링크를 한 번 더 열어주세요.'))
    return
  }
  const m = /^(#[a-z]+)(?:\/([^-]*))?-([a-z0-9]{8})$/.exec(location.hash)
  if (m) history.replaceState(null, '', m[2] ? `${m[1]}/${m[2]}` : m[1])
  on = !!LOG_API && !navigator.webdriver && !read(localStorage, STAFF, null)
  const from = /[?&]v=([a-z0-9]{6,24})/.exec(location.search)?.[1] ?? ''
  const ua = navigator.userAgent
  const app = /KAKAOTALK/i.test(ua) ? 'kakao' : /Instagram/i.test(ua) ? 'instagram' : 'browser'
  const at = (search: string) => history.replaceState(null, '', location.pathname + search + location.hash)
  if (!on) { if (from) at(''); return }
  uid = read(localStorage, UID, '')
  const fresh = !uid
  if (fresh) write(localStorage, UID, (uid = newId(12)))
  // 카톡 안에서 '사파리로 열기'를 하면 이 주소가 그대로 넘어간다. 저장 공간이 달라 새 사람이 되는데, v로 같은 사람인 걸 알 수 있다
  if (app !== 'browser') at(`?v=${uid}`)
  else if (from) at('')
  const prev = from === uid ? '' : from
  queue = read<Queued[]>(localStorage, QUEUE, [])
  const last = read<{ id: string; t: number } | null>(sessionStorage, SESSION, null)
  const again = last && Date.now() - last.t < IDLE
  session = again ? last.id : newId(10)
  if (!again || m || prev) {
    const [tab = '', arg = ''] = location.hash.slice(1).split('/')
    track('visit', {
      src: m || document.referrer.includes('/saju/s/') ? 'share' : 'direct', ref: m?.[3] ?? '', tab, codes: !arg ? 0 : arg.split('.').length, fresh,
      app, prev,
      os: /iPhone|iPad/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc',
    })
  }
  addEventListener('error', (e) => track('error', { msg: String(e.message).slice(0, 80) }))
  addEventListener('pagehide', () => { void flush() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush() })
}

/** 결과 화면 하나를 본 것, 머문 시간(초), 내려본 깊이(%) */
export function useResultLog(tab: Tab, by: EventProps['result']['by']) {
  useEffect(() => {
    track('result', { tab, by })
    let since = Date.now(), depth = 0
    const see = () => { depth = Math.max(depth, Math.min(100, Math.round(((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100))) }
    const stop = () => {
      const sec = Math.round((Date.now() - since) / 1000)
      if (since && sec > 0) track('leave', { tab, sec: Math.min(sec, 1800), depth })
      since = 0
    }
    const flip = () => { if (document.visibilityState === 'hidden') { stop(); void flush() } else since = Date.now() }
    const first = setTimeout(see, 300)
    addEventListener('scroll', see, { passive: true })
    document.addEventListener('visibilitychange', flip)
    return () => { clearTimeout(first); removeEventListener('scroll', see); document.removeEventListener('visibilitychange', flip); stop() }
  }, [tab, by])
}
