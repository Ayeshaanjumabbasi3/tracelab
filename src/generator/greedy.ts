import { field, nodesField, type Builder } from './model'

export function huffman(freq: number[]) {
  const pool = freq.map((weight, i) => ({
    weight,
    name: String.fromCodePoint(65 + i),
  }))
  const bits = new Map(pool.map((n) => [n.name, '']))
  const steps: string[] = []
  let total = 0
  while (pool.length > 1) {
    pool.sort(
      (a, b) => a.weight - b.weight || a.name.localeCompare(b.name, 'en'),
    )
    const [left, right] = pool.splice(0, 2)
    const weight = left.weight + right.weight
    for (const ch of left.name) bits.set(ch, '0' + bits.get(ch))
    for (const ch of right.name) bits.set(ch, '1' + bits.get(ch))
    steps.push(
      left.name +
        ' (' +
        left.weight +
        ') + ' +
        right.name +
        ' (' +
        right.weight +
        ') = ' +
        weight,
    )
    total += weight
    pool.push({
      weight,
      name: [...left.name, ...right.name]
        .sort((x, y) => x.localeCompare(y, 'en'))
        .join(''),
    })
  }
  return { bits, steps, total }
}
export const coding: Builder = (r, t) => {
  const freq = Array.from({ length: 4 + 2 * t }, () => r.int(1, 54))
  const { bits, steps, total } = huffman(freq)
  const keys = [...bits.keys()]
  return {
    title: 'Huffman coding',
    prompt:
      'Merge the two lightest trees. Break ties by the alphabetically first symbol in each tree. Give the first tree 0 and the second 1. Write the codes in the listed order and the total encoded length.',
    data: ['Frequencies: ' + keys.map((k, i) => k + '=' + freq[i]).join('  ')],
    fields: [
      field(
        'Codes for ' + keys.join(' '),
        [...bits.values()].join(' '),
        'Read the bits from the final root to each symbol. Keep leading zeros.',
      ),
      field(
        'Total bits',
        total,
        'Sum all merge weights, or multiply each frequency by its code length and add.',
      ),
    ],
    steps,
  }
}
export const fractional: Builder = (r, t) => {
  const items = r.numbers(4 + t, 2, 18).map((density, i) => ({
    id: String.fromCodePoint(65 + i),
    density,
    w: r.int(3, 18),
  }))
  const order = [...items].sort((a, b) => b.density - a.density)
  const cut = r.int(1, items.length - 1)
  const part = r.int(1, order[cut].w - 1)
  const cap = order.slice(0, cut).reduce((sum, v) => sum + v.w, part)
  let left = cap,
    value = 0
  const steps: string[] = []
  for (const item of order) {
    const take = Math.min(left, item.w)
    left -= take
    value += take * item.density
    steps.push(
      item.id +
        ' density ' +
        item.density +
        ', take ' +
        take +
        ' of ' +
        item.w +
        '. Value so far = ' +
        value,
    )
    if (!left) break
  }
  return {
    title: 'Fractional knapsack',
    prompt:
      'Rank all items by decreasing value per unit of weight. Pack greedily. For the partially packed item enter the weight taken, in units.',
    data: [
      'Capacity: ' + cap,
      'Item (weight, value): ' +
        items
          .map((v) => v.id + ' (' + v.w + ', ' + v.w * v.density + ')')
          .join('  '),
    ],
    fields: [
      nodesField(
        'Density order',
        order.map((i) => i.id),
        'Divide value by weight before sorting.',
      ),
      field(
        'Partial item',
        order[cut].id,
        'The next item no longer fits in full.',
      ),
      field(
        'Units taken from it',
        part,
        'Subtract the weight of all whole items from capacity.',
      ),
      field(
        'Maximum value',
        value,
        'Multiply the weight taken from each item by its density.',
      ),
    ],
    steps,
  }
}

