import { field, type Problem, type Random } from './model'
const table = (rows: number, cols: number) =>
  Array.from({ length: rows }, () => Array<number>(cols).fill(0))

export function knapsack(r: Random, tier: number): Problem {
  const n = 4 + tier,
    cap = 8 + 3 * tier
  const weights = r.numbers(n, 1, cap - 1),
    values = r.numbers(n, 4, 29)
  const dp = table(n + 1, cap + 1)
  for (let i = 1; i <= n; i++) {
    const w = weights[i - 1]
    for (let c = 1; c <= cap; c++) {
      const best = dp[i - 1][c]
      dp[i][c] = w > c ? best : Math.max(best, values[i - 1] + dp[i - 1][c - w])
    }
  }
  const k = r.int(2, n - 1)
  return {
    title: '0/1 knapsack',
    prompt:
      'Pack items up to capacity ' +
      cap +
      '. Use each item at most once. Give the maximum value at full capacity for each prefix.',
    data: ['Weights: ' + weights.join(' '), 'Values: ' + values.join(' ')],
    fields: [k, n].map((i) =>
      field(
        'First ' + i + ' items',
        dp[i][cap],
        'Compare skipping the item with its value plus the previous row at the remaining capacity.',
      ),
    ),
    steps: [
      'Columns: capacities 0 to ' + cap,
      ...dp.map((row, i) => 'Row ' + i + ' / ' + row.join(' ')),
    ],
  }
}
export function lcs(r: Random, tier: number): Problem {
  const sequence = (n: number) =>
    Array.from({ length: n }, () => 'ABCDE'[r.int(0, 4)]).join('')
  const a = sequence(5 + tier * 2),
    b = sequence(5 + tier) + a[r.int(0, a.length - 1)]
  const dp = table(a.length + 1, b.length + 1)
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? 1 + dp[i - 1][j - 1]
          : Math.max(dp[i - 1][j], dp[i][j - 1])
  let i = a.length,
    j = b.length,
    s = ''
  while (i && j) {
    if (a[i - 1] === b[j - 1]) {
      s = a[--i] + s
      j--
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--
    else j--
  }
  function subsequence(text: string, part: string) {
    let pos = 0
    for (const char of text) if (char === part[pos]) pos++
    return pos === part.length
  }
  function check(input: string) {
    const candidate = input.toUpperCase().replaceAll(/\s/g, '')
    return (
      candidate.length === s.length &&
      subsequence(a, candidate) &&
      subsequence(b, candidate)
    )
  }
  return {
    title: 'Longest common subsequence',
    prompt:
      'Match characters in order, allowing gaps. Give the length and any one longest common subsequence.',
    data: ['X = ' + a, 'Y = ' + b],
    fields: [
      field(
        'LCS length',
        s.length,
        'On a match add one to the diagonal. Otherwise take the maximum of the top and left cells.',
      ),
      {
        ...field('One LCS', s, 'Read the matched characters in forward order.'),
        check,
      },
    ],
    steps: [
      'Columns / - ' + [...b].join(' '),
      ...dp.map((row, index) => (a[index - 1] ?? '-') + ' / ' + row.join(' ')),
    ],
  }
}
export function matrix(r: Random, tier: number): Problem {
  const n = 4 + tier
  const dims = r.numbers(n + 1, 2, 18)
  const dp = table(n, n),
    steps: string[] = []
  let split = 0
  for (let len = 2; len <= n; len++)
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1
      let cost = Infinity,
        at = 0
      const choices: number[] = []
      for (let k = i; k < j; k++) {
        const value =
          dp[i][k] + dp[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1]
        choices.push(value)
        if (value < cost) {
          cost = value
          at = k + 1
        }
      }
      dp[i][j] = cost
      if (len === n) split = at
      steps.push(
        'M[' +
          (i + 1) +
          ',' +
          (j + 1) +
          '] = min(' +
          choices.join(', ') +
          ') = ' +
          cost +
          ' at k=' +
          at,
      )
    }
  return {
    title: 'Matrix chain',
    prompt:
      'Preserve matrix order. Minimise scalar multiplications. For equal costs choose the smallest split k. Indices start at 1.',
    data: [
      dims
        .slice(1)
        .map((d, i) => 'A' + (i + 1) + ' = ' + dims[i] + ' x ' + d)
        .join(', '),
    ],
    fields: [
      field(
        'Cost of A1 through A3',
        dp[0][2],
        'Consider both splits of the first three matrices.',
      ),
      field(
        'Minimum total cost',
        dp[0][n - 1],
        'Add left cost, right cost and the cost of multiplying the two results.',
      ),
      field('Outer split k', split, 'The left subchain ends at matrix k.'),
    ],
    steps,
  }
}
export function activities(r: Random, tier: number): Problem {
  const items = r
    .numbers(6 + 2 * tier, 0, 20)
    .map((start, i) => ({
      id: String.fromCodePoint(65 + i),
      start,
      end: start + r.int(2, 8),
    }))
  const ids: string[] = [],
    steps: string[] = []
  let until = 0
  for (const item of [...items].sort(
    (a, b) => a.end - b.end || a.id.localeCompare(b.id),
  )) {
    const take = item.start >= until
    steps.push(
      item.id +
        ' starts at ' +
        item.start +
        ' / free from ' +
        until +
        ' / ' +
        (take ? 'take' : 'skip'),
    )
    if (take) {
      ids.push(item.id)
      until = item.end
    }
  }
  return {
    title: 'Activity selection',
    prompt:
      'Choose the maximum number of non-overlapping activities. Scan by earliest finish, breaking ties by ID. A start equal to the previous finish is allowed.',
    data: [
      'ID (start, finish): ' +
        items.map((v) => v.id + ' (' + v.start + ', ' + v.end + ')').join('  '),
    ],
    fields: [
      field(
        'Selected IDs in order',
        ids.join(' '),
        'Accept the next compatible activity.',
      ),
      field('Activity count', ids.length, 'Count only accepted intervals.'),
    ],
    steps,
  }
}
