export type Exercise = {
  readonly name: string
  readonly ur: string
  readonly start: string
  readonly positions: Readonly<Record<string, readonly [number, number]>>
  readonly edges: readonly string[]
}

// Coordinates are percentages in the graph view. Edge order carries no meaning.
export const exercises: readonly Exercise[] = [
  {
    name: 'Shared neighbour',
    ur: 'Mushtarka neighbour',
    start: 'A',
    positions: {
      A: [12, 50],
      B: [43, 22],
      C: [43, 78],
      D: [85, 17],
      E: [78, 50],
      F: [85, 83],
    },
    edges: ['AB', 'AC', 'BD', 'BE', 'CE', 'CF'],
  },
  {
    name: 'Cycle',
    ur: 'Chakkar',
    start: 'A',
    positions: {
      A: [11, 50],
      B: [37, 18],
      C: [37, 82],
      D: [63, 50],
      E: [89, 50],
    },
    edges: ['AB', 'AC', 'BD', 'CD', 'DE'],
  },
  {
    name: 'Two islands',
    ur: 'Do alag hissay',
    start: 'A',
    positions: {
      A: [13, 22],
      B: [36, 50],
      C: [13, 78],
      D: [87, 22],
      E: [64, 50],
      F: [87, 78],
    },
    edges: ['AB', 'BC', 'DE', 'EF'],
  },
  {
    name: 'Fork',
    ur: 'Teen raastay',
    start: 'A',
    positions: {
      A: [12, 50],
      B: [47, 17],
      C: [47, 50],
      D: [47, 83],
      E: [84, 50],
      F: [84, 17],
    },
    edges: ['AC', 'AB', 'AD', 'CE', 'BF'],
  },
  {
    name: 'Reverse path',
    ur: 'Ulta raasta',
    start: 'E',
    positions: {
      A: [10, 68],
      B: [30, 32],
      C: [50, 68],
      D: [70, 32],
      E: [90, 68],
    },
    edges: ['AB', 'BC', 'CD', 'DE'],
  },
  {
    name: 'Isolated start',
    ur: 'Akeli node',
    start: 'D',
    positions: { A: [13, 77], B: [34, 23], C: [55, 77], D: [85, 50] },
    edges: ['AB', 'BC', 'CA'],
  },
]
