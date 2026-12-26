import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Reading } from '../birth'
import { ELEMENTS, STEM_TEXT, josa } from '../content'
import { decodePerson, encodePerson, matchOf, type Person } from '../engine/match'
import { rankRoom, roomOf } from '../engine/room'
import { POT, POT_LACK, comboOf, matchWord } from '../flavors'
import { track, useResultLog } from '../log'
import { NICK, ROOM_SIZE, RoomError, forget, joinRoom, leaveRoom, myNick, myRooms, seeRoom, type RoomState } from '../room'
import { shareRoom } from '../share'
import { Histogram, useSeen } from './Compare'
import { Cup, Pot } from './Cup'
import { Read } from './Read'
import { rolesOf } from '../deep'
import { useShare, type Props } from './Result'

type Share = Props['onShare']
type In = { name: string; person: Person }
const go = (id: string) => { location.hash = id ? `room/${id}` : 'room'; scrollTo(0, 0) }
const WHY = {
  gone: '없어진 냄비예요. 새로 끓여보세요.',
  full: `냄비가 꽉 찼어요. ${ROOM_SIZE}명까지 들어갈 수 있어요.`,
  off: '지금 냄비에 불이 안 붙어요. 잠깐 뒤에 다시 해주세요.',
}
const whyOf = (e: unknown) => (e instanceof RoomError ? e.why : 'off')
const membersOf = (room: RoomState): In[] => room.members.flatMap((m) => { const person = decodePerson(m.c); return person ? [{ name: m.n, person }] : [] })

/** 단톡방 라면. id가 없으면 새 냄비, 있으면 그 방. 방은 맥미니 서버에 있어서 다른 화면과 달리 인터넷이 필요하다 */
export function RoomView({ r, id, onShare }: { r: Reading; id: string; onShare: Share }) {
  const [room, setRoom] = useState<RoomState | null>(null)
  const [why, setWhy] = useState<keyof typeof WHY | null>(null)
  const code = encodePerson(r)

  const load = useCallback(async () => {
    try {
      let next = await seeRoom(id)
      // 생일을 고쳤으면 냄비 속 내 재료도 바꾼다
      if (next.me >= 0 && next.members[next.me].c !== code) next = await joinRoom(id, next.members[next.me].n, code)
      setRoom(next); setWhy(null)
    } catch (e) {
      const w = whyOf(e)
      if (w === 'gone') forget(id)
      setWhy(w)
    }
  }, [id, code])
  useEffect(() => {
    if (!id) return
    void load()
    const look = () => { if (document.visibilityState === 'visible') void load() }
    const timer = setInterval(look, 8000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look) }
  }, [id, load])

  if (!id) return <Lobby r={r} onShare={onShare} />
  if (why && (!room || why === 'gone')) return <Trouble why={why} onShare={onShare} onRetry={load} />
  if (!room) return <Quiet onShare={onShare} />
  if (room.me < 0) return <Join room={room} r={r} onShare={onShare} onIn={setRoom} />
  const people = membersOf(room)
  const leave = () => {
    if (!confirm('이 냄비에서 내 재료를 뺄까요?')) return
    leaveRoom(id).then(() => go(''), (e) => setWhy(whyOf(e)))
  }
  return (
    <>
      {people.length < 2 ? <Waiting id={id} me={people[room.me]} onShare={onShare} /> : <Boiled id={id} people={people} me={room.me} onShare={onShare} />}
      <button className="secondary" onClick={() => go('')}>새 냄비 끓이기</button>
      <p className="fine"><button onClick={leave}>이 냄비에서 나가기</button></p>
    </>
  )
}

function Quiet({ onShare }: { onShare: Share }) {
  useShare(onShare, null)
  return <section className="intro"><Pot stems={[]} /><p role="status">냄비 여는 중</p></section>
}

function Trouble({ why, onShare, onRetry }: { why: keyof typeof WHY; onShare: Share; onRetry: () => void }) {
  useShare(onShare, null)
  return (
    <>
      <section className="intro"><Pot stems={[]} /><h1>{WHY[why]}</h1></section>
      <button className="primary" onClick={() => (why === 'gone' ? go('') : onRetry())}>{why === 'gone' ? '새 냄비 끓이기' : '다시 열기'}</button>
    </>
  )
}

