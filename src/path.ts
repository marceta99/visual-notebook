export type Vec3 = [number, number, number]

/** Point at fraction u (0..1) of the total length of a polyline. */
export function pointOnPath(path: Vec3[], u: number): Vec3 {
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]))
  let d = Math.min(Math.max(u, 0), 1) * lens.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? d / lens[i] : 0
      const a = path[i]
      const b = path[i + 1]
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    }
    d -= lens[i]
  }
  return path[0]
}
