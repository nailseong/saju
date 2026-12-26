import { createContext } from 'react'

/** 매운맛 모드. 이 기기에 기억하고 홈과 결과 화면에서 바꾼다. 받은 링크는 보낸 사람이 본 맛 그대로 연다 */
const KEY = 'hancup.hot'
export const isHot = () => { try { return !!localStorage.getItem(KEY) } catch { return false } }
export const saveHot = (on: boolean) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { /* 저장이 막힌 브라우저 */ } }
export const Hot = createContext(false)

/** 19금 농담을 보여도 되나. 청소년보호법처럼 그해에 만 19세가 되는 사람부터. 태어난 해를 모르면 안 보여준다 */
export const isAdult = (birthYear: number | null | undefined, thisYear: number) => typeof birthYear === 'number' && thisYear - birthYear >= 19
