import { ANIMALS, ELEMENTS, FLAVOR, josa } from './content'
import { relationOf, type Relation } from './engine/fortune'
import type { Person } from './engine/match'
import { stemElement, tenGodOfBranch, tenGodOfStem, yearPillar, type Chart, type Pillar, type Traits } from './engine/saju'
import { GROUP, type Pairing, type WorryId } from './menu'

/**
 * 깊은 풀이. 고른 주제 하나를 서로 다른 각도 셋으로 본다.
 * 글자가 놓인 자리, 도화·역마·귀인처럼 이름 있는 글자, 하루 중 시간, 띠처럼 "이런 것도 나와?" 싶은 것만 넣는다.
 * 제목이 답이고, 글은 근거와 장면을 합쳐 두세 문장. 특정 외모, 가족, 병, 수명은 말하지 않는다.
 * 친구가 공유받아 보는 화면에도 나오므로 '나'라고 쓰지 않는다.
 */
export type Bite = { ask: string; title: string; line: string }
type Say = [title: string, line: string]
type Me = { chart: Chart; traits: Pick<Traits, 'me' | 'counts' | 'dominant' | 'strong'>; gender: 'm' | 'f' | '' }
/** open이면 공유 링크에 담긴 값만으로 계산된다. even이면 누구나 비슷한 비율로 나뉘는 것이라 드물다고 하지 않는다 */
type Angle = { ask: string; open?: boolean; even?: boolean; of: (r: Me) => number; say: Say[] }

// 십성 갈래: 0 비겁 1 식상 2 재성 3 관성 4 인성
const mineOf = (r: Me) => stemElement(r.traits.me)
/** 나 자신을 뺀 갈래별 글자 수 */
const num = (r: Me, g: number) => r.traits.counts[(mineOf(r) + g) % 5] - (g === 0 ? 1 : 0)
const most = (r: Me, groups: number[]) => groups.indexOf(groups.reduce((a, b) => (num(r, b) > num(r, a) ? b : a)))
const branches = ({ chart: c }: Me) => [c.year.b, c.month.b, c.day.b, ...(c.hour ? [c.hour.b] : [])]
const gods = ({ chart: c, traits: t }: Me) => [
  ...[c.year, c.month, c.hour].flatMap((p) => (p ? [tenGodOfStem(t.me, p.s)] : [])), ...[c.year, c.month, c.day, c.hour].flatMap((p) => (p ? [tenGodOfBranch(t.me, p.b)] : [])),
]
/** 그 갈래의 글자가 어디 있는지. 0 월(사회생활) 1 일(배우자) 2 시(늦게 피는 자리) 3 연(바깥) 4 겉에 없음 */
function spot(r: Me, groups: number[]): number {
  const { chart: c, traits: t } = r
  const has = (p: Pillar | null, stem = true) => !!p && ((stem && groups.includes(tenGodOfStem(t.me, p.s) >> 1)) || groups.includes(tenGodOfBranch(t.me, p.b) >> 1))
  const at = [has(c.month), has(c.day, false), has(c.hour), has(c.year)].indexOf(true)
  return at < 0 ? 4 : at
}

// 이름 있는 글자(신살). 삼합의 첫 글자로 찾는 것은 태어난 날과 해를 모두 기준으로 본다
const TRIO = (b: number) => b % 4 // 0 신자진 1 사유축 2 인오술 3 해묘미
const PEACH = [9, 6, 3, 0], HORSE = [2, 11, 8, 5], COVER = [4, 1, 10, 7]
const NOBLE = [[1, 7], [0, 8], [9, 11], [9, 11], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]]
const LETTERS = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]
const BLADE: Record<number, number> = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 }
const VAULT = [7, 10, 10, 1, 4] // 오행마다 창고가 되는 지지. 흙은 불과 같이 본다
const starCount = (r: Me, table: number[]) => {
  const want = [table[TRIO(r.chart.day.b)], table[TRIO(r.chart.year.b)]]
  return Math.min(2, branches(r).filter((b) => want.includes(b)).length)
}
const isGoegang = ({ chart: { day } }: Me) => (day.s === 6 || day.s === 8) && (day.b === 4 || day.b === 10)
/** 전통 이론에서 인연으로 보는 갈래: 여자는 관성, 남자는 재성 */
const partner = (r: Me) => (r.gender === 'f' ? [3] : r.gender === 'm' ? [2] : [2, 3])
/** 일지와 육합이나 삼합이 되는 시간 중 깨어 있을 때 */
const LUCKY_HOUR = [8, 5, 11, 10, 9, 8, 7, 6, 5, 5, 6, 7]

