// Mermaid diagrams. Loaded lazily so boards without Mermaid stay fast.
// Highlight per step by building `code` with classDef / class lines (see examples).
import { useEffect, useId, useState } from 'react'
import { palette } from './kit'

let n = 0

export function Mermaid({ code }: { code: string }) {
  const id = 'mmd' + useId().replace(/\W/g, '')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    import('mermaid').then(async ({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        themeVariables: {
          darkMode: false,
          background: palette.bg,
          primaryColor: palette.node,
          primaryTextColor: palette.text,
          primaryBorderColor: palette.edge,
          lineColor: palette.edge,
          secondaryColor: palette.node,
          tertiaryColor: palette.bg,
          noteBkgColor: '#fef3c7',
          noteTextColor: palette.text,
          actorBkg: palette.node,
          actorBorder: palette.edge,
          actorTextColor: palette.text,
          signalColor: palette.text,
          signalTextColor: palette.text,
        },
      })
      try {
        const out = await mermaid.render(`${id}-${n++}`, code) // unique id per render
        if (live) (setSvg(out.svg), setError(''))
      } catch (e) {
        if (live) setError(String(e))
      }
    })
    return () => {
      live = false
    }
  }, [code, id])

  if (error) return <pre style={{ color: palette.warn, padding: 12, whiteSpace: 'pre-wrap' }}>{error}</pre>
  return <div className="mermaid" dangerouslySetInnerHTML={{ __html: svg }} />
}