export function schedule(
  jobs: { id: string; profit: number; deadline: number }[],
) {
  const slots = new Array<string>(
    Math.max(...jobs.map((v) => v.deadline)),
  ).fill('-')
  let profit = 0
  const steps: string[] = []
  for (const job of [...jobs].sort((a, b) => b.profit - a.profit)) {
    let j = job.deadline - 1
    while (j >= 0 && slots[j] !== '-') j--
    if (j >= 0) {
      slots[j] = job.id
      profit += job.profit
    }
    steps.push(
      job.id +
        (j < 0 ? ' skipped' : ' in slot ' + (j + 1)) +
        ' / ' +
        slots.join(' ') +
        ' / profit ' +
        profit,
    )
  }
  return { slots, profit, steps }
}
export const jobs: Builder = (r, t) => {
  const list = r.numbers(5 + t * 2, 8, 99).map((profit, i) => ({
    id: String.fromCodePoint(65 + i),
    profit,
    deadline: r.int(1, 3 + t),
  }))
  const { slots, profit, steps } = schedule(list)
  return {
    title: 'Job sequencing',
    prompt:
      'Each job takes one slot. Consider the highest profit first and use the latest free slot at or before its deadline. Enter - for a gap.',
    data: [
      'Job (deadline, profit): ' +
        list
          .map((j) => j.id + ' (' + j.deadline + ', ' + j.profit + ')')
          .join('  '),
    ],
    fields: [
      field(
        'Slots 1 to ' + slots.length,
        slots.join(' '),
        'List jobs in time order after placing all jobs.',
      ),
      field('Total profit', profit, 'Count only jobs assigned a slot.'),
    ],
    steps,
  }
}
export function change(coins: number[], amount: number) {
  const denoms = [...coins].sort((a, b) => b - a)
  const greedy: number[] = []
  let left = amount
  for (const c of denoms)
    while (left >= c) {
      left -= c
      greedy.push(c)
    }
  const best = [0],
    pick = [0]
  for (let i = 1; i <= amount; i++) {
    best[i] = Infinity
    for (const c of denoms)
      if (c <= i && best[i - c] + 1 < best[i]) {
        best[i] = best[i - c] + 1
        pick[i] = c
      }
  }
  const optimal: number[] = []
  for (let i = amount; i > 0 && pick[i]; i -= pick[i]) optimal.push(pick[i])
  return { greedy, optimal }
}
export const coins: Builder = (r, t) => {
  const middle = r.int(4, 25 + t * 6)
  const trap = r.int(0, 1) === 1
  const high = trap ? r.int(middle + 2, 2 * middle - 1) : middle + r.int(1, 12)
  const amount = trap
    ? 2 * middle + high * r.int(0, 4)
    : r.int(high, high + 60 + t * 20)
  const extra = r.int(2, middle - 1)
  const values = [high, middle, extra, 1]
  const { greedy, optimal } = change(values, amount)
  return {
    title: 'Coin change',
    prompt:
      'Use unlimited coins. Repeatedly take the largest coin that fits. Compare this greedy result with the minimum possible number of coins.',
    data: ['Coins: ' + values.join(' '), 'Amount: ' + amount],
    fields: [
      field(
        'Greedy counts in listed order',
        values.map((v) => greedy.filter((c) => c === v).length).join(' '),
        'Include zeros for unused denominations.',
      ),
      field(
        'Minimum coin count',
        optimal.length,
        'For each amount try every possible last coin and keep the smallest count.',
      ),
      field(
        'Is greedy optimal? Yes or no',
        greedy.length === optimal.length ? 'Yes' : 'No',
        'Compare counts, even if the chosen coins differ.',
      ),
    ],
    steps: [
      'Greedy: ' + greedy.join(' + ') + ' = ' + amount,
      'Optimal: ' + optimal.join(' + ') + ' = ' + amount,
      'Minimum for x = 1 + the least minimum for x minus an available coin. Start with 0 coins for 0.',
    ],
  }
}
