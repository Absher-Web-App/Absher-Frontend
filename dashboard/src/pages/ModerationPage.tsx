import {
  Alert,
  Box,
  Button,
  Card,
  MenuItem,
  Skeleton,
  Snackbar,
  Tab,
  Tabs,
  TablePagination,
  TextField,
  Typography,
} from '@mui/material'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage, getWriteErrorMessage, isApiError, isUncertainWrite } from '../api/errors'
import { ADMIN_MODERATION_QUERY_KEY, listModerationItems, updateModerationStatus } from '../api/moderationApi'
import { ADMIN_OVERVIEW_QUERY_KEY } from '../api/overviewApi'
import type { ModerationItemResponse, UpdateModerationStatusRequest } from '../api/types'
import { ADMIN_USERS_QUERY_KEY, setUserSuspension } from '../api/usersApi'
import { PageHeader } from '../components/PageHeader'
import { ModerationCard } from '../features/moderation/ModerationCard'
import {
  ADMIN_STATUSES,
  DEFAULT_FILTERS,
  LIMIT_OPTIONS,
  hasActiveFilters,
  parseFilters,
  toQuery,
  toSearchParams,
} from '../features/moderation/moderationFilters'
import type { ModerationFilters, StatusFilter, TypeFilter } from '../features/moderation/moderationFilters'
import { ADMIN_STATUS_LABELS } from '../features/moderation/moderationLabels'
import { ModerationStatusDialog } from '../features/moderation/ModerationStatusDialog'
import { SuspensionConfirm } from '../features/users/SuspensionConfirm'

export default function ModerationPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  const [statusTarget, setStatusTarget] = useState<ModerationItemResponse | null>(null)
  const [suspendTarget, setSuspendTarget] = useState<ModerationItemResponse | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const updateFilters = useCallback(
    (patch: Partial<ModerationFilters>) => {
      // Any filter change goes back to page 1 unless a page is given explicitly.
      setSearchParams(toSearchParams({ ...filters, page: 1, ...patch }), { replace: true })
    },
    [filters, setSearchParams],
  )

  const query = useMemo(() => toQuery(filters), [filters])
  const moderationQuery = useQuery({
    queryKey: [...ADMIN_MODERATION_QUERY_KEY, query],
    queryFn: () => listModerationItems(query),
    placeholderData: keepPreviousData,
  })

  const items = moderationQuery.data?.data ?? []
  const total = moderationQuery.data?.total ?? 0

  // If the current page no longer exists (e.g. after filtering), jump to the last page.
  const lastPage = Math.max(1, Math.ceil(total / filters.limit))
  useEffect(() => {
    if (moderationQuery.isSuccess && !moderationQuery.isPlaceholderData && filters.page > lastPage) {
      updateFilters({ page: lastPage })
    }
  }, [moderationQuery.isSuccess, moderationQuery.isPlaceholderData, filters.page, lastPage, updateFilters])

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

  const clearFilters = () => {
    setSearchParams(toSearchParams({ ...DEFAULT_FILTERS, limit: filters.limit }), { replace: true })
  }

  const showingFilters = hasActiveFilters(filters)

  return (
    <>
      <PageHeader title={t('moderation.title')} description={t('moderation.description')} />

      {actionError ? (
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      ) : null}

      <Card sx={{ mb: 2.5 }}>
        <Tabs
          value={filters.type}
          onChange={(_event, value: TypeFilter) => updateFilters({ type: value })}
          aria-label={t('moderation.tabsAria')}
          variant="scrollable"
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label={t('common.all')} value="all" />
          <Tab label={t('moderation.tabNotes')} value="admin_note" />
          <Tab label={t('moderation.tabCancellations')} value="cancellation" />
        </Tabs>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, p: 2 }}>
          <TextField
            select
            label={t('common.status')}
            value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value as StatusFilter })}
            size="small"
            sx={{ flex: '1 1 180px', minWidth: 160, maxWidth: 240 }}
          >
            <MenuItem value="all">{t('common.allStatuses')}</MenuItem>
            {ADMIN_STATUSES.map((status) => (
              <MenuItem key={status} value={status}>
                {t(ADMIN_STATUS_LABELS[status])}
              </MenuItem>
            ))}
          </TextField>
          {showingFilters ? (
            <Button color="inherit" onClick={clearFilters}>
              {t('common.clearFilters')}
            </Button>
          ) : null}
        </Box>
      </Card>

      {moderationQuery.isPending ? (
        <Box role="status" aria-busy="true" aria-label={t('moderation.loading')} sx={{ display: 'grid', gap: 2 }}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={190} />
          ))}
        </Box>
      ) : moderationQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void moderationQuery.refetch()}>
              {t('common.retry')}
            </Button>
          }
        >
          {getErrorMessage(moderationQuery.error, t('moderation.loadFailed'))}
        </Alert>
      ) : items.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h3" component="h2" gutterBottom>
            {showingFilters ? t('moderation.emptyFiltered') : t('moderation.empty')}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: showingFilters ? 2 : 0 }}>
            {showingFilters ? t('common.adjustFilters') : t('moderation.emptyHint')}
          </Typography>
          {showingFilters ? (
            <Button variant="outlined" onClick={clearFilters}>
              {t('common.clearFilters')}
            </Button>
          ) : null}
        </Card>
      ) : (
        <Box sx={{ opacity: moderationQuery.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
          <Box sx={{ display: 'grid', gap: 2 }}>
            {items.map((item) => (
              <ModerationCard
                key={`${item.type}-${item.id}`}
                item={item}
                onUpdateStatus={setStatusTarget}
                onToggleSuspension={openSuspension}
              />
            ))}
          </Box>
          <Card sx={{ mt: 2 }}>
            <TablePagination
              component="div"
              count={total}
              page={Math.min(filters.page, lastPage) - 1}
              rowsPerPage={filters.limit}
              rowsPerPageOptions={[...LIMIT_OPTIONS]}
              onPageChange={(_event, page) => updateFilters({ page: page + 1 })}
              onRowsPerPageChange={(event) => updateFilters({ limit: Number(event.target.value), page: 1 })}
            />
          </Card>
        </Box>
      )}

      {statusTarget ? (
        <ModerationStatusDialog
          key={`${statusTarget.type}-${statusTarget.id}`}
          item={statusTarget}
          onClose={() => setStatusTarget(null)}
          onConfirm={submitStatus}
        />
      ) : null}

      <SuspensionConfirm
        key={suspendTarget ? `${suspendTarget.type}-${suspendTarget.id}` : 'none'}
        user={
          suspendTarget
            ? { fullName: suspendTarget.providerName, role: 'provider', isSuspended: suspendTarget.providerSuspended }
            : null
        }
        loading={suspensionMutation.isPending}
        onConfirm={confirmSuspension}
        onCancel={() => setSuspendTarget(null)}
      />

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      </Snackbar>
    </>
  )
}
