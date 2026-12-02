export const ACTIVE_REFRESH_MS = 15_000
export const activeStatuses = ['open', 'assigned', 'on_the_way', 'in_progress'] as const
export function needsActiveRefresh(status: string) {
  return (activeStatuses as readonly string[]).includes(status)
}
