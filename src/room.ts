import { LOG_API } from './log'

/** 단톡방 라면의 방. 서버에는 별명과 궁합 코드만 있다(server/Saju.java의 room) */
export type Member = { n: string; c: string }
export type RoomState = { id: string; members: Member[]; me: number; k: string }
export const ROOM_SIZE = 12
export const NICK = 8

export class RoomError extends Error { constructor(readonly why: 'gone' | 'full' | 'off') { super(why) } }

async function call(body: Record<string, string>): Promise<RoomState> {
  if (!LOG_API) throw new RoomError('off')
  const res = await fetch(`${LOG_API}/room`, { method: 'POST', body: JSON.stringify(body) }).catch(() => { throw new RoomError('off') })
  if (res.ok) return res.json()
  throw new RoomError(res.status === 404 || res.status === 400 ? 'gone' : res.status === 409 ? 'full' : 'off')
}

type Mine = { id: string; k: string; t: number }
const KEY = 'hancup.rooms', NAME = 'hancup.nick'
/** 이 기기에서 들어간 방들. 최근 것부터 */
export function myRooms(): Mine[] { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
const save = (list: Mine[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 5))) } catch { /* 저장이 막힌 브라우저 */ } }
export const forget = (id: string) => save(myRooms().filter((x) => x.id !== id))
export const myNick = () => { try { return localStorage.getItem(NAME) ?? '' } catch { return '' } }

const keyOf = (id: string) => myRooms().find((x) => x.id === id)?.k
const withKey = (id: string): Record<string, string> => { const k = keyOf(id); return k ? { id, k } : { id } }

export const seeRoom = (id: string) => call({ do: 'see', ...withKey(id) })
/** id가 없으면 새 방을 만든다. 이미 들어간 방이면 내 자리를 고친다 */
export async function joinRoom(id: string | null, n: string, c: string): Promise<RoomState> {
  const room = await call(id ? { do: 'join', ...withKey(id), n, c } : { do: 'make', n, c })
  save([{ id: room.id, k: room.k, t: Date.now() }, ...myRooms().filter((x) => x.id !== room.id)])
  try { localStorage.setItem(NAME, n) } catch { /* 저장이 막힌 브라우저 */ }
  return room
}
export async function leaveRoom(id: string) { await call({ do: 'leave', ...withKey(id) }); forget(id) }
