import type { JobLifecyclePost } from './jobs.types.ts'

export function getAssignedProviderPhone({
  status, assignedProviderId, providerContact,
}: JobLifecyclePost): string | null {
  const isActive = status === 'assigned' || status === 'on_the_way' || status === 'in_progress'
  if (!isActive || !assignedProviderId || providerContact?.providerId !== assignedProviderId) {
    return null
  }

  const phone = providerContact.phone
  return typeof phone === 'string' ? phone.trim() || null : null
}

export function sanitizeJobDetails(post: JobLifecyclePost): JobLifecyclePost {
  const phone = getAssignedProviderPhone(post)
  return {
    id: post.id,
    status: post.status,
    isExpired: post.isExpired,
    offersCount: post.offersCount,
    timingType: post.timingType,
    expiresAt: post.expiresAt,
    assignedAt: post.assignedAt,
    departedAt: post.departedAt,
    startedAt: post.startedAt,
    completedAt: post.completedAt,
    assignedProviderId: post.assignedProviderId,
    acceptedAmount: post.acceptedAmount,
    ...(phone && post.assignedProviderId
      ? { providerContact: { providerId: post.assignedProviderId, phone } }
      : {}),
  }
}
