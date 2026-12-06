import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getWriteErrorMessage, isApiError, isUncertainWrite } from '../../api/errors'
import { ADMIN_MODERATION_QUERY_KEY, updateModerationStatus } from '../../api/moderationApi'
import { ADMIN_OVERVIEW_QUERY_KEY } from '../../api/overviewApi'
import type { ModerationItemResponse, UpdateModerationStatusRequest } from '../../api/types'
import { ADMIN_USERS_QUERY_KEY, setUserSuspension } from '../../api/usersApi'

/**
 * Write actions on moderation items: mark reviewed / action taken, and suspend / unsuspend the provider.
 * Owns the dialog targets, the action error and the success notice they produce.
 */
export function useModerationActions() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const [statusTarget, setStatusTarget] = useState<ModerationItemResponse | null>(null)
  const [suspendTarget, setSuspendTarget] = useState<ModerationItemResponse | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refreshModerationData = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ADMIN_OVERVIEW_QUERY_KEY }),
  ])
  const refreshSuspensionData = () => Promise.all([
    refreshModerationData(),
    queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY }),
  ])

  // ---- Mark reviewed / action taken ----
  const statusMutation = useMutation({
    mutationFn: ({ item, body }: { item: ModerationItemResponse; body: UpdateModerationStatusRequest }) =>
      updateModerationStatus(item.type, item.id, body),
    onSuccess: refreshModerationData,
    onError: (error) => {
      if (isApiError(error) && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY })
      }
    },
  })

  const submitStatus = async (body: UpdateModerationStatusRequest) => {
    if (!statusTarget) return
    try {
      await statusMutation.mutateAsync({ item: statusTarget, body })
    } catch (error) {
      if (!isUncertainWrite(error)) throw error
      setStatusTarget(null)
      setActionError(getWriteErrorMessage(error))
      void refreshModerationData()
      return
    }
    setStatusTarget(null)
    setNotice(t('moderation.statusUpdated'))
  }

  // ---- Suspend / unsuspend the provider ----
  const suspensionMutation = useMutation({
    mutationFn: ({ item, reason }: { item: ModerationItemResponse; reason: string }) =>
      setUserSuspension(item.providerId, { isSuspended: !item.providerSuspended, ...(reason ? { reason } : {}) }),
    onSuccess: async (_saved, { item }) => {
      // Moderation rows show `providerSuspended`, and the Users list shows the same account.
      await refreshSuspensionData()
      setSuspendTarget(null)
      setNotice(
        item.providerSuspended
          ? t('users.noticeUnsuspended', { name: item.providerName })
          : t('users.noticeSuspended', { name: item.providerName }),
      )
    },
    onError: (error) => {
      setActionError(getWriteErrorMessage(error))
      setSuspendTarget(null)
      if (isUncertainWrite(error) || (isApiError(error) && error.status === 404)) {
        void refreshSuspensionData()
      }
    },
  })

  const confirmSuspension = (reason: string) => {
    if (suspendTarget && !suspensionMutation.isPending) suspensionMutation.mutate({ item: suspendTarget, reason })
  }

  const openSuspension = (item: ModerationItemResponse) => {
    setActionError(null)
    setSuspendTarget(item)
  }

  return {
    // mark reviewed / action taken
    statusTarget,
    openStatus: setStatusTarget,
    closeStatus: () => setStatusTarget(null),
    submitStatus,
    // suspend / unsuspend
    suspendTarget,
    suspensionPending: suspensionMutation.isPending,
    openSuspension,
    confirmSuspension,
    cancelSuspension: () => setSuspendTarget(null),
    // feedback
    actionError,
    dismissActionError: () => setActionError(null),
    notice,
    dismissNotice: () => setNotice(null),
  }
}