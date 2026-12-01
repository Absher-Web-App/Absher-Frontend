export function retryAfterDeadline(value: string | null, now = Date.now()): number | undefined {
  if (!value?.trim()) return undefined
  const text = value.trim()
  const deadline = /^\d+$/.test(text) ? now + Number(text) * 1000 : Date.parse(text)
  return Number.isFinite(deadline) && deadline > now ? deadline : undefined
}
