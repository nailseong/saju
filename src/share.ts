import { STEM_TEXT, YEAR_TEXT, josa } from './content'
import { LOVE_STYLE, WORRIES, comboOf, flavorOf, type Pairing, type Tab, type WorryId } from './flavors'

/**
 * 공유 카드. 결과 종류마다 정적 페이지(/s/<id>.html)를 하나씩 만들어 두고 그 링크만 보낸다.
 * 메신저가 페이지의 제목과 그림을 읽어 카드 하나로 보여준다. 생일은 링크에 넣지 않는다.
 * 궁합 링크만 # 뒤에 궁합 계산용 기운(engine/match.ts의 코드)을 싣는다. # 뒤는 서버로 전송되지 않는다.
 */
export type ShareCard = { id: string; tab: Tab; title: string; desc: string; image: string }
const andOf = (a: number, b: number) => a === b ? `${STEM_TEXT[a].topping} 둘이` : `${josa(STEM_TEXT[a].topping, '이랑/랑')} ${josa(STEM_TEXT[b].topping, '이/가')}`
const card = (tab: Tab, key: string, title: string, desc: string, image: string = tab): ShareCard => ({ id: key ? `${tab}-${key}` : tab, tab, title, desc, image })

export const shareMe = (stem: number, strong: boolean) =>
  card('me', `${stem}-${+strong}`, `나는 "${STEM_TEXT[stem].title[+strong]}"`, '무슨 토핑인지 궁금하면 생일만 넣어봐. 3초면 나와.', `me-${stem}`)
export const shareYear = (year: number, god: number, strong: boolean) =>
  card('year', `${year}-${god}-${+strong}`, `나의 ${year}년은 "${YEAR_TEXT[god][+strong].title}"`, `${year}년 운세, 생일만 넣으면 3초면 나와.`)
export const shareLove = (god: number) => card('love', `${god}`, `나의 연애는 "${LOVE_STYLE[god].title}"`, '연애 스타일 궁금하면 생일만 넣어봐. 3초면 나와.')
export const shareWorry = (id: WorryId, now: 0 | 1) =>
  card(id, `${now}`, `"${flavorOf(id).name}" 물어봤더니`, `"${WORRIES[id].now[now].title}"래. 생일만 넣으면 바로 답해줘.`)
export const shareAsk = (kind: Pairing) =>
  kind === 'match' ? card(kind, 'ask', '우리 궁합 몇 점일까?', '내 건 넣어뒀어. 생일만 넣으면 바로 나와.')
  : card(kind, 'ask', '우리 진짜 잘 맞을까?', '내 건 넣어뒀어. 생일만 넣으면 바로 나와.')
/** 두 사람의 일간. 상대에게도, 다른 친구에게도 보낼 수 있어서 "우리"나 "너"라고 하지 않는다. 그림은 순서와 상관없이 하나 */
export const shareMatch = (kind: Pairing, a: number, b: number) =>
  card(kind, `${a}-${b}`, `${andOf(a, b)} 만나면 "${comboOf(a, b)}"`, `${kind === 'lover' ? '커플' : '친구'} 궁합 나왔어. 몇 점인지 눌러서 봐봐.`, `pair-${Math.min(a, b)}-${Math.max(a, b)}`)

/** 빌드할 때 페이지로 만들 카드 전부 */
export function allShareCards(fromYear: number): ShareCard[] {
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  const years = n(5).map((i) => fromYear + i)
  return [
    ...n(10).flatMap((s) => [shareMe(s, false), shareMe(s, true)]),
    ...years.flatMap((y) => n(10).flatMap((g) => [shareYear(y, g, false), shareYear(y, g, true)])),
    ...n(10).map(shareLove),
    ...(Object.keys(WORRIES) as WorryId[]).flatMap((id) => [shareWorry(id, 0), shareWorry(id, 1)]),
    ...(['match', 'lover'] as const).flatMap((k) => [shareAsk(k), ...n(100).map((i) => shareMatch(k, Math.floor(i / 10), i % 10))]),
  ]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function sharePage(c: ShareCard, site: string): string {
  // og:url은 넣지 않는다. 메신저가 그 주소로 바꿔 열면 # 뒤의 궁합 코드가 사라진다
  const [title, desc, image] = [c.title, c.desc, `${site}og/${c.image}.png`].map(esc)
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="한컵사주">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="600">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace('../#${c.tab}' + (location.hash.length > 1 ? '/' + location.hash.slice(1) : ''))</script>
</head>
<body style="background:#ffd95a;font-family:sans-serif;text-align:center;padding:40px"><a href="../#${c.tab}">한컵사주 열기</a></body>
</html>
`
}