const LOVE: Angle[] = [
  { ask: '사람을 끄는 힘', of: (r) => starCount(r, PEACH), say: [
    ['알수록 빠지는 타입이에요', '첫눈에 사람을 끄는 \'도화\' 글자는 없어요. 대신 세 번째 만남부터 점수가 확 올라가요. 소개팅 한 번으로 평가받으면 손해 보는 쪽이에요.'],
    ['\'도화\'가 있어요', '가만히 있어도 눈길을 끄는 글자예요. 별 뜻 없이 웃어준 건데 상대는 그날 밤 잠을 설쳐요.'],
    ['\'도화\'가 둘이나 있어요', '하나만 있어도 인기 있다는 글자가 겹쳤어요. 좋아해주는 사람이 끊이지 않는 대신, 정리 못 한 대화방도 끊이지 않아요.'],
  ] },
  { ask: '인연이 오는 길', of: (r) => spot(r, partner(r)), say: [
    ['매일 보는 곳에 있어요', '인연을 뜻하는 글자가 사회생활 자리에 있어요. 소개팅 앱보다 회사, 학교, 자주 가는 모임이 빨라요. 벌써 인사하는 사이일 수도 있어요.'],
    ['한번 만나면 깊게 가요', '인연을 뜻하는 글자가 배우자 자리에 딱 앉아 있어요. 제자리를 찾아간 모양이라, 가볍게 시작해도 어느새 제일 중요한 사람이 돼 있어요.'],
    ['본편은 뒤에 나와요', '인연을 뜻하는 글자가 제일 늦게 피는 자리에 있어요. 어릴 때 연애가 꼬였다면 그건 예고편이었어요.'],
    ['한 다리 건너서 와요', '인연을 뜻하는 글자가 제일 바깥자리에 있어요. 친구의 친구, 동창, 예전에 알던 사람 쪽에서 이어져요. 모임 초대를 자꾸 거절하면 길이 막혀요.'],
    ['본인만 모르고 지나가요', '겉으로 보이는 글자 중에 인연을 뜻하는 글자가 없어요. 인연이 없는 게 아니라 눈치를 못 채는 거예요. 주변은 다 아는데 혼자 몰랐던 적 있죠?'],
  ] },
  { ask: '연애를 망치는 버릇', open: true, of: (r) => (r.traits.dominant - mineOf(r) + 5) % 5, say: [
    ['먼저 연락하면 지는 줄 알아요', '제일 많은 기운이 고집이에요. 보고 싶다는 말 대신 "뭐 해"를 보내놓고, 답이 늦으면 본인도 일부러 늦게 보내죠.'],
    ['서운한 걸 전부 말해버려요', '제일 많은 기운이 표현이에요. 빠짐없이 말하고 나면 본인은 후련한데, 상대는 그때부터 시작이에요.'],
    ['애인을 관리하려고 해요', '제일 많은 기운이 챙기고 관리하는 힘이에요. 밥도 일정도 챙기다 보면 어느 날 애인이 아니라 매니저가 돼 있어요.'],
    ['괜찮은 척하다 한 번에 터져요', '제일 많은 기운이 참는 힘이에요. "아니야, 괜찮아"를 열 번 쌓았다가 열한 번째에 헤어지자고 하죠. 상대는 앞의 열 번을 몰라요.'],
    ['혼자 이별까지 다녀와요', '제일 많은 기운이 생각이에요. 답장 말투가 조금만 달라도 머릿속에서는 벌써 끝났어요. 상대는 그냥 운전 중이었고요.'],
  ] },
]

const CONFESS: Angle[] = [
  { ask: '고백하는 스타일', of: (r) => +gods(r).includes(2) + 2 * +gods(r).includes(3), say: [
    ['티는 다 나는데 말을 못 해요', '마음을 말로 꺼내는 글자가 겉에 없어요. 그래서 안 하던 심부름을 하고 괜히 그 동네를 지나가죠. 상대는 "착한 사람"으로 저장해뒀을 거예요.'],
    ['밥 먹다가 툭 나와요', '느긋하게 표현하는 \'식신\'이 있어요. 분위기 잡는 것보다 맛있는 거 먹다가 나온 "나 너 좋아하는데"가 훨씬 세요.'],
    ['농담에 진심을 섞어요', '톡톡 튀는 \'상관\'이 있어요. "우리 사귈까? 농담이야" 해본 적 있죠? 상대도 헷갈려서 답을 못 한 거예요.'],
    ['말을 너무 잘해서 탈이에요', '표현하는 \'식신\'과 \'상관\'을 다 가졌어요. 말이 매끄러워서 진심도 연습한 것처럼 들려요. 한 번쯤 더듬는 게 오히려 이겨요.'],
  ] },
  { ask: '말이 제일 잘 먹히는 시간', even: true, of: (r) => LUCKY_HOUR[r.chart.day.b] - 5, say: [
    ['오전 9시 반에서 11시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 밤에 쓴 긴 글은 지우고, 아침에 "오늘 시간 돼?" 한 줄만 보내세요.'],
    ['오전 11시 반에서 낮 1시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 점심 먹자는 말로 시작하면 돼요. 배부를 때 사람은 너그러워져요.'],
    ['낮 1시 반에서 3시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 커피 마시자고 불러내기 딱 좋을 때죠. 밤 감성 빌리지 말고 환할 때 또렷하게 말하세요.'],
    ['오후 3시 반에서 5시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 나른해서 마음의 문이 제일 헐거울 때예요. 잠깐 걷자고 하세요.'],
    ['오후 5시 반에서 7시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 해 질 때라 조명은 하늘이 맡아줘요. 밥 먹고 말하려다간 밥이 안 넘어가니 만나자마자 하세요.'],
    ['저녁 7시 반에서 9시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 저녁 먹고 걷는 때죠. 집 앞까지 왔는데 발이 안 떨어지면 그게 신호예요.'],
    ['밤 9시 반에서 11시 반 사이', '배우자 자리와 짝이 맞는 시간이에요. 글보다 전화가 잘 먹혀요. 술 마신 날이면 내일 같은 시간으로 미루세요.'],
  ] },
  { ask: '차이면 이렇게 돼요', of: (r) => [0, 1, 1][num(r, 4)] ?? 2, say: [
    ['이틀이면 밥 잘 먹어요', '곱씹는 기운이 하나도 없어요. 그날은 세상이 끝난 것 같아도 금방 돌아와요. 잃을 게 제일 적은 사람이 미루고 있는 거예요.'],
    ['일주일은 슬픈 노래만 들어요', '곱씹는 기운이 적당히 있어요. 프로필 음악이 바뀌고 새벽에 글도 쓰지만, 일주일이면 스스로 웃겨서 끝나요.'],
    ['몇 년 뒤에도 이불을 차요', '곱씹는 기운이 많아요. 그날 날씨까지 기억할 거예요. 그런데 못 한 고백은 그것보다 더 오래 생각나요.'],
  ] },
]

