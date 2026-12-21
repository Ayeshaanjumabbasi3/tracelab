import { useState, useEffect } from 'react'
import type { Frame } from './trace'

function position(i: number) {
  const level = Math.floor(Math.log2(i + 1))
  const width = 2 ** level
  return { x: ((i + 1.5 - width) * 368) / width, y: 24 + level * 56 }
}

function HeapTree({ values }: { readonly values: number[] }) {
  const nodes = values.map((value, i) => ({ ...position(i), value, i }))
  if (!nodes.length) return null
  return (
    <svg
      className="heap-tree"
      role="img"
      aria-label={'Active heap in level order, ' + values.join(', ')}
      viewBox={'0 0 368 ' + (nodes.at(-1)!.y + 26)}
    >
      {nodes.slice(1).map(({ x, y, i }) => {
        const parent = nodes[Math.floor((i - 1) / 2)]
        return (
          <line
            key={i}
            x1={parent.x}
            y1={parent.y}
            x2={x}
            y2={y}
            stroke="#78a699"
            strokeWidth={2}
          />
        )
      })}
      {nodes.map(({ x, y, i, value }) => (
        <g key={value} transform={'translate(' + x + ' ' + y + ')'}>
          <circle
            r={19}
            fill={i === 0 ? '#daf89f' : '#103f38'}
            stroke="#103f38"
          />
          <text
            textAnchor="middle"
            y={5}
            fill={i === 0 ? '#103f38' : 'white'}
            fontSize={16}
            fontWeight={700}
          >
            {value}
          </text>
        </g>
      ))}
    </svg>
  )
}

type Props = { readonly frames: Frame[]; readonly topic: string }
export function Replay({ frames, topic }: Props) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const tick = setTimeout(() => {
      setIndex(index + 1)
      if (index + 2 === frames.length) setPlaying(false)
    }, 1300)
    return () => clearTimeout(tick)
  }, [playing, index, frames.length])
  const { caption, values, labels, fixedFrom = values.length } = frames[index]
  const heap = topic.startsWith('Heap')
  const kind = topic === 'Radix sort' ? 'Digit' : 'Key'
  const label = labels ? kind : 'Index'
  return (
    <div className="sort-replay">
      <div className="row">
        <b>
          Step {index + 1} of {frames.length}
        </b>
        <div className="toolbar">
          <button
            type="button"
            onClick={() => {
              if (index === frames.length - 1) setIndex(0)
              setPlaying(!playing)
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            disabled={!index || playing}
            onClick={() => setIndex(index - 1)}
          >
            Previous step
          </button>
          <button
            type="button"
            disabled={index === frames.length - 1 || playing}
            onClick={() => setIndex(index + 1)}
          >
            Next step
          </button>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <p>{caption}</p>
        {heap && <HeapTree values={values.slice(0, fixedFrom)} />}
        <div className="sort-cells">
          {values.map((v, i) => (
            <div key={label + i} className={i >= fixedFrom ? 'fixed-cell' : ''}>
              <small>
                {label} {labels?.[i] ?? i}
              </small>
              <b>{Number.isFinite(v) ? v : '∞'}</b>
            </div>
          ))}
        </div>
        {fixedFrom < values.length && (
          <small>
            Green cells are in their final positions, outside the active heap.
          </small>
        )}
      </div>
    </div>
  )
}
