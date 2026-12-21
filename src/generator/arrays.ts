import { field, type Problem, type Random } from './model'
type Sort =
  | 'Insertion sort'
  | 'Selection sort'
  | 'Bubble sort'
  | 'Quick sort'
  | 'Merge sort'
const instructions: Record<Sort, string> = {
  'Insertion sort':
    'Insert the next item into the sorted prefix, starting at index 1.',
  'Selection sort':
    'Move the minimum of the remaining suffix to its first position.',
  'Bubble sort':
    'Scan left to right, swapping out-of-order neighbours. Shrink the right boundary after each pass. Do all passes.',
  'Quick sort':
    'Use Lomuto partitioning with the last element as pivot. Move smaller items to the left. Recurse left before right, skipping singletons. Each partition is one pass.',
  'Merge sort':
    'Split into halves, rounding the left size down. Recurse left before right. Each completed merge counts as one pass.',
}
export function sorting(input: number[], name: Sort) {
  const list = [...input],
    passes: number[][] = []
  const swap = (i: number, j: number) => {
    const a = list[i]
    list[i] = list[j]
    list[j] = a
  }
  function split(lo: number, hi: number) {
    if (hi - lo < 2) return
    if (name === 'Quick sort') {
      let p = lo
      for (let i = lo; i < hi - 1; i++) if (list[i] < list[hi - 1]) swap(p++, i)
      swap(p, hi - 1)
      passes.push([...list])
      split(lo, p)
      split(p + 1, hi)
    } else {
      const mid = Math.floor((lo + hi) / 2)
      split(lo, mid)
      split(mid, hi)
      const merged: number[] = []
      let a = lo,
        b = mid
      while (a < mid && b < hi)
        merged.push(list[a] < list[b] ? list[a++] : list[b++])
      list.splice(
        lo,
        hi - lo,
        ...merged,
        ...list.slice(a, mid),
        ...list.slice(b, hi),
      )
      passes.push([...list])
    }
  }
  function pass(i: number) {
    if (name === 'Insertion sort') {
      for (let j = i; j > 0 && list[j] < list[j - 1]; j--) swap(j, j - 1)
    } else if (name === 'Selection sort') {
      const min = Math.min(...list.slice(i - 1))
      swap(i - 1, list.indexOf(min))
    } else {
      for (let j = 0; j < list.length - i; j++)
        if (list[j] > list[j + 1]) swap(j, j + 1)
    }
    passes.push([...list])
  }
  if (name === 'Quick sort' || name === 'Merge sort') split(0, list.length)
  else for (let i = 1; i < list.length; i++) pass(i)
  return passes
}
export function sortProblem(r: Random, tier: number, name: Sort): Problem {
  const input = r.numbers(6 + 2 * tier)
  const passes = sorting(input, name)
  const a = r.int(1, Math.min(2, passes.length - 1)),
    b = r.int(a + 1, passes.length)
  return {
    title: name,
    frames: [input, ...passes].map((values, i) => ({
      caption: i ? 'Pass ' + i : 'Input',
      values,
    })),
    prompt:
      'Sort in ascending order. ' +
      instructions[name] +
      ' Give the full array after each requested pass.',
    data: ['Input: ' + input.join(' ')],
    fields: [a, b].map((i) =>
      field(
        'After pass ' + i,
        passes[i - 1].join(' '),
        'Keep unchanged elements in their original positions for that pass.',
      ),
    ),
    steps: passes.map((row, i) => 'Pass ' + (i + 1) + ' / ' + row.join(' ')),
  }
}
export function binary(r: Random, tier: number): Problem {
  const data = r.numbers(9 + 5 * tier).sort((a, b) => a - b)
  let key = data[r.int(0, data.length - 1)]
  if (r.int(0, 2) === 0) {
    key = r.int(1, 95)
    while (data.includes(key)) key++
  }
  const steps: string[] = [],
    seen: number[] = []
  let low = 0,
    high = data.length - 1,
    found = -1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    seen.push(mid)
    steps.push(
      'Bounds [' +
        low +
        ', ' +
        high +
        '] / index ' +
        mid +
        ' holds ' +
        data[mid] +
        '.',
    )
    if (key === data[mid]) {
      found = mid
      break
    }
    if (data[mid] < key) low = mid + 1
    else high = mid - 1
  }
  return {
    title: 'Binary search',
    prompt:
      'Find ' +
      key +
      ' using zero-based inclusive bounds and the lower midpoint. Enter -1 if missing.',
    data: ['Sorted input: ' + data.join(' ')],
    fields: [
      field(
        'Midpoint indices',
        seen.join(' '),
        'Discard the midpoint after a failed comparison.',
      ),
      field('Result index', found, 'Stop at a match or an empty interval.'),
    ],
    steps,
  }
}
export function probing(r: Random, tier: number, double: boolean): Problem {
  const m = [7, 11, 13][tier]
  const keys = r.numbers(5 + 2 * tier, 10, 79)
  keys.splice(1, 0, keys[0] + 11 * m)
  const used = new Set<number>(),
    indices: number[] = [],
    steps: string[] = []
  let collisions = 0
  for (const k of keys) {
    const step = double ? 1 + (k % (m - 1)) : 1
    const probes = [k % m]
    while (used.has(probes.at(-1)!)) {
      collisions++
      probes.push((probes.at(-1)! + step) % m)
    }
    const at = probes.at(-1)!
    used.add(at)
    indices.push(at)
    steps.push(
      'Key ' + k + ' / stride ' + step + ' / slots ' + probes.join(' -> '),
    )
  }
  return {
    title: double ? 'Double hashing' : 'Linear probing',
    prompt:
      'Insert keys in order into an empty table with ' +
      m +
      ' slots numbered from 0. Start at k mod ' +
      m +
      '. ' +
      (double
        ? 'Use stride 1 + (k mod ' + (m - 1) + ').'
        : 'Move one slot per probe.') +
      ' Wrap around. Count each occupied probe as a collision.',
    data: ['Keys: ' + keys.join(' ')],
    fields: [
      field(
        'Final index of each key',
        indices.join(' '),
        'Give the slots in insertion order, including the first key.',
      ),
      field(
        'Total collisions',
        collisions,
        'Exclude the last free slot of each search.',
      ),
    ],
    steps,
  }
}