const WORK: Angle[] = [
  { ask: '상사와의 궁합', of: (r) => { const g = gods(r), a = g.includes(7), b = g.includes(6); return (a || b) && g.includes(3) ? 0 : a && b ? 3 : a ? 1 : b ? 2 : 4 }, say: [
    ['윗사람의 허점이 다 보여요', '윗사람을 뜻하는 글자와, 윗사람을 들이받는 \'상관\'이 같이 있어요. 회의에서 던진 맞는 말이 제일 비싼 말이 되는 사주예요.'],
    ['기준 있는 상사랑 잘 맞아요', '반듯한 \'정관\'이 있어요. 규칙이 분명한 사람 밑에서는 날아다니고, 말이 매일 바뀌는 사람 밑에서는 체해요.'],
    ['센 상사 밑에서 커요', '압박을 뜻하는 \'편관\'이 있어요. 그땐 정말 싫었는데 지나고 보니 제일 많이 배운 사람, 한 명 떠오르죠?'],
    ['상사가 둘인 느낌이에요', '\'정관\'과 \'편관\'이 같이 있어요. 지시가 두 군데서 내려오고 둘 다 급하대요. 누구 말이 먼저인지부터 정해달라고 하세요.'],
    ['아무도 안 볼 때 제일 잘해요', '윗사람을 뜻하는 글자가 겉에 없어요. 뒤에서 지켜보면 손이 굳고, 맡겨두면 알아서 끝내놔요.'],
  ] },
  { ask: '옮길까, 버틸까', of: (r) => starCount(r, HORSE), say: [
    ['한곳에서 쌓을수록 세져요', '돌아다니는 \'역마\' 글자가 없어요. 새 회사에서 처음부터 증명하는 것보다, 있던 곳에서 자리를 바꾸는 쪽이 이득이 커요.'],
    ['옮길 때 한 단계씩 올라가요', '움직일수록 풀리는 \'역마\'가 있어요. 이직, 출장, 부서 이동이 다 기회예요. 한자리에 오래 있으면 엉덩이부터 들썩여요.'],
    ['한자리에 못 있는 사주예요', '\'역마\'가 둘이나 있어요. 책상보다 이동 중에 아이디어가 나와요. 밖으로 도는 일이 남들에겐 고생, 본인에겐 휴식이에요.'],
  ] },
  { ask: '남들이 모르는 무기', of: (r) => {
    const me = r.traits.me, has = (b: number) => branches(r).includes(b)
    return isGoegang(r) ? 0 : me in BLADE && has(BLADE[me]) ? 1 : has(LETTERS[me]) ? 3 : NOBLE[me].some(has) ? 2 : starCount(r, COVER) ? 4 : 5
  }, say: [
    ['위기에 강한 \'괴강\'', '태어난 날에만 붙는 드문 글자예요. 평소엔 조용하다가 다들 포기한 순간에 나서요. 일이 터지면 제일 먼저 이름이 불리죠.'],
    ['끝을 보는 \'양인\'', '칼을 쥔 글자라고 불러요. 남들이 미안해서 못 자르는 걸 잘라요. 협상과 마감에 앞장세우면 이기는 사람이에요.'],
    ['사람이 구해주는 \'천을귀인\'', '귀인 중에 으뜸으로 치는 글자예요. 망했다 싶을 때 꼭 누가 나타나요. 혼자 끙끙대지 말고 먼저 물어보세요.'],
    ['글로 이기는 \'문창\'', '글과 문서에 붙는 글자예요. 말로 하면 밀리던 게 메일로 쓰면 통과돼요. 중요한 건 꼭 글로 남기세요.'],
    ['혼자 파서 이기는 \'화개\'', '깊이 파고드는 글자예요. 남들이 지루해서 그만둔 지점부터 실력이 붙어요. 나중에 다들 물어보러 와요.'],
    ['끝까지 남는 꾸준함', '튀는 글자가 없는 고른 사주예요. 화려한 사람들이 지쳐서 나갈 때 끝까지 남아 결국 자리를 차지해요.'],
  ] },
]

const MONEY: Angle[] = [
  { ask: '돈이 들어오는 문', of: (r) => spot(r, [2]), say: [
    ['본업에서 제일 크게 벌어요', '돈을 뜻하는 글자가 사회생활 자리에 있어요. 부업 세 개보다 지금 하는 일의 값을 올리는 게 빨라요.'],
    ['손수 챙긴 돈이 남아요', '돈을 뜻하는 글자가 본인 바로 밑자리에 있어요. 남이 벌어다 준다는 돈은 믿지 마세요. 직접 만지고 세어본 돈만 남아요.'],
    ['뒤로 갈수록 커져요', '돈을 뜻하는 글자가 제일 늦게 피는 자리에 있어요. 지금 통장이 얇은 건 돈복이 없는 게 아니라 순서가 뒤인 거예요.'],
    ['아는 사람 입에서 와요', '돈을 뜻하는 글자가 제일 바깥자리에 있어요. 좋은 건수는 검색보다 소개로 먼저 와요. 요즘 뭐 하는지 주변에 떠들고 다니세요.'],
    ['쫓으면 도망가는 돈이에요', '겉으로 보이는 글자 중에 돈을 뜻하는 글자가 없어요. 돈복이 없다는 뜻은 아니에요. 돈 되는 일보다 잘하는 일을 할 때 따라와요.'],
  ] },
  { ask: '돈이 새는 구멍', of: (r) => most(r, [0, 1, 3, 4]), say: [
    ['사람한테 새요', '돈을 같이 쓰는 기운이 제일 많아요. 밥값은 먼저 내고, 빌려준 돈은 말도 못 꺼내죠. 이체 내역에 가게보다 사람 이름이 많을걸요?'],
    ['기분한테 새요', '즐기는 기운이 제일 많아요. 좋아도 사고 속상해도 사요. 물건이 아니라 그날 기분에 돈을 낸 거예요.'],
    ['체면한테 새요', '남의 눈을 신경 쓰는 기운이 제일 많아요. 축의금과 선물은 안 아끼면서 본인 점심은 아끼죠.'],
    ['"언젠가 쓸 것"한테 새요', '배우고 모으는 기운이 제일 많아요. 결제만 한 강의, 안 읽은 책, 상자째 둔 장비가 증거예요.'],
  ] },
  { ask: '돈 창고가 있을까', of: (r) => +branches(r).includes(VAULT[(mineOf(r) + 2) % 5]), say: [
    ['창고 대신 수도꼭지예요', '돈을 쌓아두는 \'재고\' 글자는 없어요. 대신 흐르는 돈이라 꽉 막히는 일도 적어요. 모으는 건 의지 말고 자동이체한테 맡기세요.'],
    ['창고를 갖고 태어났어요', '돈을 쌓아두는 \'재고\'라는 글자가 있어요. 한번 모으기 시작하면 남들보다 오래가요. 문제는 본인도 창고 열쇠를 어디 뒀는지 모른다는 거예요.'],
  ] },
]