function NickForm({ id, r, label, onIn }: { id: string | null; r: Reading; label: string; onIn: (room: RoomState) => void }) {
  const [nick, setNick] = useState(myNick)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const n = nick.trim()
    if (!n) return setError('친구들이 알아볼 별명을 넣어주세요.')
    setBusy(true)
    try {
      const room = await joinRoom(id, n, encodePerson(r))
      track('room_join', { made: !id, size: room.members.length })
      onIn(room)
    } catch (e) { setError(WHY[whyOf(e)]) } finally { setBusy(false) }
  }
  return (
    <>
      <form className="card form" onSubmit={submit} noValidate>
        <div className="field">
          <div className="label-row"><label htmlFor="nick">내 별명</label></div>
          <input id="nick" className="nick" autoComplete="off" maxLength={NICK} placeholder="단톡방에서 부르는 이름" value={nick} aria-invalid={!!error}
            onChange={(e) => { setNick(e.target.value); setError('') }} />
          {error && <p className="error" role="alert">{error}</p>}
        </div>
        <button className="primary" type="submit" disabled={busy}>{busy ? '넣는 중' : label}</button>
      </form>
      <p className="fine">링크를 받은 사람은 별명과 토핑을 볼 수 있어요. 생일은 안 보내요. 30일 동안 새로 들어오는 사람이 없으면 냄비를 비워요.</p>
    </>
  )
}

function Lobby({ r, onShare }: { r: Reading; onShare: Share }) {
  useEffect(() => track('ask_view', { tab: 'room' }), [])
  useShare(onShare, null)
  const rooms = myRooms()
  return (
    <>
      <section className="intro">
        <Pot stems={[r.traits.me]} width={250} />
        <h1>우리 단톡방은<br />무슨 라면일까요?</h1>
        <p>링크 하나 던지면 다 같이 한 냄비에 들어와요.</p>
      </section>
      <NickForm id={null} r={r} label="냄비 올리기" onIn={(room) => go(room.id)} />
      {rooms.length > 0 && (
        <section className="card lines">
          <h2>끓이던 냄비</h2>
          <ul className="rooms">
            {rooms.map((x) => <li key={x.id}><a href={`#room/${x.id}`}>{new Date(x.t).getMonth() + 1}월 {new Date(x.t).getDate()}일에 들어간 냄비 <b>열기</b></a></li>)}
          </ul>
        </section>
      )}
    </>
  )
}

function Join({ room, r, onShare, onIn }: { room: RoomState; r: Reading; onShare: Share; onIn: (room: RoomState) => void }) {
  useShare(onShare, null)
  const people = membersOf(room), full = people.length >= ROOM_SIZE
  return (
    <>
      <section className="intro">
        <Pot stems={people.map((p) => p.person.traits.me)} />
        <h1>{full ? WHY.full : <>{people.length}명이 먼저<br />들어와 있어요</>}</h1>
        <p className="nick">{people.map((p) => p.name).join(', ')}</p>
      </section>
      {full ? <button className="primary" onClick={() => go('')}>새 냄비 끓이기</button> : <NickForm id={room.id} r={r} label="나도 들어가기" onIn={onIn} />}
    </>
  )
}

function Waiting({ id, me, onShare }: { id: string; me: In; onShare: Share }) {
  useShare(onShare, shareRoom(null), '단톡방에 링크 던지기', id)
  return (
    <section className="intro">
      <Pot stems={[me.person.traits.me]} />
      <h1>아직 {STEM_TEXT[me.person.traits.me].topping}뿐이에요</h1>
      <p>한 명만 더 들어오면 바로 끓기 시작해요.</p>
    </section>
  )
}

