import { useEffect, useRef, useState } from 'react'
import type { Tab } from '../flavors'
import { track } from '../log'
import type { ShareCard } from '../share'
import type { Hot } from '../spicy'
import { Chili } from './Cup'
import { SHARE, type Props } from './Result'

/** 결과 맨 끝의 매운맛. 눌러야 나온다. card가 있으면 공유 버튼도 매운맛 카드로 바뀐다. start는 친구가 매운맛까지 보여준 경우 */
export function Spicy({ tab, hot, more, card, onShare, start = false }: { start?: boolean; tab: Tab; hot: Hot; more?: string; card?: ShareCard; onShare?: Props['onShare'] }) {
  const [open, setOpen] = useState(start)
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open || start) return
    track('spicy', { tab })
    box.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
    box.current?.focus({ preventScroll: true })
    if (card) onShare?.({ card, label: SHARE, hash: '' })
  }, [open])
  if (!open) return <button className="spicy-open" onClick={() => setOpen(true)}><Chili /><span>매운맛 먹기<small>돌려 말하지 않아요</small></span></button>
  return (
    <section ref={box} tabIndex={-1} className="card spicy">
      <p className="spicy-tag"><Chili />매운맛</p>
      <h2>{hot.title}</h2>
      <p>{hot.line}</p>
      {more && <p>{more}</p>}
    </section>
  )
}