const HANDS = ['막힐 때 손 내밀어주는 \'천을귀인\'의 띠예요. ', '태어난 날의 글자와 정면으로 마주 보는 띠예요. ']
const PEOPLE: Angle[] = [
  { ask: '사람 배터리', of: (r) => { const d = num(r, 0) + num(r, 1) - num(r, 3) - num(r, 4); return d >= 2 ? 2 : d <= -2 ? 0 : 1 }, say: [
    ['혼자 있어야 충전돼요', '안으로 모으는 기운이 더 많아요. 재밌게 놀고 와도 집에 오면 불 끄고 누워야 해요. 싫었던 게 아니라 다 쓴 거예요.'],
    ['두 시간이 딱 좋아요', '밖으로 쓰는 기운과 안으로 모으는 기운이 비슷해요. 1차까지는 제일 재밌고, 2차 가는 길부터 말이 없어지죠.'],
    ['편한 사람은 만나야 충전돼요', '밖으로 쓰는 기운이 더 많아요. 편한 사람을 만나고 오면 오히려 힘이 나죠. 귀찮은 건 사람이 아니라 어색한 자리예요.'],
  ] },
  { ask: '도와주는 띠', open: true, even: true, of: (r) => [0, 1, 2, 2, 0, 1, 0, 4, 3, 3][r.traits.me], say: [
    ['소띠와 양띠', `${HANDS[0]}연락처에 있으면 밥 한번 사두세요. 나중에 몇 배로 돌아와요.`],
    ['쥐띠와 원숭이띠', `${HANDS[0]}툭 던진 조언이 잔소리 같아도 적어두는 게 좋아요.`],
    ['닭띠와 돼지띠', `${HANDS[0]}이상하게 부탁하기 편했던 사람이 있다면 이 띠일지도 몰라요.`],
    ['토끼띠와 뱀띠', `${HANDS[0]}급할 때 전화하면 꼭 받는 사람, 무슨 띠인지 한번 물어보세요.`],
    ['호랑이띠와 말띠', `${HANDS[0]}처음엔 세 보여도 제일 먼저 편들어주는 쪽이에요.`],
  ] },
  { ask: '유독 부딪히는 띠', even: true, of: (r) => (r.chart.day.b + 6) % 12, say: Array.from({ length: 12 }, (_, b): Say => [`${ANIMALS[b]}띠`, HANDS[1] + [
    '한쪽이 달아오르면 한쪽이 식어요. 톡으로 싸우면 끝이 안 나니 얼굴 보고 푸세요.',
    '둘 다 절대 안 져요. 먼저 웃는 쪽이 이기는 사이예요.',
    '둘 다 급해서 먼저 가려다 부딪혀요. 맡을 일을 나누면 오히려 제일 빠른 팀이 돼요.',
    '말 한마디가 유독 크게 박혀요. 농담도 이 띠 앞에서는 한 번 걸러서 하세요.',
    '서로 자기 말이 맞대요. 누가 맞는지 가리지 말고 밥 먹으러 가세요.',
    '생각하는 순서가 정반대예요. 이해하려 하지 말고 결론부터 물어보면 편해요.',
  ][b % 6]]) },
]

