export function median(values: number[]) {
  if (!values.length) throw new Error("Cannot calculate median without samples")
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return (sorted[middle] + sorted[sorted.length - 1 - middle]) / 2
}
