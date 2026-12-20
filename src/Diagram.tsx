import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { Graph } from './engine/graph'
import type { Exercise } from './engine/exercises'

type Props = {
  graph: Graph
  positions?: Exercise['positions']
  pick: (n: string) => void
  state: (n: string) => [string, string]
  disabled?: boolean
}

// A scrollable drawing surface keeps the node buttons legible on phones.
export function Diagram({ graph, positions, pick, state, disabled }: Props) {
  const marker = useId()
  const surface = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(460)
  useLayoutEffect(() => {
    const box = surface.current!
    const resize = () => setWidth(box.clientWidth)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])
  const count = graph.labels.length
  const size = Math.max(...graph.labels.map((v) => v.length)) > 4 ? 78 : 46
  const side = Math.max(300, Math.ceil((count * (size + 22)) / Math.PI) + 120)
  const w = positions ? Math.max(250, width) : Math.max(width, side),
    h = positions ? 290 : side
  const points = new Map(
    graph.labels.map((n, i) => {
      const theta = (2 * Math.PI * i) / count - Math.PI / 2
      const point = positions?.[n]
      const pad = graph.edges.some(([a, b]) => a === b) ? 83 : 54
      const x = point
        ? (w * point[0]) / 100
        : count === 1
          ? w / 2
          : w / 2 + (w / 2 - pad) * Math.cos(theta)
      const y = point
        ? (h * point[1]) / 100
        : count === 1
          ? h / 2
          : h / 2 + (h / 2 - pad) * Math.sin(theta)
      return [n, [x, y]]
    }),
  )
  return (
    <div className="canvas" ref={surface}>
      <div
        className="graph"
        style={{ width: w, height: h, minHeight: h, margin: 'auto' }}
      >
        <svg aria-hidden="true" width={w} height={h}>
          <defs>
            <marker
              id={marker}
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0 0L6 3L0 6Z" fill="#476c65" />
            </marker>
          </defs>
          {graph.edges.map(([a, b]) => {
            const [x, y] = points.get(a)!,
              [u, v] = points.get(b)!
            const len = Math.hypot(u - x, v - y) || 1
            const dx = (u - x) / len,
              dy = (v - y) / len
            const both = graph.directed && graph.adjacent.get(b)!.includes(a)
            const shift = both ? 6 : 0
            const end = size / 2 + 2
            const d =
              a === b
                ? `M${x - 14} ${y - size / 2 + 4} c-44 -52 72 -52 28 0`
                : `M${x - dy * shift} ${y + dx * shift} L${u - end * dx - dy * shift} ${v - end * dy + dx * shift}`
            return (
              <path
                key={a + ':' + b}
                d={d}
                fill="none"
                stroke="#73978f"
                strokeWidth="2"
                markerEnd={graph.directed ? 'url(#' + marker + ')' : undefined}
              />
            )
          })}
        </svg>
        {graph.labels.map((n) => {
          const [x, y] = points.get(n)!,
            [mode, description] = state(n)
          return (
            <button
              type="button"
              key={n}
              className={'node ' + mode}
              style={{
                left: x,
                top: y,
                width: size,
                height: size,
                fontSize: n.length > 3 ? 12 : n.length > 1 ? 15 : 18,
              }}
              aria-label={n + ' · ' + description}
              disabled={disabled}
              onClick={() => pick(n)}
            >
              {n}
            </button>
          )
        })}
      </div>
    </div>
  )
}
