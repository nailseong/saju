/** 문장으로 나눈다. 따옴표 안의 물음표처럼 바로 뒤에 글자가 붙은 것은 문장 끝이 아니다 */
export const sentences = (text: string): string[] => text.match(/\S.*?(?:[.?!](?=\s|$)|$)/g) ?? []
/** 끝 네 글자는 붙여둔다. 글자에서 줄을 바꾸다 보면 '요.'만 다음 줄에 남기 때문 */
const tail = (t: string) => (t.length < 8 ? t : <>{t.slice(0, -4)}<span className="nb">{t.slice(-4)}</span></>)
const bold = (text: string) => text.split('*').map((t, i, all) => (i % 2 ? <b key={i}>{t}</b> : i === all.length - 1 ? tail(t) : t))

/** 풀이 한 항목. *별표* 안은 굵게, 마지막 한마디는 줄을 바꿔 형광펜으로 칠한다. plain이면 형광펜 없이 이어지는 글 */
export function Read({ text, plain = false }: { text: string; plain?: boolean }) {
  const all = sentences(text), last = plain || all.length < 2 ? null : all.pop()!
  return (
    <>
      <p className="read">{bold(all.join(' '))}</p>
      {last && <p className="read punch"><mark>{bold(last)}</mark></p>}
    </>
  )
}
