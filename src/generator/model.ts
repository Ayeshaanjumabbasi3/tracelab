import type { Frame } from './trace'
import type { Field, Question } from '../engine/paper'
export type Link = { a: string; b: string; weight?: number }
export type Network = { nodes: string[]; edges: Link[]; directed: boolean }
export type Problem = Question & {
  data: string[]
  steps: string[]
  frames?: Frame[]
  graph?: Network
}
export type Worksheet = {
  title: string
  subtitle: string
  questions: Problem[]
  graph?: Network
  reference?: string[]
}
export function field(
  label: string,
  value: string | number,
  why: string,
): Field {
  const example = String(value)
  const clean = (s: string) =>
    s
      .trim()
      .toUpperCase()
      .replaceAll(/(?:->|→|,|\s)+/g, ' ')
  return { label, example, why, check: (v) => clean(v) === clean(example) }
}
export function nodesField(
  label: string,
  values: string[],
  why: string,
): Field {
  const f = field(label, values.join(' '), why)
  return {
    ...f,
    check: (s) => f.check(s) || s.toUpperCase().trim() === values.join(''),
  }
}
export class Random {
  constructor(private seed: number) {}
  int(low: number, high: number) {
    // Deterministic Mulberry32 stream. Used only for exercise generation.
    this.seed = (this.seed + 0x6d2b79f5) >>> 0
    let v = this.seed
    v = Math.imul(v ^ (v >>> 15), v | 1)
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61)
    return (
      low +
      Math.floor((((v ^ (v >>> 14)) >>> 0) / 4294967296) * (high - low + 1))
    )
  }
  shuffle<T>(list: readonly T[]) {
    const result = [...list]
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      const swap = result[i]
      result[i] = result[j]
      result[j] = swap
    }
    return result
  }
  numbers(count: number, min = 1, max = 99) {
    return this.shuffle(
      Array.from({ length: max - min + 1 }, (_, i) => min + i),
    ).slice(0, count)
  }
}
export type Builder = (r: Random, tier: number) => Problem
