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
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage, isApiError } from '../api/errors'
import { ADMIN_MODERATION_QUERY_KEY, listModerationItems, updateModerationStatus } from '../api/moderationApi'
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

  // ---- Mark reviewed / action taken ----
  const statusMutation = useMutation({
    mutationFn: ({ item, body }: { item: ModerationItemResponse; body: UpdateModerationStatusRequest }) =>
      updateModerationStatus(item.type, item.id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY }),
    onError: (error) => {
      if (isApiError(error) && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY })
      }
    },
  })

  const submitStatus = async (body: UpdateModerationStatusRequest) => {
    if (!statusTarget) return
    await statusMutation.mutateAsync({ item: statusTarget, body })
    setStatusTarget(null)
    setNotice('Moderation status updated.')
  }

  // ---- Suspend / unsuspend the provider ----
  const suspensionMutation = useMutation({
    mutationFn: ({ item, reason }: { item: ModerationItemResponse; reason: string }) =>
      setUserSuspension(item.providerId, { isSuspended: !item.providerSuspended, ...(reason ? { reason } : {}) }),
    onSuccess: async (_saved, { item }) => {
      // Moderation rows show `providerSuspended`, and the Users list shows the same account.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY }),
      ])
      setSuspendTarget(null)
      setNotice(
        item.providerSuspended ? `${item.providerName} was unsuspended.` : `${item.providerName} was suspended.`,
      )
    },
    onError: (error) => {
      setActionError(getErrorMessage(error))
      setSuspendTarget(null)
      if (isApiError(error) && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY })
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
      <PageHeader title="Moderation Inbox" description="Private client notes and cancellation records." />

      {actionError ? (
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      ) : null}

      <Card sx={{ mb: 2.5 }}>
        <Tabs
          value={filters.type}
          onChange={(_event, value: TypeFilter) => updateFilters({ type: value })}
          aria-label="Filter by record type"
          variant="scrollable"
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="All" value="all" />
          <Tab label="Private notes" value="admin_note" />
          <Tab label="Cancellations" value="cancellation" />
        </Tabs>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, p: 2 }}>
          <TextField
            select
            label="Status"
            value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value as StatusFilter })}
            size="small"
            sx={{ flex: '1 1 180px', minWidth: 160, maxWidth: 240 }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {ADMIN_STATUSES.map((status) => (
              <MenuItem key={status} value={status}>
                {ADMIN_STATUS_LABELS[status]}
              </MenuItem>
            ))}
          </TextField>
          {showingFilters ? (
            <Button color="inherit" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </Box>
      </Card>

      {moderationQuery.isPending ? (
        <Box role="status" aria-busy="true" aria-label="Loading moderation records" sx={{ display: 'grid', gap: 2 }}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={190} />
          ))}
        </Box>
      ) : moderationQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void moderationQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {getErrorMessage(moderationQuery.error, 'Could not load moderation records.')}
        </Alert>
      ) : items.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h3" component="h2" gutterBottom>
            {showingFilters ? 'No records match these filters' : 'The inbox is empty'}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: showingFilters ? 2 : 0 }}>
            {showingFilters
              ? 'Try changing or clearing the filters.'
              : 'Private notes and cancellation records will appear here.'}
          </Typography>
          {showingFilters ? (
            <Button variant="outlined" onClick={clearFilters}>
              Clear filters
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
