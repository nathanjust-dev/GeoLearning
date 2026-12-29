import { arc, type Point } from '../geometrie/traits'

/** Petit arc de centre o et de rayon r, tracé en direction de q. */
export const vers = (o: Point, q: Point, r: number, demi = 0.25) =>
  arc(o, r, Math.atan2(q.y - o.y, q.x - o.x) - demi, 2 * demi)
