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
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage, getWriteErrorMessage, isApiError, isUncertainWrite } from '../api/errors'
import { ADMIN_OVERVIEW_QUERY_KEY } from '../api/overviewApi'
import type { ProviderVerificationItemResponse, ReviewProviderVerificationRequest } from '../api/types'
import { ADMIN_USERS_QUERY_KEY } from '../api/usersApi'
import {
  ADMIN_VERIFICATIONS_QUERY_KEY,
  listProviderVerifications,
  reviewProviderVerification,
} from '../api/verificationsApi'
import { PageHeader } from '../components/PageHeader'
import { IdReviewDialog } from '../features/verifications/IdReviewDialog'
import { VerificationQueue } from '../features/verifications/VerificationQueue'
import {
  LIMIT_OPTIONS,
  STATUS_TABS,
  parseFilters,
  toQuery,
  toSearchParams,
} from '../features/verifications/verificationFilters'
import type { StatusFilter, VerificationFilters } from '../features/verifications/verificationFilters'
import { useDocumentTitle } from '../utils/useDocumentTitle'

export default function VerificationsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('verifications.title'))
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  const [target, setTarget] = useState<ProviderVerificationItemResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reviewWarning, setReviewWarning] = useState<string | null>(null)
  const reviewTrigger = useRef<HTMLButtonElement | null>(null)
  const queueHeading = useRef<HTMLDivElement>(null)

  const closeReview = useCallback((returnToTrigger = true) => {
    setTarget(null)
    window.requestAnimationFrame(() => {
      const trigger = reviewTrigger.current
      if (returnToTrigger && trigger?.isConnected && !trigger.disabled) trigger.focus()
      else queueHeading.current?.focus()
    })
  }, [])

  const refreshReviewData = useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: ADMIN_VERIFICATIONS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ADMIN_OVERVIEW_QUERY_KEY }),
  ]), [queryClient])

  const handleStale = useCallback((status: 404 | 409) => {
    // i18n.t (not the hook's t) keeps this callback stable, so the open review dialog never re-fetches its image.
    setReviewWarning(status === 409 ? i18n.t('verifications.staleConflict') : i18n.t('verifications.staleNotFound'))
    closeReview(false)
    void refreshReviewData()
  }, [closeReview, refreshReviewData])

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
    queryFn: ({ signal }) => listProviderVerifications(query, signal),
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
  })

  const submitDecision = async (body: ReviewProviderVerificationRequest) => {
    if (!target || target.submissionId !== body.submissionId || target.verificationStatus !== 'pending') return
    try {
      await reviewMutation.mutateAsync({ item: target, body })
    } catch (error) {
      if (isApiError(error) && (error.status === 404 || error.status === 409)) {
        handleStale(error.status)
        return
      }
      if (isUncertainWrite(error)) {
        setReviewWarning(getWriteErrorMessage(error))
        closeReview(false)
        void refreshReviewData()
        return
      }
      throw error
    }
    setNotice(
      body.status === 'verified'
        ? t('verifications.noticeApproved', { name: target.fullName })
        : t('verifications.noticeRejected', { name: target.fullName }),
    )
    closeReview(false)
    void refreshReviewData()
  }

  const activeTab = STATUS_TABS.find((tab) => tab.value === filters.status)

  return (
    <>
      <Box ref={queueHeading} tabIndex={-1} role="region" aria-label={t('verifications.regionAria')}>
        <PageHeader title={t('verifications.title')} description={t('verifications.description')} />
      </Box>
      {reviewWarning && <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setReviewWarning(null)}>{reviewWarning}</Alert>}

      <Card sx={{ mb: 2.5 }}>
        <Tabs
          value={filters.status}
          onChange={(_event, value: StatusFilter) => updateFilters({ status: value })}
          aria-label={t('verifications.tabsAria')}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ px: 2 }}
        >
          {STATUS_TABS.map((tab) => (
            <Tab key={tab.value} label={t(tab.labelKey)} value={tab.value} />
          ))}
        </Tabs>
        <Box sx={{ px: 2, py: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          <TextField select size="small" label={t('verifications.sortLabel')} value={filters.sort}
            sx={{ minWidth: 190 }} disabled={verificationsQuery.data?.sortSupported === false}
            onChange={(event) => updateFilters({ sort: event.target.value === 'newest' ? 'newest' : 'oldest' })}>
            <MenuItem value="oldest">{t('verifications.oldest')}</MenuItem>
            <MenuItem value="newest">{t('verifications.newest')}</MenuItem>
          </TextField>
          {verificationsQuery.data?.sortSupported === false && (
            <Typography variant="body2" color="text.secondary">{t('verifications.sortUnavailable')}</Typography>
          )}
        </Box>
      </Card>

      {verificationsQuery.isPending ? (
        <Box
          role="status"
          aria-busy="true"
          aria-label={t('verifications.loading')}
          sx={{ display: 'grid', gap: 1 }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={52} />
          ))}
        </Box>
      ) : verificationsQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void verificationsQuery.refetch()}>
              {t('common.retry')}
            </Button>
          }
        >
          {getErrorMessage(verificationsQuery.error, t('verifications.loadFailed'))}
        </Alert>
      ) : items.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h3" component="h2" gutterBottom>
            {filters.status === 'pending' ? t('verifications.emptyPending') : t('verifications.emptyOther')}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: filters.status === 'all' ? 0 : 2 }}>
            {filters.status === 'pending'
              ? t('verifications.emptyPendingHint')
              : t('verifications.emptyStatusHint', { status: activeTab ? t(activeTab.labelKey) : '' })}
          </Typography>
          {filters.status !== 'all' ? (
            <Button variant="outlined" onClick={() => updateFilters({ status: 'all' })}>
              {t('verifications.showAll')}
            </Button>
          ) : null}
        </Card>
      ) : (
        <Box sx={{ opacity: verificationsQuery.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
          <VerificationQueue items={items} disabled={verificationsQuery.isFetching}
            onReview={(item, trigger) => {
              reviewTrigger.current = trigger
              setReviewWarning(null)
              setTarget(item)
            }} />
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
        <IdReviewDialog item={target} onClose={closeReview} onDecision={submitDecision} onStale={handleStale} />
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