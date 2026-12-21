import type { Builder } from './model'
import { describe, sequence, type Frame } from './trace'

type Order = 'min' | 'max'

function swap(list: number[], i: number, j: number) {
  const temp = list[i]
  list[i] = list[j]
  list[j] = temp
}

// Both child subtrees already obey the heap rule. The right bound is exclusive.
function sift(
  list: number[],
  root: number,
  end: number,
  order: Order,
  log?: Frame[],
) {
  const better = (a: number, b: number) => (order === 'max' ? a > b : a < b)
  const path = [root]
  let parent = root
  while (2 * parent + 1 < end) {
    const left = 2 * parent + 1
    const right = left + 1
    const child = right < end && better(list[right], list[left]) ? right : left
    if (!better(list[child], list[parent])) break
    swap(list, parent, child)
    log?.push({
      caption: 'Swap indices ' + parent + ' and ' + child,
      values: [...list],
    })
    path.push(child)
    parent = child
  }
  return path
}

function buildChildren(list: number[], order: Order, frames?: Frame[]) {
  for (let i = Math.floor(list.length / 2) - 1; i > 0; i--) {
    sift(list, i, list.length, order)
    frames?.push({ caption: 'Repair subtree at index ' + i, values: [...list] })
  }
}

export function heapify(input: number[], order: Order) {
  const list = [...input]
  const frames: Frame[] = [{ caption: 'Start at index 0', values: [...list] }]
  const path = sift(list, 0, list.length, order, frames)
  return { list, frames, path }
}

export const heapifyProblem: Builder = (r, tier) => {
  const order = r.int(0, 1) ? 'max' : 'min'
  const input = r.numbers(5 + 4 * tier + r.int(0, 1))
  const extreme = order === 'max' ? Math.min(...input) : Math.max(...input)
  swap(input, 0, input.indexOf(extreme))
  buildChildren(input, order)
  const { frames, path, list } = heapify(input, order)
  const child = order === 'max' ? 'larger' : 'smaller'
  return {
    title: 'Heapify',
    prompt:
      'Repair the root of this ' +
      order +
      '-heap. Both child subtrees are valid. Use zero-based indices. Include index 0 and every index the original root moves to.',
    data: ['Level order: ' + input.join(' ')],
    fields: [
      sequence(
        'Root path (indices)',
        path,
        'Compare children at 2i + 1 and 2i + 2. Follow the ' +
          child +
          ' child when a swap is needed.',
      ),
      sequence(
        'Repaired heap in level order',
        list,
        'Stop at a leaf or when the parent satisfies the heap rule.',
      ),
    ],
    frames,
    steps: describe(frames),
  }
}

export function heapSort(input: number[]) {
  const list = [...input]
  const frames: Frame[] = [{ caption: 'Input', values: [...list] }]
  buildChildren(list, 'max', frames)
  sift(list, 0, list.length, 'max')
  const built = [...list]
  frames.push({ caption: 'Max-heap after repairing the root', values: built })
  const extractions: number[][] = []
  for (let end = list.length - 1; end > 0; end--) {
    swap(list, 0, end)
    sift(list, 0, end, 'max')
    extractions.push([...list])
    const caption =
      'Extraction ' +
      (list.length - end) +
      ' fixes ' +
      list[end] +
      ' at index ' +
      end
    frames.push({ caption, values: [...list], fixedFrom: end === 1 ? 0 : end })
  }
  return { frames, built, extractions }
}

export const heapSortProblem: Builder = (r, tier) => {
  const input = r.numbers(6 + tier * 2)
  const { frames, built, extractions } = heapSort(input)
  const pass = r.int(1 + tier, 1 + 2 * tier)
  return {
    title: 'Heap sort',
    prompt:
      'Sort ascending. Build a max-heap bottom up, from the last parent back to the root. Each extraction swaps the root with the last active item, shrinks the heap and sifts down. Give the entire array, including the sorted suffix.',
    data: ['Input: ' + input.join(' ')],
    fields: [
      sequence(
        'Initial max-heap',
        built,
        'Process parents in decreasing index order. Always swap with the larger child if a swap is needed.',
      ),
      sequence(
        'After extraction ' + pass,
        extractions[pass - 1],
        'Leave the final ' + pass + ' positions fixed when restoring the heap.',
      ),
    ],
    frames,
    steps: describe(frames),
  }
}