const STUDY: Angle[] = [
  { ask: '타고난 공부 머리', of: (r) => (branches(r).includes(LETTERS[r.traits.me]) ? 0 : starCount(r, COVER) ? 1 : num(r, 1) >= 2 ? 2 : 3), say: [
    ['글이 붙는 \'문창\'이 있어요', '시험과 글에 붙는 글자예요. 눈으로 열 번 읽는 것보다 한 장으로 줄여서 쓰는 순간 외워져요.'],
    ['혼자 파고드는 \'화개\'가 있어요', '한번 빠지면 깊게 들어가는 글자예요. 스터디에 가면 수다만 떨고 오고, 혼자 문 닫고 하면 이틀 치를 해요.'],
    ['남한테 설명해야 외워져요', '말로 풀어내는 기운이 많아요. 친구든 인형이든 앉혀놓고 가르쳐보세요. 말이 막히는 데가 모르는 데예요.'],
    ['몸을 움직여야 외워져요', '가만히 앉아 외우는 글자가 약해요. 손으로 쓰고, 걸으면서 중얼거리면 책상에서보다 빨리 붙어요.'],
  ] },
  { ask: '머리가 제일 맑은 시간', open: true, even: true, of: mineOf, say: [
    ['밤 9시 반부터 새벽 1시 반', '배우는 기운이 물이라 밤에 제일 잘 돌아요. 아침형 인간이 못 된다고 자책하지 말고, 밤에 한 시간만 휴대폰을 치우세요.'],
    ['새벽부터 아침 7시 반까지', '배우는 기운이 나무라 해 뜰 때 제일 잘 자라요. 전날 밤 세 시간보다 아침 한 시간이 길어요.'],
    ['오전 9시 반부터 낮 1시 반', '배우는 기운이 불이라 해가 높을 때 제일 밝아요. 어려운 건 점심 전에 끝내고 오후에는 쉬운 것만 하세요.'],
    ['아침 8시, 낮 2시, 저녁 8시쯤', '배우는 기운이 흙이라 하루에 몇 번씩 나눠서 와요. 길게 버티지 말고 이때마다 짧게 끊어 하세요.'],
    ['오후 3시 반부터 저녁 7시 반', '배우는 기운이 쇠라 해가 기울 때 제일 날카로워요. 오전을 날렸다고 하루를 포기하면 제일 좋은 시간을 버리는 거예요.'],
  ] },
  { ask: '딴짓의 정체', of: (r) => most(r, [0, 1, 2, 3]), say: [
    ['친구예요', '어울리는 기운이 제일 많아요. 잠깐 답장만 한다는 게 통화가 되고, 통화가 약속이 되죠. 알림 말고 사람을 꺼두세요.'],
    ['갑자기 재밌어진 모든 것', '노는 기운이 제일 많아요. 시험 기간에는 책상 정리도 재밌고 뉴스도 재밌죠. 쉬는 시간을 먼저 정해두면 덜 새요.'],
    ['"이거 해서 뭐 하지?"예요', '현실을 따지는 기운이 제일 많아요. 펜을 잡으면 쓸모부터 계산하죠. 끝내면 본인에게 줄 상금을 정해두세요.'],
    ['걱정이에요', '책임지는 기운이 제일 많아요. 공부하면서 안 한 일을 걱정하고, 그 일을 하면서 공부를 걱정하죠. 걱정은 종이에 적어서 덮어두세요.'],
  ] },
]

const GLOOM: Angle[] = [
  { ask: '답답함의 뿌리', of: (r) => most(r, [0, 2, 3, 4]), say: [
    ['양보가 안 돼서예요', '버티는 기운이 제일 많아요. 져주면 끝날 일을 혼자 붙들고 있죠. 이기는 것과 편한 것 중에 하나만 고르세요.'],
    ['챙길 게 너무 많아서예요', '현실을 챙기는 기운이 제일 많아요. 돈, 일정, 남의 부탁까지 머릿속에 창이 스무 개쯤 열려 있어요. 세 개만 닫아보세요.'],
    ['참는 게 버릇이 돼서예요', '눌러 참는 기운이 제일 많아요. 화난 줄도 모르다가 엉뚱한 데서 짜증이 나죠. 진짜 이유는 사흘 전쯤에 있어요.'],
    ['생각이 제자리를 돌아서예요', '생각하는 기운이 제일 많아요. 같은 고민을 문장만 바꿔서 또 하고 있어요. 열 번 생각했으면 이제 한 번 움직일 차례예요.'],
  ] },
  { ask: '이걸 하면 풀려요', open: true, even: true, of: mineOf, say: [
    ['노래방이나 볕 좋은 곳', '속을 뚫어주는 기운이 불이에요. 큰 소리를 내거나 볕을 쬐면 이유 없이 나아져요. 어두운 방에서 영상만 보는 게 제일 안 맞아요.'],
    ['요리나 청소', '속을 뚫어주는 기운이 흙이에요. 손으로 만지고 결과가 바로 보이는 일이면 돼요. 싱크대 하나만 닦아도 속이 같이 닦여요.'],
    ['버리고 정리하기', '속을 뚫어주는 기운이 쇠예요. 안 입는 옷, 안 쓰는 앱, 안 읽는 단톡방부터 잘라내세요. 딱 열 개만 버려도 시원해요.'],
    ['긴 샤워나 물가 산책', '속을 뚫어주는 기운이 물이에요. 누구한테 털어놓는 것보다 물소리를 듣는 게 빨라요. 어깨부터 내려가요.'],
    ['걸으면서 수다 떨기', '속을 뚫어주는 기운이 나무예요. 앉아서 풀면 더 꼬이고 걸으면 풀려요. 친구랑 통화하면서 동네 한 바퀴면 돼요.'],
  ] },
  { ask: '유독 처지는 시간', open: true, even: true, of: mineOf, say: [
    ['오후 3시 반부터 저녁 7시 반', '누르는 기운이 쇠라 해가 기울 때 제일 세요. 이때 드는 "나만 뒤처졌나" 하는 생각은 사실이 아니라 시간 탓이에요.'],
    ['밤 9시 반부터 새벽 1시 반', '누르는 기운이 물이라 밤에 제일 깊어요. 이 시간에 내린 결론은 다 무효예요. 아침에 다시 읽으면 웃음이 나요.'],
    ['새벽에 잠깐 깼을 때', '누르는 기운이 나무라 새벽에 제일 세요. 잠깐 깼다가 10년 뒤 걱정까지 가면 못 돌아와요. 휴대폰은 보지 마세요.'],
    ['오전 9시 반부터 점심까지', '누르는 기운이 불이라 해가 오를 때 제일 세요. 오전에 다 싫은 건 성격 탓이 아니에요. 큰 결정은 오후로 미루세요.'],
    ['낮 2시쯤과 저녁 8시쯤', '누르는 기운이 흙이라 하루 사이사이에 와요. 밥 먹고 갑자기 다 귀찮아지는 게 그거예요. 조금만 지나면 넘어가요.'],
  ] },
]

