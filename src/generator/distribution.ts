import type { Builder } from './model'
import { describe, sequence, type Frame } from './trace'

function distribute(
  input: number[],
  size: number,
  slot: (v: number) => number,
) {
  const bins = Array.from({ length: size }, (): number[] => [])
  for (const v of input) bins[slot(v)].push(v)
  return bins
}

const places = ['ones', 'tens', 'hundreds', 'thousands']
export function radix(input: number[]) {
  let row = [...input]
  const frames: Frame[] = [{ caption: 'Input', values: row }]
  const max = Math.max(...input)
  for (let place = 1; place <= max; place *= 10) {
    const digit = (v: number) => Math.floor(v / place) % 10
    row = distribute(row, 10, digit).flat()
    frames.push({
      caption: 'Stable pass on ' + places[frames.length - 1],
      values: row,
      labels: row.map((v) => String(digit(v))),
    })
  }
  return frames
}

export const radixProblem: Builder = (r, tier) => {
  const magnitude = 10 ** (tier + 1)
  const lead = r.int(magnitude, magnitude * 10 - 1)
  // Put two distinct keys in the same ones bin, and include a shorter key.
  const input = r.shuffle([lead, lead % 10, ...r.numbers(4 + 2 * tier, 10, 99)])
  const frames = radix(input)
  const pass = r.int(1, frames.length - 2)
  return {
    title: 'Radix sort',
    prompt:
      'Use stable base-10 LSD radix sort, starting with the ones digit. Treat missing leading digits as zeros. Write the full array after each requested pass using ordinary integers.',
    data: ['Input: ' + input.join(' ')],
    fields: [pass, pass + 1].map((i) =>
      sequence(
        'After the ' + places[i - 1] + ' pass',
        frames[i].values,
        'Read bins from 0 to 9. Within each bin preserve the order from the preceding step.',
      ),
    ),
    frames,
    steps: describe(frames),
  }
}

export function buckets(input: number[], size: number, width: number) {
  const slot = (v: number) => Math.floor(v / width)
  const bins = distribute(input, size, slot)
  const frames: Frame[] = [
    { caption: 'Input', values: input },
    { caption: 'Bucket number for each input', values: input.map(slot) },
  ]
  const counts = bins.map((bin) => bin.length)
  frames.push({
    caption: 'Items per bucket',
    values: counts,
    labels: bins.map((_, i) => 'B' + i),
  })
  const output: number[] = []
  bins.forEach((bin, i) => {
    if (!bin.length) return
    const values = [...bin].sort((a, b) => a - b)
    frames.push({
      caption: 'B' + i + ' received ' + bin.join(' ') + '. Sorted bucket',
      values,
    })
    output.push(...values)
  })
  frames.push({ caption: 'Concatenate by bucket number', values: output })
  return { bins, counts, frames, output }
}

export const bucketProblem: Builder = (r, tier) => {
  const size = 4 + tier
  const width = [10, 8, 12][tier]
  const boundary = width * r.int(1, size - 1)
  const input = r.shuffle([
    boundary - 1,
    boundary,
    ...r.numbers(5 + tier * 3, 0, width * size - 1),
  ])
  const { bins, counts, frames, output } = buckets(input, size, width)
  const candidates = bins.flatMap((bin, i) => (bin.length > 1 ? [i] : []))
  const target = candidates[r.int(0, candidates.length - 1)]
  return {
    title: 'Bucket sort',
    prompt:
      'Use buckets B0 through B' +
      (size - 1) +
      '. Divide each value by ' +
      width +
      ' and round down for its bucket index. Preserve arrival order until each bucket is sorted. Concatenate in ascending bucket order.',
    data: ['Input: ' + input.join(' ')],
    fields: [
      sequence(
        'Sizes from B0 to B' + (size - 1),
        counts,
        'Include 0 for every empty bucket. A value on a boundary starts the next bucket.',
      ),
      sequence(
        'B' + target + ' before sorting',
        bins[target],
        'Scan the original input from left to right and keep only items assigned to B' +
          target +
          '.',
      ),
      sequence(
        'Sorted output',
        output,
        'Sort each bucket in ascending order, then join the buckets.',
      ),
    ],
    frames,
    steps: describe(frames),
  }
}
