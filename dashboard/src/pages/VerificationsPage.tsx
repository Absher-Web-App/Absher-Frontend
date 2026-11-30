import {
  Alert,
  Box,
  Button,
  Card,
  Skeleton,
  Snackbar,
  Tab,
  Tabs,
  TablePagination,
  Typography,
} from '@mui/material'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage, isApiError } from '../api/errors'
import type { ProviderVerificationItemResponse, ReviewProviderVerificationRequest } from '../api/types'
import { ADMIN_USERS_QUERY_KEY } from '../api/usersApi'
import {
  ADMIN_VERIFICATIONS_QUERY_KEY,
  listProviderVerifications,
  reviewProviderVerification,
} from '../api/verificationsApi'
import { PageHeader } from '../components/PageHeader'
import { IdReviewDialog } from '../features/verifications/IdReviewDialog'
import { VerificationCard } from '../features/verifications/VerificationCard'
import {
  LIMIT_OPTIONS,
  STATUS_TABS,
  parseFilters,
  toQuery,
  toSearchParams,
} from '../features/verifications/verificationFilters'
import type { StatusFilter, VerificationFilters } from '../features/verifications/verificationFilters'

export default function VerificationsPage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  const [target, setTarget] = useState<ProviderVerificationItemResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const updateFilters = useCallback(
    (patch: Partial<VerificationFilters>) => {
      // Any filter change goes back to page 1 unless a page is given explicitly.
      setSearchParams(toSearchParams({ ...filters, page: 1, ...patch }), { replace: true })
    },
    [filters, setSearchParams],
  )

  const query = useMemo(() => toQuery(filters), [filters])
  const verificationsQuery = useQuery({
    queryKey: [...ADMIN_VERIFICATIONS_QUERY_KEY, query],
    queryFn: () => listProviderVerifications(query),
    placeholderData: keepPreviousData,
  })

  const items = verificationsQuery.data?.data ?? []
  const total = verificationsQuery.data?.total ?? 0

  // If the current page no longer exists (e.g. after a decision empties it), jump to the last page.
  const lastPage = Math.max(1, Math.ceil(total / filters.limit))
  useEffect(() => {
    if (verificationsQuery.isSuccess && !verificationsQuery.isPlaceholderData && filters.page > lastPage) {
      updateFilters({ page: lastPage })
    }
  }, [verificationsQuery.isSuccess, verificationsQuery.isPlaceholderData, filters.page, lastPage, updateFilters])

  const reviewMutation = useMutation({
    mutationFn: ({ item, body }: { item: ProviderVerificationItemResponse; body: ReviewProviderVerificationRequest }) =>
      reviewProviderVerification(item.userId, body),
    onSuccess: async () => {
      // The queue changes, and the Users list shows the same verification status.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_VERIFICATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY }),
      ])
    },
    onError: (error) => {
      // 404/409: the record changed under us. Refresh so stale buttons update.
      if (isApiError(error) && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_VERIFICATIONS_QUERY_KEY })
      }
    },
  })

  const submitDecision = async (body: ReviewProviderVerificationRequest) => {
    if (!target) return
    await reviewMutation.mutateAsync({ item: target, body })
    setNotice(
      body.status === 'verified' ? `${target.fullName} was approved.` : `${target.fullName} was rejected.`,
    )
    setTarget(null)
  }

  const activeTab = STATUS_TABS.find((tab) => tab.value === filters.status)

  return (
    <>
      <PageHeader title="Provider ID Verifications" description="Review provider identity documents." />

      <Card sx={{ mb: 2.5 }}>
        <Tabs
          value={filters.status}
          onChange={(_event, value: StatusFilter) => updateFilters({ status: value })}
          aria-label="Filter by verification status"
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ px: 2 }}
        >
          {STATUS_TABS.map((tab) => (
            <Tab key={tab.value} label={tab.label} value={tab.value} />
          ))}
        </Tabs>
      </Card>

      {verificationsQuery.isPending ? (
        <Box
          role="status"
          aria-busy="true"
          aria-label="Loading verifications"
          sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={230} />
          ))}
        </Box>
      ) : verificationsQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void verificationsQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {getErrorMessage(verificationsQuery.error, 'Could not load verifications.')}
        </Alert>
      ) : items.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h3" component="h2" gutterBottom>
            {filters.status === 'pending' ? 'No pending verifications' : 'No providers in this list'}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: filters.status === 'all' ? 0 : 2 }}>
            {filters.status === 'pending'
              ? 'Providers who upload an ID will appear here for review.'
              : `There are no providers with the “${activeTab?.label ?? ''}” status.`}
          </Typography>
          {filters.status !== 'all' ? (
            <Button variant="outlined" onClick={() => updateFilters({ status: 'all' })}>
              Show all
            </Button>
          ) : null}
        </Card>
      ) : (
        <Box sx={{ opacity: verificationsQuery.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}>
            {items.map((item) => (
              <VerificationCard key={item.userId} item={item} onReview={setTarget} />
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

      {target ? (
        <IdReviewDialog key={target.userId} item={target} onClose={() => setTarget(null)} onDecision={submitDecision} />
      ) : null}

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
