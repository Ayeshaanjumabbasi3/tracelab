import { field } from './model'

export type Frame = {
  caption: string
  values: number[]
  labels?: string[]
  fixedFrom?: number
}

export function describe(frames: Frame[]) {
  return frames.map(({ caption, values }) => caption + ' / ' + values.join(' '))
}

export function sequence(label: string, values: number[], why: string) {
  const target = field(label, values.join(' '), why)
  return {
    ...target,
    check: (answer: string) => {
      const raw = answer.trim()
      const content =
        raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw
      return target.check(content)
    },
  }
}
