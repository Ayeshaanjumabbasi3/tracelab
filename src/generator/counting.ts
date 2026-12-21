import type { Builder } from './model'
import { describe, sequence, type Frame } from './trace'

export function counting(input: number[], low: number, high: number) {
  const labels = Array.from({ length: high - low + 1 }, (_, i) =>
    String(i + low),
  )
  const counts: number[] = labels.map(() => 0)
  for (const v of input) counts[v - low]++
  const prefix = [...counts]
  for (let i = 1; i < prefix.length; i++) prefix[i] += prefix[i - 1]
  const next = [...prefix]
  const output = new Array<number>(input.length)
  for (let i = input.length - 1; i >= 0; i--) {
    const key = input[i]
    next[key - low]--
    output[next[key - low]] = key
  }
  const frames: Frame[] = [
    { caption: 'Input', values: input },
    { caption: 'Frequency of each key', labels, values: counts },
    { caption: 'Total at or below each key', labels, values: prefix },
    {
      caption: 'Place from right to left using decreasing end positions',
      values: output,
    },
  ]
  return { counts, prefix, output, frames, labels }
}

export const countingProblem: Builder = (r, tier) => {
  const low = [0, 0, -4][tier]
  const high = low + 5 + 2 * tier
  const input = Array.from({ length: 8 + 3 * tier }, () => r.int(low, high))
  const { frames, counts, prefix, output, labels } = counting(input, low, high)
  return {
    title: 'Counting sort',
    prompt:
      'Give the frequency of each key from ' +
      low +
      ' through ' +
      high +
      ' in increasing key order. Include zeros. Then give inclusive cumulative counts before placing items, and the sorted output.',
    data: ['Input: ' + input.join(' '), 'Keys: ' + labels.join(' ')],
    fields: [
      sequence(
        'Frequencies',
        counts,
        'Count every occurrence, including repeated keys. Index each key by subtracting the minimum allowed key.',
      ),
      sequence(
        'Cumulative counts',
        prefix,
        'Add each count to the previous total. The final entry equals the input length.',
      ),
      sequence(
        'Sorted output',
        output,
        'Use each cumulative count as a one-based end position. Decrease it after every placement.',
      ),
    ],
    frames,
    steps: describe(frames),
  }
}