/** 한 해를 돈, 사람, 일로 나눠 본다. 올해 천간과 지지가 어느 갈래인지로 갈린다 */
const yearAngles = (year: number): Angle[] => {
  const p = yearPillar(year)
  const has = (r: Me, g: number) => [tenGodOfStem(r.traits.me, p.s) >> 1, tenGodOfBranch(r.traits.me, p.b) >> 1].includes(g)
  return [
    { ask: '올해 돈은', open: true, of: (r) => (has(r, 2) ? (r.traits.strong ? 0 : 1) : has(r, 1) ? 2 : has(r, 0) ? 3 : 4), say: [
      ['부른 만큼 받는 해예요', '돈의 기운이 들어오고 받쳐줄 힘도 있어요. 값을 올려 부르기 좋은 때예요. 먼저 말 안 하면 아무도 안 올려줘요.'],
      ['기회는 오는데 손이 모자라요', '돈의 기운은 들어오는데 받쳐줄 힘이 약해요. 셋을 다 잡으려다 하나도 못 잡기 쉬워요. 제일 확실한 하나만 고르세요.'],
      ['재주가 돈으로 바뀌어요', '돈이 바로 오지는 않고, 보여준 것이 나중에 돈이 되는 해예요. 취미라고 넘긴 것에 값을 붙여보세요.'],
      ['사람 따라 들어오고 나가요', '사람을 부르는 기운이라 돈도 같이 움직여요. 모임, 선물, 부탁이 줄줄이 와요. 빌려줄 땐 못 받아도 되는 만큼만요.'],
      ['조용해서 모으기 좋아요', '돈의 기운이 크게 움직이지 않아요. 대박도 없지만 새는 것도 적어서, 자동이체 하나만 걸어둬도 연말에 뿌듯해요.'],
    ] },
    { ask: '올해 사람은', open: true, of: (r) => (has(r, 0) ? 0 : has(r, 1) ? 1 : has(r, 4) ? 2 : 3), say: [
      ['편도 늘고 라이벌도 늘어요', '비슷한 사람이 주변에 모여요. 든든한데 은근히 비교도 돼요. 부러우면 숨기지 말고 물어보는 쪽이 이겨요.'],
      ['먼저 말 거는 쪽이 이겨요', '표현하는 기운이 들어와서 말 한마디로 친해져요. 대신 뒷말도 빨리 퍼지니 없는 사람 얘기는 참으세요.'],
      ['기댈 사람이 생겨요', '챙겨주는 기운이 들어와요. 선배든 친구든 먼저 손을 내미는 사람이 있어요. 괜찮다고 사양하지 말고 받으세요.'],
      ['남을 사람만 남아요', '사람보다 할 일이 앞서는 해예요. 뜸해지는 사이가 생기지만 서운해할 일은 아니에요. 그래도 남은 사람이 진짜예요.'],
    ] },
    { ask: '올해 일은', open: true, of: (r) => (has(r, 3) ? (r.traits.strong ? 0 : 1) : has(r, 4) ? 3 : has(r, 1) ? 2 : 4), say: [
      ['책임도 이름도 커져요', '자리를 주는 기운이 들어오고 감당할 힘도 있어요. 부담스러운 제안이 와도 일단 조건부터 들어보세요.'],
      ['다 해내면 더 와요', '누르는 기운이 들어오는데 버틸 힘이 약해요. 무리해서 끝내면 다음엔 두 배로 와요. 거절도 실력이에요.'],
      ['시키는 일이 싫어져요', '내 방식대로 해보고 싶은 기운이 들어와요. 사표부터 쓰지 말고 작은 것 하나만 제안해보세요. 의외로 통과돼요.'],
      ['배워둔 게 쓸모가 생겨요', '배움과 문서의 기운이 들어와요. 자격증, 계약, 글쓰기에 운이 붙어요. 미뤄둔 공부가 있다면 지금이에요.'],
      ['하던 일에 속도가 붙어요', '새 판을 벌이기보다 익숙한 일을 더 잘하게 되는 해예요. 남들 이직 소식에 흔들리지만 않으면 돼요.'],
    ] },
  ]
}

export type DeepTab = 'year' | 'love' | WorryId
export const anglesOf = (tab: DeepTab, year: number): Angle[] =>
  tab === 'year' ? yearAngles(year) : { love: LOVE, confess: CONFESS, work: WORK, money: MONEY, people: PEOPLE, study: STUDY, gloom: GLOOM }[tab]

/** 풀이 셋. guest면 링크로 알 수 있는 것만. i는 anglesOf에서의 순서 */
export const bitesOf = (tab: DeepTab, r: Me, year: number, guest: boolean): (Bite & { i: number })[] =>
  anglesOf(tab, year).flatMap((a, i) => {
    if (guest && !a.open) return []
    const [title, line] = a.say[a.of(r)]
    return [{ i, ask: a.ask, title, line }]
  })

/* ---------- 달마다의 흐름 ---------- */

/** 양력 m월의 월주. 절기로 바뀌어서 실제로는 매달 5일쯤 시작하고, 1월은 아직 지난해에 든다 */
export function monthPillar(year: number, m: number): Pillar {
  const b = m % 12
  return { s: ((yearPillar(m === 1 ? year - 1 : year).s % 5) * 2 + 2 + ((b + 10) % 12)) % 10, b }
}
export type MonthLine = { level: number[]; best: number[]; bad: number | null; text: string }
const pick = (v: number[]) => v.map((x, i) => ({ x, m: i + 1 }))
/** 제일 좋은 달. 똑같이 좋은 달은 함께 고르고, 하나뿐이면 셋이 넘지 않는 선에서 다음으로 좋은 달까지 */
function top(v: number[]): number[] {
  const at = (x: number) => pick(v).filter((a) => a.x === x).map((a) => a.m)
  const [first, second] = [...new Set(v)].sort((a, b) => b - a), one = at(first)
  const more = one.length === 1 && second > 0 ? [...one, ...at(second)] : one
  return (more.length > 3 && one.length === 1 ? one : more).sort((a, b) => a - b)
}
const names = (ms: number[]) => ms.map((m) => `${m}월`).join(ms.length === 2 ? '과 ' : ', ')
const scale = (v: number[]) => { const lo = Math.min(...v), hi = Math.max(...v); return v.map((x) => (hi === lo ? 0.5 : (x - lo) / (hi - lo))) }

