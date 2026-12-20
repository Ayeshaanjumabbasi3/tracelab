// Work with enclosed light regions so handwritten letters inside a circle
// do not have to be connected to the outline. Coordinates stay in page pixels.
export type Circle = { x: number; y: number; r: number }
export function detect(data: Uint8ClampedArray, w: number, h: number) {
  const n = w * h,
    ink = new Uint8Array(n),
    seen = new Uint8Array(n),
    queue = new Int32Array(n)
  for (let i = 0; i < n; i++)
    ink[i] = Number(
      data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 530 &&
        data[i * 4 + 3] > 100,
    )
  const candidates: Circle[] = []
  for (let p = 0; p < n; p++) {
    if (seen[p] || ink[p]) continue
    let minX = w,
      maxX = 0,
      minY = h,
      maxY = 0,
      tail = 0
    function add(i: number) {
      if (!ink[i] && !seen[i]) {
        seen[i] = 1
        queue[tail++] = i
      }
    }
    add(p)
    for (let head = 0; head < tail; head++) {
      const i = queue[head],
        x = i % w,
        y = Math.floor(i / w)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
      if (x > 0) add(i - 1)
      if (x + 1 < w) add(i + 1)
      if (y > 0) add(i - w)
      if (y + 1 < h) add(i + w)
    }
    const width = maxX - minX + 1,
      height = maxY - minY + 1,
      fill = tail / (width * height)
    if (
      minX &&
      minY &&
      maxX < w - 1 &&
      maxY < h - 1 &&
      width >= 18 &&
      height >= 18 &&
      width < Math.min(w, h) * 0.38 &&
      width / height > 0.68 &&
      width / height < 1.45 &&
      fill > 0.45 &&
      fill < 0.88
    ) {
      candidates.push({
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        r: (width + height) / 4,
      })
    }
  }
  const nodes: Circle[] = []
  for (const c of candidates.sort((a, b) => b.r - a.r)) {
    if (nodes.length === 60 || c.r < (nodes[0]?.r ?? 0) * 0.52) break
    if (!nodes.some((a) => Math.hypot(a.x - c.x, a.y - c.y) < a.r + c.r))
      nodes.push(c)
  }
  nodes.sort((a, b) => a.y - b.y || a.x - b.x)
  const edges: [number, number][] = []
  for (const [i, a] of nodes.entries())
    for (const [j, b] of nodes.entries()) {
      if (i >= j) continue
      const dist = Math.hypot(b.x - a.x, b.y - a.y)
      const dx = (b.x - a.x) / dist,
        dy = (b.y - a.y) / dist
      if (
        nodes.some(
          (c) =>
            c !== a &&
            c !== b &&
            Math.hypot(c.x - a.x, c.y - a.y) < dist &&
            Math.hypot(c.x - b.x, c.y - b.y) < dist &&
            Math.abs(dx * (c.y - a.y) - dy * (c.x - a.x)) < c.r,
        )
      )
        continue
      let hits = 0
      const tolerance = Math.max(2, Math.round(Math.min(a.r, b.r) * 0.22))
      for (let k = 1; k <= 32; k++) {
        const d = a.r + ((dist - a.r - b.r) * k) / 33
        for (let offset = -tolerance; offset <= tolerance; offset++) {
          const x = Math.round(a.x + d * dx - offset * dy),
            y = Math.round(a.y + d * dy + offset * dx)
          if (ink[y * w + x]) {
            hits++
            break
          }
        }
      }
      if (hits >= 24) edges.push([i, j])
    }
  return { nodes, edges }
}
