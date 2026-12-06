import { Alert, Box, Button, Card, Skeleton, Snackbar, TablePagination, Typography } from '@mui/material'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getErrorMessage } from '../api/errors'
import { ADMIN_MODERATION_QUERY_KEY, listModerationItems } from '../api/moderationApi'
import { PageHeader } from '../components/PageHeader'
import { ModerationCard } from '../features/moderation/ModerationCard'
import { ModerationFiltersBar } from '../features/moderation/ModerationFiltersBar'
import { LIMIT_OPTIONS } from '../features/moderation/moderationFilters'
import { ModerationStatusDialog } from '../features/moderation/ModerationStatusDialog'
import { useModerationActions } from '../features/moderation/useModerationActions'
import { useModerationFilters } from '../features/moderation/useModerationFilters'
import { SuspensionConfirm } from '../features/users/SuspensionConfirm'
import { useDocumentTitle } from '../utils/useDocumentTitle'

export default function ModerationPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('moderation.title'))
  const { filters, query, updateFilters, clearFilters, showingFilters } = useModerationFilters()
  const {
    statusTarget,
    openStatus,
    closeStatus,
    submitStatus,
    suspendTarget,
    suspensionPending,
    openSuspension,
    confirmSuspension,
    cancelSuspension,
    actionError,
    dismissActionError,
    notice,
    dismissNotice,
  } = useModerationActions()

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

  return (
    <>
      <PageHeader title={t('moderation.title')} description={t('moderation.description')} />

      {actionError ? (
        <Alert severity="error" onClose={dismissActionError} sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      ) : null}

      <ModerationFiltersBar
        filters={filters}
        showingFilters={showingFilters}
        onChange={updateFilters}
        onClear={clearFilters}
      />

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
                onUpdateStatus={openStatus}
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
          onClose={closeStatus}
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
        loading={suspensionPending}
        onConfirm={confirmSuspension}
        onCancel={cancelSuspension}
      />

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={dismissNotice}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={dismissNotice}>
          {notice}
        </Alert>
      </Snackbar>
    </>
  )
}