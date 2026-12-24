export const editorialSignedAmount = (
  amount: unknown,
  sign: unknown,
  explicitNumberSign: boolean,
): number | null => {
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    explicitNumberSign ||
    (sign !== 'positive' && sign !== 'negative')
  )
    return null
  if (amount <= 0) return amount
  return sign === 'negative' ? -amount : amount
}