function Boiled({ id, people, me, onShare }: { id: string; people: In[]; me: number; onShare: Share }) {
  const key = people.map((p) => p.name + encodePerson(p.person)).join()
  const { room, mine, rank } = useMemo(() => {
    const room = roomOf(people.map((p) => p.person))
    const mine = people.map((p, i) => ({ i, score: matchOf(people[me].person, p.person).score })).filter((x) => x.i !== me).sort((a, b) => b.score - a.score)
    return { room, mine, rank: rankRoom(people.length, room.score) }
  }, [key, me])
  useResultLog('room', 'self')
  useShare(onShare, shareRoom(room.dominant), '단톡방에 초대하기', id)
  const box = useSeen('room')
  const pot = POT[room.dominant]
  const stem = (i: number) => people[i].person.traits.me
  const top = Math.max(...room.counts)
  const two = ({ a, b, score }: typeof room.best) => (
    <div className="duo">
      <Cup pair={[stem(a), stem(b)]} size={64} />
      <p><b className="nick">{people[a].name} × {people[b].name}</b><span>{comboOf(stem(a), stem(b))}</span></p>
      <strong>{score}점</strong>
    </div>
  )
  return (
    <>
      <section className="intro">
        <Pot stems={people.map((_, i) => stem(i))} />
        <p>{people.length}명이 끓인</p>
        <h1>{pot.title}</h1>
        <p className="combo-score"><strong>{room.score}점</strong> {matchWord(room.score)}</p>
      </section>

      <section className="card lines">
        <h2>우리 방 분위기</h2><Read text={`다 합치면 ${josa(ELEMENTS[room.dominant].name, '이/가')} ${top}개로 제일 많아요. ${pot.line}`} />
        {room.lacking.length > 0 && <><h2>빠진 재료 <b className={`tag el-${ELEMENTS[room.lacking[0]].key}`}>{ELEMENTS[room.lacking[0]].name} 0</b></h2><Read text={POT_LACK[room.lacking[0]]} /></>}
        <div className="broth" role="img" aria-label={ELEMENTS.map((e, i) => `${e.name} ${room.counts[i]}`).join(', ')}>
          {ELEMENTS.map((e, i) => <div key={e.key} className={`el-${e.key}`}><span>{e.name}</span><i><u style={{ width: `${(room.counts[i] / top) * 100}%` }} /></i><b>{room.counts[i]}</b></div>)}
        </div>
      </section>

      <section className="card lines">
        <h2>누가 무슨 재료일까</h2>
        <ul className="roles">
          {rolesOf(people.map((p) => p.person)).map((x) => <li key={x.element}><span>{x.role}</span><b className="nick">{people[x.who].name}</b><b className={`tag el-${ELEMENTS[x.element].key}`}>{ELEMENTS[x.element].name} {x.n}</b></li>)}
        </ul>
      </section>

      {people.length > 2 && (
        <section className="card lines">
          <h2>제일 잘 맞는 둘</h2>{two(room.best)}
          <h2>제일 안 맞는데 재밌는 둘</h2>{two(room.worst)}
          <h2>두루두루 잘 맞는 사람</h2>
          <h3><span className="nick">{people[room.center].name}</span> · {STEM_TEXT[stem(room.center)].topping}</h3>
          <Read text="*모두와의 궁합 평균이 제일 높아서* 이 사람이 있으면 국물이 부드러워져요. 나가면 방이 조용해질 수 있으니 잘해주세요." />
        </section>
      )}

      <section className="card lines">
        <h2>나랑 잘 맞는 순서</h2>
        <ol className="ranks">
          {mine.map(({ i, score }) => (
            <li key={i}>
              <span><b className="nick">{people[i].name}</b> <small>{STEM_TEXT[stem(i)].topping}</small></span><b>{score}점</b>
              <i><u style={{ width: `${score}%` }} /></i>
            </li>
          ))}
        </ol>
      </section>

      <section ref={box} className="card peek">
        <p className="peek-title">다른 단톡방은 어떨까?</p>
        <h2>{people.length}명 단톡방 100개 중{'\n'}{rank.rank}번째로 잘 맞아요</h2>
        <Histogram bins={rank.bins} at={rank.at} mark={{ name: '우리', value: room.score }} axis={['덜 맞는 방', '잘 맞는 방']} />
      </section>
    </>
  )
}
