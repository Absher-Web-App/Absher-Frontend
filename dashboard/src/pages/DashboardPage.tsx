import { Alert, Box, Button, Card, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { getErrorMessage } from '../api/errors'
import { ADMIN_OVERVIEW_QUERY_KEY, getAdminOverview } from '../api/overviewApi'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../features/dashboard/StatCard'
import { formatAge, formatDateTime, formatNumber } from '../utils/format'
import { useDocumentTitle } from '../utils/useDocumentTitle'

// The chart library is heavy, so it loads on demand (separate chunk).
const OverviewCharts = lazy(() => import('../features/dashboard/OverviewCharts'))

const GRID_COLUMNS = { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }

function SectionTitle({ children }: { children: string }) {
  return (
    <Typography variant="h2" component="h2" sx={{ mt: 4, mb: 2, fontSize: '1.125rem' }}>
      {children}
    </Typography>
  )
}

function OverviewSkeleton() {
  const { t } = useTranslation()
  return (
    <Box role="status" aria-busy="true" aria-label={t('overview.loading')}>
      <Skeleton variant="text" width={160} sx={{ fontSize: '1.25rem', mb: 1 }} />
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={118} />
        ))}
      </Box>
    </Box>
  )
}

export default function DashboardPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('overview.title'))
  const overviewQuery = useQuery({ queryKey: ADMIN_OVERVIEW_QUERY_KEY, queryFn: getAdminOverview })
  const overview = overviewQuery.data
  const oldestAge = formatAge(overview?.oldestPendingVerificationSubmittedAt ?? null, overviewQuery.dataUpdatedAt)
  const updatedAt = overview && formatDateTime(new Date(overviewQuery.dataUpdatedAt).toISOString())

  const isEmpty =
    overview !== undefined &&
    overview.totalUsers === 0 &&
    overview.openPostsCount === 0 &&
    overview.activePostsCount === 0 &&
    overview.completedPostsCount === 0 &&
    overview.cancelledPostsCount === 0

  return (
    <>
      <PageHeader
        title={t('overview.title')}
        description={t('overview.description')}
        actions={
          <Button
            variant="outlined"
            onClick={() => void overviewQuery.refetch()}
            disabled={overviewQuery.isFetching}
          >
            {overviewQuery.isFetching && !overviewQuery.isPending ? t('common.refreshing') : t('common.refresh')}
          </Button>
        }
      />

      {overviewQuery.isPending ? (
        <OverviewSkeleton />
      ) : overviewQuery.isError && !overview ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void overviewQuery.refetch()}>
              {t('common.retry')}
            </Button>
          }
        >
          {getErrorMessage(overviewQuery.error, t('overview.loadFailed'))}
        </Alert>
      ) : overview ? (
        <>
          {/* Refreshing in the background keeps the old numbers visible. */}
          {overviewQuery.isRefetchError ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {t('overview.refreshFailed')} <bdi>{updatedAt}</bdi>.
            </Alert>
          ) : null}

          <SectionTitle>{t('overview.sectionAttention')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label={t('overview.pendingVerifications')}
              value={overview.pendingVerificationsCount}
              caption={oldestAge ? t('overview.oldestUpload', { age: oldestAge }) : t('overview.pendingCaption')}
              to="/admin/verifications?status=pending"
              highlight={overview.pendingVerificationsCount > 0}
            />
            <StatCard
              label={t('overview.unreadModeration')}
              value={overview.unreadModerationCount}
              caption={t('overview.unreadCaption')}
              to="/admin/moderation?adminStatus=unread"
              highlight={overview.unreadModerationCount > 0}
           
            />
            <StatCard
              label={t('overview.suspendedProviders')}
              value={overview.suspendedProvidersCount}
              caption={t('overview.suspendedCaption')}
              to="/admin/users?role=provider&isSuspended=true"
            />
          </Box>

          <SectionTitle>{t('overview.sectionPlatform')}</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label={t('overview.totalUsers')}
              value={overview.totalUsers}
              caption={t('overview.usersCaption', {
                clients: formatNumber(overview.clientsCount),
                providers: formatNumber(overview.providersCount),
              })}
            />
            <StatCard label={t('overview.openPosts')} value={overview.openPostsCount} />
            <StatCard
              label={t('overview.activePosts')}
              value={overview.activePostsCount}
              caption={t('overview.activeCaption')}
            />
            <StatCard label={t('overview.completedPosts')} value={overview.completedPostsCount} />
            <StatCard label={t('overview.cancelledPosts')} value={overview.cancelledPostsCount} />
          </Box>

          <SectionTitle>{t('overview.sectionDistribution')}</SectionTitle>
          {isEmpty ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h3" component="h3" gutterBottom>
                {t('overview.emptyTitle')}
              </Typography>
              <Typography color="text.secondary">
                {t('overview.emptyBody')}
              </Typography>
            </Card>
          ) : (
            <Suspense fallback={<Skeleton variant="rounded" height={340} aria-label={t('overview.chartsLoading')} />}>
              <OverviewCharts overview={overview} />
            </Suspense>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            {t('overview.lastUpdated')} {updatedAt}
          </Typography>
        </>
      ) : null}
    </>
  )
}