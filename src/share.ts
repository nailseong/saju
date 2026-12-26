import { STEM_TEXT, YEAR_TEXT, josa } from './content'
import type { Bond } from './engine/match'
import { BOND_TEXT, LOVE_STYLE, WORK_STYLE, WORRIES, type Tab } from './flavors'

/**
 * 공유 카드. 결과 종류마다 정적 페이지(/s/<id>.html)를 하나씩 만들어 두고 그 링크만 보낸다.
 * 메신저가 페이지의 제목과 그림을 읽어 카드 하나로 보여준다. 생일이나 점수는 링크에 넣지 않는다.
 */
export type ShareCard = { id: string; tab: Tab; title: string; desc: string; image: string }
const card = (tab: Tab, key: string, title: string, desc: string, image: string = tab): ShareCard => ({ id: key ? `${tab}-${key}` : tab, tab, title, desc, image })

export const shareMe = (stem: number, strong: boolean) =>
  card('me', `${stem}-${+strong}`, `나는 "${STEM_TEXT[stem].title[+strong]}"`, '너는 무슨 토핑이야? 생일 넣고 3초면 나와.', `me-${stem}`)
export const shareYear = (year: number, god: number, strong: boolean) =>
  card('year', `${year}-${god}-${+strong}`, `나의 ${year}년은 "${YEAR_TEXT[god][+strong].title}"`, `너의 ${year}년도 3초 만에 확인해봐.`)
export const shareLove = (god: number) => card('love', `${god}`, `나의 연애는 "${LOVE_STYLE[god].title}"`, '너의 연애 스타일은 어떤 맛이야?')
export const shareWork = (god: number) => card('work', `${god}`, `일할 때 나는 "${WORK_STYLE[god].title}"`, '너는 어떤 자리가 맞는지 확인해봐.')
export const shareWorry = (q: number | null, now: 0 | 1) =>
  q === null ? card('worry', '', '고민을 고르면 사주로 짧게 답해줘요', '너도 하나 물어봐.')
  : card('worry', `${q}-${now}`, `"${WORRIES[q].q}" 물어봤더니`, `"${WORRIES[q].now[now].title}"래. 너도 하나 물어봐.`)
export const shareMatch = (bond: Bond | null) =>
  bond === null ? card('match', '', '우리 궁합은 무슨 맛일까?', '생일 두 개만 넣으면 3초 만에 나와.')
  : card('match', bond, `우리는 "${BOND_TEXT[bond].title}"`, '너는 누구랑 궁합 볼래?')
export const shareCrowd = (rank: number, year: number) =>
  card('crowd', `${year}-${rank}`, `${year}년 운세, 100명 중 ${josa(`${rank}번째`, '이에요/예요')}`, '너는 몇 번째야? 생일만 넣으면 나와.')

/** 빌드할 때 페이지로 만들 카드 전부 */
export function allShareCards(fromYear: number): ShareCard[] {
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  const years = n(5).map((i) => fromYear + i)
  return [
    ...n(10).flatMap((s) => [shareMe(s, false), shareMe(s, true)]),
    ...years.flatMap((y) => n(10).flatMap((g) => [shareYear(y, g, false), shareYear(y, g, true)])),
    ...n(10).map(shareLove), ...n(10).map(shareWork),
    shareWorry(null, 0), ...WORRIES.flatMap((_, q) => [shareWorry(q, 0), shareWorry(q, 1)]),
    shareMatch(null), ...(Object.keys(BOND_TEXT) as Bond[]).map(shareMatch),
    ...years.flatMap((y) => n(100).map((i) => shareCrowd(i + 1, y))),
  ]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function sharePage(c: ShareCard, site: string): string {
  const [title, desc, url, image] = [c.title, c.desc, `${site}s/${c.id}.html`, `${site}og/${c.image}.png`].map(esc)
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
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="600">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace('../#${c.tab}')</script>
</head>
<body style="background:#ffd95a;font-family:sans-serif;text-align:center;padding:40px"><a href="../#${c.tab}">한컵사주 열기</a></body>
</html>
`
}
