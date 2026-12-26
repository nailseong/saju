import { useEffect, useState } from 'react'
import type { Tab } from '../flavors'
import { newId, track, type ShareKind } from '../log'
import type { ShareCard } from '../share'

/** 링크 하나를 공유 창으로 보내거나 복사한다. state는 잠깐 보여줄 안내 */
export function useSend(tab: Tab, hot: boolean) {
  const [state, setState] = useState('')
  useEffect(() => {
    if (!state) return
    const id = setTimeout(() => setState(''), 2500)
    return () => clearTimeout(id)
  }, [state])
  const send = async (card: ShareCard, hash: string, kind: ShareKind) => {
    // 문구를 따로 넘기면 카톡에서 말풍선이 둘로 나뉜다. 링크만 보내고 문구는 미리보기 카드가 보여준다
    // 끝의 꼬리표(ref)로 어느 공유에서 온 사람인지 안다
    const ref = newId()
    const info = { tab, kind, ref, hot, how: 'share' in navigator ? 'sheet' : 'copy' } as const
    track('share_tap', info)
    const url = new URL(`${import.meta.env.BASE_URL}s/${card.id}.html#${hash}-${ref}`, location.origin).href
    if (navigator.share) {
      try { await navigator.share({ url }); track('share_done', info) } catch { /* 공유 창을 닫은 경우 */ }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      track('share_done', info)
      setState('링크를 복사했어요')
    } catch {
      setState('복사가 안 됐어요')
    }
  }
  return { state, send }
}
