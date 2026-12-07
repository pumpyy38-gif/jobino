import React from 'react'

/**
 * Минимальный рендер разметки статей: абзацы, ##/###, списки, **жирный**, ссылки.
 * Полноценный markdown не нужен: контент пишем сами, HTML не принимаем (XSS исключён).
 */
function inline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  let m: RegExpExecArray | null
  let key = 0
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    const token = m[0]
    if (token.startsWith('**')) nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    else {
      const label = token.slice(1, token.indexOf(']'))
      const href = token.slice(token.indexOf('(') + 1, -1)
      nodes.push(
        <a key={key++} href={href}>
          {label}
        </a>,
      )
    }
    last = m.index + token.length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

export function Article({ body }: { body: string }) {
  const blocks = body.split(/\n{2,}/)
  const out: React.ReactNode[] = []
  let list: string[] = []
  let listKey = 0

  const flush = () => {
    if (!list.length) return
    out.push(
      <ul key={`ul-${listKey++}`}>
        {list.map((li, i) => (
          <li key={i}>{inline(li)}</li>
        ))}
      </ul>,
    )
    list = []
  }

  blocks.forEach((block, i) => {
    const t = block.trim()
    if (!t) return
    if (t.startsWith('## ')) {
      flush()
      out.push(<h2 key={i}>{inline(t.slice(3))}</h2>)
    } else if (t.startsWith('### ')) {
      flush()
      out.push(<h3 key={i}>{inline(t.slice(4))}</h3>)
    } else if (/^[-—]\s/.test(t)) {
      for (const line of t.split('\n')) {
        if (/^[-—]\s/.test(line.trim())) list.push(line.trim().replace(/^[-—]\s+/, ''))
      }
    } else {
      flush()
      out.push(<p key={i}>{inline(t.replace(/\n/g, ' '))}</p>)
    }
  })
  flush()

  return <div className="prose">{out}</div>
}
