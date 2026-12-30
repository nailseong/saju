// 상승궁(동쪽 지평선에 떠오르던 별자리)과 중천. 생일 입력 화면에서도 쓰므로 행성 계산과 떼어 둔다
const R = Math.PI / 180
export const mod = (x: number, n = 360) => ((x % n) + n) % n
export const centuries = (utcSec: number) => (utcSec / 86400 + 2440587.5 - 2451545) / 36525
const tilt = (T: number) => (23.439291 - 0.0130042 * T) * R

/** [상승점, 중천]의 황도 경도(도) */
export function anglesOf(utcSec: number, lng: number, lat: number): [number, number] {
  const T = centuries(utcSec), e = tilt(T)
  const ramc = mod(280.46061837 + 360.98564736629 * (T * 36525) + 0.000387933 * T * T + lng) * R
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat * R) * Math.sin(e)))
  return [mod(asc / R), mod(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(e)) / R)]
}
export const signOf = (lon: number) => Math.floor(mod(lon) / 30)
