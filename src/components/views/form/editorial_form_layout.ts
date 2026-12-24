export const pairedSubBlocks = (
  sections: number[],
  configured: unknown,
): number[] => {
  if (!Array.isArray(configured) || configured.length !== 2) return []
  const [first, second] = configured
  if (!Number.isInteger(first) || !Number.isInteger(second) || first === second)
    return []
  const index = sections.indexOf(first)
  return index >= 0 && sections[index + 1] === second ? [first, second] : []
}
