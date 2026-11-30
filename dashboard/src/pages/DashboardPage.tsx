import { Alert, Box, Button, Card, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { getErrorMessage } from '../api/errors'
import { ADMIN_OVERVIEW_QUERY_KEY, getAdminOverview } from '../api/overviewApi'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../features/dashboard/StatCard'
import { formatDateTime, formatNumber } from '../utils/format'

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
  return (
    <Box role="status" aria-busy="true" aria-label="Loading overview">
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
  const overviewQuery = useQuery({ queryKey: ADMIN_OVERVIEW_QUERY_KEY, queryFn: getAdminOverview })
  const overview = overviewQuery.data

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
        title="Overview"
        description="Live platform statistics."
        actions={
          <Button
            variant="outlined"
            onClick={() => void overviewQuery.refetch()}
            disabled={overviewQuery.isFetching}
          >
            {overviewQuery.isFetching && !overviewQuery.isPending ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {overviewQuery.isPending ? (
        <OverviewSkeleton />
      ) : overviewQuery.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void overviewQuery.refetch()}>
              Retry
            </Button>
          }
        >
          {getErrorMessage(overviewQuery.error, 'Could not load the overview.')}
        </Alert>
      ) : overview ? (
        <>
          {/* Refreshing in the background keeps the old numbers visible. */}
          {overviewQuery.isRefetchError ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Could not refresh. Showing the last loaded numbers.
            </Alert>
          ) : null}

          <SectionTitle>Needs attention</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label="Pending ID verifications"
              value={overview.pendingVerificationsCount}
              caption="Providers awaiting manual ID verification"
              to="/admin/verifications"
              highlight={overview.pendingVerificationsCount > 0}
            />
            <StatCard
              label="Unread moderation items"
              value={overview.unreadModerationCount}
              caption="Unread private notes and cancellations"
              to="/admin/moderation?adminStatus=unread"
              highlight={overview.unreadModerationCount > 0}
            />
            <StatCard
              label="Suspended providers"
              value={overview.suspendedProvidersCount}
              caption="Providers currently suspended"
              to="/admin/users?role=provider&isSuspended=true"
            />
          </Box>

          <SectionTitle>Platform</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label="Total users"
              value={overview.totalUsers}
              caption={`${formatNumber(overview.clientsCount)} clients · ${formatNumber(overview.providersCount)} providers`}
            />
            <StatCard label="Open posts" value={overview.openPostsCount} />
            <StatCard
              label="Active posts"
              value={overview.activePostsCount}
              caption="Assigned, on the way or in progress"
            />
            <StatCard label="Completed posts" value={overview.completedPostsCount} />
            <StatCard label="Cancelled posts" value={overview.cancelledPostsCount} />
          </Box>

          <SectionTitle>Breakdown</SectionTitle>
          {isEmpty ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h3" component="h3" gutterBottom>
                No platform activity yet
              </Typography>
              <Typography color="text.secondary">
                Charts will appear once users register and posts are created.
              </Typography>
            </Card>
          ) : (
            <Suspense fallback={<Skeleton variant="rounded" height={340} aria-label="Loading charts" />}>
              <OverviewCharts overview={overview} />
            </Suspense>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            Last updated {formatDateTime(new Date(overviewQuery.dataUpdatedAt).toISOString())}
          </Typography>
        </>
      ) : null}
    </>
  )
}
