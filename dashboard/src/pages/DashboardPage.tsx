import { Alert, Box, Button, Card, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { getErrorMessage } from '../api/errors'
import { ADMIN_OVERVIEW_QUERY_KEY, getAdminOverview } from '../api/overviewApi'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../features/dashboard/StatCard'
import { formatAge, formatDateTime, formatNumber } from '../utils/format'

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
    <Box role="status" aria-busy="true" aria-label="جارٍ تحميل نظرة عامة">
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
        title="نظرة عامة"
        description="إحصائيات المنصة المباشرة."
        actions={
          <Button
            variant="outlined"
            onClick={() => void overviewQuery.refetch()}
            disabled={overviewQuery.isFetching}
          >
            {overviewQuery.isFetching && !overviewQuery.isPending ? 'جارٍ التحديث…' : 'تحديث'}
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
              إعادة المحاولة
            </Button>
          }
        >
          {getErrorMessage(overviewQuery.error, 'تعذّر تحميل النظرة العامة.')}
        </Alert>
      ) : overview ? (
        <>
          {/* Refreshing in the background keeps the old numbers visible. */}
          {overviewQuery.isRefetchError ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              تعذّر التحديث. آخر تحديث ناجح: <bdi>{updatedAt}</bdi>.
            </Alert>
          ) : null}

          <SectionTitle>يحتاج إلى اهتمام</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label="هويات بانتظار التوثيق"
              value={overview.pendingVerificationsCount}
              caption={oldestAge ? 'أقدم رفع معروف: ' + oldestAge : 'مزوّدو خدمة بانتظار التحقق اليدوي من الهوية'}
              to="/admin/verifications?status=pending"
              highlight={overview.pendingVerificationsCount > 0}
            />
            <StatCard
              label="عناصر إشراف غير مقروءة"
              value={overview.unreadModerationCount}
              caption="ملاحظات خاصة وإلغاءات لم تُقرأ بعد"
              to="/admin/moderation?adminStatus=unread"
              highlight={overview.unreadModerationCount > 0}
           
            />
            <StatCard
              label="مزوّدون موقوفون"
              value={overview.suspendedProvidersCount}
              caption="مزوّدو الخدمة الموقوفون حاليًا"
              to="/admin/users?role=provider&isSuspended=true"
            />
          </Box>

          <SectionTitle>المنصة</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: GRID_COLUMNS }}>
            <StatCard
              label="إجمالي المستخدمين"
              value={overview.totalUsers}
              caption={`${formatNumber(overview.clientsCount)} عميل · ${formatNumber(overview.providersCount)} مزوّد خدمة`}
            />
            <StatCard label="الطلبات المفتوحة" value={overview.openPostsCount} />
            <StatCard
              label="الطلبات الجارية"
              value={overview.activePostsCount}
              caption="مُسنَدة أو في الطريق أو قيد التنفيذ"
            />
            <StatCard label="الطلبات المكتملة" value={overview.completedPostsCount} />
            <StatCard label="الطلبات الملغاة" value={overview.cancelledPostsCount} />
          </Box>

          <SectionTitle>التوزيع</SectionTitle>
          {isEmpty ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h3" component="h3" gutterBottom>
                لا يوجد نشاط على المنصة بعد
              </Typography>
              <Typography color="text.secondary">
                ستظهر الرسوم البيانية بعد تسجيل المستخدمين وإنشاء الطلبات.
              </Typography>
            </Card>
          ) : (
            <Suspense fallback={<Skeleton variant="rounded" height={340} aria-label="جارٍ تحميل الرسوم البيانية" />}>
              <OverviewCharts overview={overview} />
            </Suspense>
          )}

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            آخر تحديث: {updatedAt}
          </Typography>
        </>
      ) : null}
    </>
  )
}