export const MONTH_TIP: Record<'love' | WorryId, { title: string; tip: string }> = {
  love: { title: '인연이 움직이는 달', tip: '소개도 데이트도 이때 잡으세요. 집에만 있으면 그냥 지나가요.' },
  confess: { title: '말이 술술 나오는 달', tip: '이때로 날짜부터 잡으세요. 날을 잡으면 반은 한 거예요.' },
  work: { title: '제안이 움직이는 달', tip: '면담이나 이력서는 이때 맞춰 준비하세요. 홧김에 던지기엔 아까운 달이에요.' },
  money: { title: '돈이 움직이는 달', tip: '연봉 얘기, 정산, 못 받은 돈까지 이때 꺼내세요.' },
  people: { title: '사람이 모이는 달', tip: '약속은 이때 몰아 잡고, 나머지 달은 눈치 보지 말고 쉬세요.' },
  study: { title: '머리에 잘 들어오는 달', tip: '새로 배우거나 시험을 잡는다면 이때예요. 같은 시간을 앉아 있어도 더 남아요.' },
  gloom: { title: '숨통이 트이는 달', tip: '미뤄둔 말과 하고 싶던 일은 이때 꺼내세요. 같은 말도 덜 걸려요.' },
}

/** 주제의 기운이 진한 달. 천간보다 지지를 조금 더 친다 */
export function topicMonths(tab: 'love' | WorryId, r: Me, year: number): MonthLine {
  const want = tab === 'love' ? partner(r) : [GROUP[tab]]
  const v = Array.from({ length: 12 }, (_, i) => {
    const p = monthPillar(year, i + 1)
    return +want.includes(tenGodOfStem(r.traits.me, p.s) >> 1) + 1.25 * +want.includes(tenGodOfBranch(r.traits.me, p.b) >> 1)
  })
  const best = top(v)
  return { level: v.map((x) => x / 2.25), best, bad: null, text: `${josa(names(best), '이/가')} 제일 진해요. ${MONTH_TIP[tab].tip}` }
}

// 힘이 약하면 받쳐주는 달이, 세면 힘을 쓰는 달이 편하다
const EASE = { weak: [1.5, -0.5, -1, -1.5, 2], strong: [-1, 1.5, 2, 1, -1.5] }
export function yearMonths(r: Me, year: number): MonthLine {
  const ease = EASE[r.traits.strong ? 'strong' : 'weak']
  const v = Array.from({ length: 12 }, (_, i) => { const p = monthPillar(year, i + 1); return ease[tenGodOfStem(r.traits.me, p.s) >> 1] + 1.2 * ease[tenGodOfBranch(r.traits.me, p.b) >> 1] })
  const best = top(v), bad = v.indexOf(Math.min(...v)) + 1
  return { level: scale(v), best, bad, text: `중요한 일은 ${names(best)}에 몰아두세요. ${bad}월은 벌이지 말고 쉬어가는 달이에요.` }
}

const CLOSE: Record<Relation, number> = { pair: 2, trio: 1.5, same: 0.5, none: 0, friction: -1, awkward: -1, clash: -2 }
/** 두 사람의 태어난 날과 모두 잘 맞는 달. 지지만 보므로 해마다 같다 */
export function pairMonths(kind: Pairing, a: Person, b: Person): MonthLine {
  const v = Array.from({ length: 12 }, (_, i) => CLOSE[relationOf(a.chart.day.b, (i + 1) % 12)] + CLOSE[relationOf(b.chart.day.b, (i + 1) % 12)])
  const best = top(v), bad = v.indexOf(Math.min(...v)) + 1
  const good = { match: `여행이나 큰 약속은 ${names(best)}에 잡으세요`, lover: `여행이나 이벤트는 ${names(best)}에 잡으세요`, idol: `티켓팅이나 응모는 ${names(best)}에 노려보세요` }[kind], care = { match: '괜한 말로 서운해지기 쉬워요', lover: '작은 일로 다투기 쉬워요', idol: '떡밥이 없어도 탈덕은 참으세요' }[kind]
  return { level: scale(v), best, bad, text: `${good}. ${bad}월에는 ${care}.` }
}

/* ---------- 두 사람 ---------- */

