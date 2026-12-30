// 첫 화면에 필요한 메뉴 이름만. 풀이 문구는 flavors.ts에 두어 결과 화면을 열 때 받는다
/** 결과 화면(맛) 목록. 홈 메뉴 순서 그대로. band2가 있으면 컵 띠를 반반으로 칠한다 */
export const FLAVORS = [
  { id: 'me', group: '내 컵', name: '나의 사주', taste: '기본맛', band: '#d93722', band2: '', tint: '' },
  { id: 'year', group: '내 컵', name: '신년운세', taste: '떡국맛', band: '#e3a02f', band2: '', tint: '' },
  { id: 'stars', group: '내 컵', name: '별자리로 보면', taste: '은하수맛', band: '#6b5bd0', band2: '', tint: '#ddd8f7' },
  { id: 'ziwei', group: '내 컵', name: '자미두수로 보면', taste: '열두 칸 도시락맛', band: '#8d5bc0', band2: '', tint: '#ecd9f3' },
  { id: 'name', group: '내 컵', name: '이름이랑 숫자', taste: '비밀 레시피맛', band: '#5aa7a0', band2: '', tint: '#cfeae4' },
  { id: 'match', group: '같이 먹기', name: '친구랑 궁합', taste: '반반맛', band: '#3f86d1', band2: '#ee5a3d', tint: '#ffd9b0' },
  { id: 'lover', group: '같이 먹기', name: '애인이랑 궁합', taste: '커플세트맛', band: '#f07f98', band2: '#d93722', tint: '#ffd0d0' },
  { id: 'idol', group: '같이 먹기', name: '최애랑 궁합', taste: '덕질맛', band: '#8d6be0', band2: '#f07f98', tint: '#e3d8fb' },
  { id: 'room', group: '같이 먹기', name: '단톡방 라면', taste: '한 냄비맛', band: '#d93722', band2: '#e3a02f', tint: '#ffdcb0' },
  { id: 'love', group: '요즘 드는 생각', name: '내 연애 왜 이래?', taste: '하트어묵맛', band: '#f07f98', band2: '', tint: '#ffd3da' },
  { id: 'confess', group: '요즘 드는 생각', name: '고백할까 말까', taste: '매콤고추맛', band: '#ee5a3d', band2: '', tint: '#ffc9b3' },
  { id: 'work', group: '요즘 드는 생각', name: '이거 퇴사각?', taste: '삼각김밥맛', band: '#3b4a5a', band2: '', tint: '#d9e2e0' },
  { id: 'money', group: '요즘 드는 생각', name: '내 돈 다 어디 갔지', taste: '마지막 동전맛', band: '#2f7d6b', band2: '', tint: '#c9e8d8' },
  { id: 'people', group: '요즘 드는 생각', name: '사람 만나기 귀찮아', taste: '혼밥맛', band: '#94a3b8', band2: '', tint: '#dbe1ea' },
  { id: 'study', group: '요즘 드는 생각', name: '공부는 내일부터', taste: '벼락치기맛', band: '#6b7fd7', band2: '', tint: '#d5dcf8' },
  { id: 'gloom', group: '요즘 드는 생각', name: '그냥 다 답답해', taste: '콩나물해장맛', band: '#7fb24a', band2: '', tint: '#dcecb9' },
] as const
export type Tab = (typeof FLAVORS)[number]['id']
export type Pairing = 'match' | 'lover' | 'idol'
export const isPairing = (t: Tab): t is Pairing => t === 'match' || t === 'lover' || t === 'idol'
export type WorryId = 'confess' | 'work' | 'money' | 'people' | 'study' | 'gloom'
export const flavorOf = (id: Tab) => FLAVORS.find((f) => f.id === id)!

/** 고민마다 보는 기운 묶음: 0 비겁 1 식상 2 재성 3 관성 4 인성 */
export const GROUP: Record<WorryId, number> = { work: 3, confess: 1, money: 2, people: 0, study: 4, gloom: 1 }
