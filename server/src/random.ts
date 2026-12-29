import { randomInt, randomUUID } from 'crypto'

export const shuffle = <T>(items: readonly T[]) => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export const shortKey = () => randomUUID().slice(0, 8)