const IDOL_POINT: Say[] = [
  ['볼 때마다 늘어 있는 거예요', '나무의 기운이라 멈추지 않고 자라요. 작년 영상이랑 비교하다가 밤을 새운 적 있죠?'],
  ['켜지는 순간 달라지는 거예요', '불의 기운이라 시작하면 분위기가 확 바뀌어요. 평소와 다른 그 순간에 넘어간 거예요.'],
  ['한결같은 거예요', '흙의 기운이라 예전 영상이나 지금이나 사람이 같아요. 그래서 한번 좋아하면 못 빠져나와요.'],
  ['빈틈없이 해내는 거예요', '쇠의 기운이라 대충 하는 법이 없어요. 남들은 모르는 디테일을 혼자 발견하고 소리 질렀을 거예요.'],
  ['속을 알 수 없는 거예요', '물의 기운이라 다 보여주지 않아요. 알 것 같으면 또 모르겠어서 자꾸 찾아보게 돼요.'],
]
/** names는 화면에서 부르는 이름. '나'면 '내가'로 읽는다 */
export function pairBites(kind: Pairing, a: Person, b: Person, [na, nb]: [string, string]): Bite[] {
  const is = (n: string) => (n === '나' ? '내가' : josa(n, '이/가'))
  const A = a.traits.counts, B = b.traits.counts
  const both = A.map((n, e) => n + B[e]), low = both.indexOf(Math.min(...both)), f = FLAVOR[low]
  const place: Bite = {
    ask: kind === 'idol' ? '최애 생각하며 갈 곳' : kind === 'lover' ? '둘이 잘 풀리는 데이트' : '둘이 가면 재밌는 곳', title: f.place,
    line: `둘을 합쳐도 ${josa(ELEMENTS[low].name, '이/가')} ${both[low] ? `${both[low]}개뿐이에요` : '하나도 없어요'}. ${kind === 'idol' ? '이 기운이 있는 데서 노래를 들으면 유난히 더 와닿아요' : '이 기운이 있는 데서 만나면 덜 싸우고 더 오래 놀아요'}. 메뉴는 ${josa(f.food, '이/가')} 딱이에요.`,
  }
  if (kind === 'idol') {
    const mine = stemElement(a.traits.me), spend = A[(mine + 1) % 5] + A[(mine + 2) % 5], [title, line] = IDOL_POINT[stemElement(b.traits.me)]
    const risk: Say = spend >= 4 ? ['이미 늦었어요', '한정판이라는 말에 손이 먼저 나가요. 통장은 비었는데 후회는 없다는 게 제일 무서워요.']
      : spend >= 2 ? ['딱 하나만 사려다 세트로 사요', '평소엔 잘 참다가 예쁜 걸 보면 무너져요. 장바구니에 하루만 재워두세요.']
        : ['지갑은 안전해요', '마음은 다 줘도 돈은 따져보고 써요. 대신 무료로 볼 수 있는 건 전부 봤죠?']
    return [{ ask: '여기에 넘어간 거예요', title, line }, { ask: '지갑 위험도', title: risk[0], line: `즐기고 쓰는 기운이 ${spend}개예요. ${risk[1]}` }, place]
  }
  const ego = [a, b].map((p) => p.traits.counts[stemElement(p.traits.me)] - 1), names2 = `${na} ${ego[0]}개, ${nb} ${ego[1]}개`
  const sorry: Say = ego[0] !== ego[1]
    ? [`${is(ego[0] < ego[1] ? na : nb)} 먼저 해요`, `고집을 뜻하는 기운이 ${names2}예요. 잘못해서가 아니라 어색한 걸 못 참아서 먼저 하는 거예요. 받는 쪽은 이긴 게 아니에요.`]
    : ego[0] >= 2 ? ['아무도 안 해요', `고집을 뜻하는 기운이 똑같이 ${ego[0]}개씩이에요. 누가 먼저 말 거나 보다가 사흘이 가요. 웃긴 사진 하나 보내는 걸로 끝내세요.`]
      : ['둘 다 금방 풀려요', `고집을 뜻하는 기운이 똑같이 ${ego[0]}개씩이라 오래 못 싸워요. 대신 왜 싸웠는지 얘기를 안 해서 같은 걸로 또 싸워요.`]
  const rest = [{ ask: '싸우면 먼저 사과하는 사람', title: sorry[0], line: sorry[1] }, place]
  if (kind === 'lover') {
    const say = [a, b].map((p) => p.traits.counts[(stemElement(p.traits.me) + 1) % 5]), n = `${na} ${say[0]}개, ${nb} ${say[1]}개`
    const love: Say = say[0] !== say[1]
      ? [`${is(say[0] > say[1] ? na : nb)} 먼저 말해요`, `표현하는 기운이 ${n}예요. 말이 적은 쪽도 마음이 작은 건 아니에요. 말 대신 데리러 오거나 충전기를 챙겨주고 있을 거예요.`]
      : say[0] >= 1 ? ['둘 다 아끼지 않아요', `표현하는 기운이 똑같이 ${say[0]}개씩이에요. 둘이 있을 때 말투는 친구들한테 절대 들키면 안 돼요.`]
        : ['둘 다 상대가 먼저 하길 기다려요', '표현하는 기운이 둘 다 없어요. 속으로는 매일 하는데 입 밖으로는 안 나와요. 글로 먼저 시작해보세요.']
    return [{ ask: '좋아한다고 더 자주 말하는 사람', title: love[0], line: love[1] }, ...rest]
  }
  const speed = [A, B].map((c) => c[0] + c[1] - c[3] - c[4] > 0)
  const reply: Say = speed[0] && speed[1] ? ['둘 다 칼답이에요', '둘 다 급한 나무와 불이 더 많아요. 톡이 탁구처럼 오가고, 한쪽이 한 시간만 조용해도 사건이에요.']
    : !speed[0] && !speed[1] ? ['둘 다 느긋해요', '둘 다 급한 나무와 불이 많지 않아요. 저녁에 물어본 걸 다음 날 답해도 이상하지 않은 사이예요.']
      : [`${is(speed[0] ? na : nb)} 훨씬 빨라요`, `급한 나무와 불이 ${speed[0] ? na : nb}에게 더 많아요. 다른 한쪽의 늦은 답장은 식은 게 아니라 문장을 고르는 중이에요.`]
  return [{ ask: '답장 속도', title: reply[0], line: reply[1] }, ...rest]
}

/* ---------- 단톡방 ---------- */

const ROLES = ['일 벌이는 사람', '분위기 띄우는 사람', '다 받아주는 사람', '정산하고 자르는 사람', '조용히 다 읽는 사람']
/** 한 사람에 역할 하나씩. 그 기운을 제일 많이 가진 사람부터 맡는다. 다섯 명까지만 정해진다 */
export function rolesOf(people: Person[]): { who: number; element: number; n: number; role: string }[] {
  const all = people.flatMap((p, who) => p.traits.counts.map((n, element) => ({ who, element, n }))).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.who - b.who)
  const out: typeof all = []
  for (const x of all) if (!out.some((o) => o.who === x.who || o.element === x.element)) out.push(x)
  return out.sort((a, b) => a.element - b.element).map((x) => ({ ...x, role: ROLES[x.element] }))
}

