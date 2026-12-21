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
