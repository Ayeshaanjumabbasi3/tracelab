import { it, expect } from 'vitest'
import { detect } from '../../src/engine/detect'

it('identifies three rings and two edges without jumping across the middle vertex', () => {
  const w = 360,
    h = 180,
    data = new Uint8ClampedArray(w * h * 4).fill(255)
  expect(detect(data, w, h).nodes).toEqual([])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const onLine =
        y === 90 && ((x >= 65 && x <= 155) || (x >= 205 && x <= 295))
      if (
        onLine ||
        [40, 180, 320].some(
          (cx) => Math.abs(Math.hypot(x - cx, y - 90) - 25) < 2,
        )
      ) {
        const i = 4 * (y * w + x)
        data.fill(0, i, i + 3)
      }
    }
  const result = detect(data, w, h)
  expect(result.nodes).toHaveLength(3)
  expect(result.edges).toEqual([
    [0, 1],
    [1, 2],
  ])
})
