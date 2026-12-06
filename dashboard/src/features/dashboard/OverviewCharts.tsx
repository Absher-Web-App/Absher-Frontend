import { Box, Card, Typography } from '@mui/material'
import { PieChart } from '@mui/x-charts/PieChart'
import { useTranslation } from 'react-i18next'
import type { AdminOverviewResponse } from '../../api/types'
import { CHART_COLORS, FONT_FAMILY } from '../../theme/brand'

interface Slice {
  id: string
  label: string
  value: number
  color: string
}

function DonutCard({ title, slices }: { title: string; slices: Slice[] }) {
  const { t } = useTranslation()
  const hasData = slices.some((slice) => slice.value > 0)
  return (
    <Card sx={{ p: 2.5 }}>
      <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {hasData ? (
        <PieChart
          height={260}
          sx={{ '& text': { fontFamily: FONT_FAMILY } }}
          series={[{ data: slices, innerRadius: 55, outerRadius: 100, paddingAngle: 2, cornerRadius: 4 }]}
        />
      ) : (
        <Box sx={{ minHeight: 160, display: 'grid', placeItems: 'center' }}>
          <Typography color="text.secondary">{t('overview.noData')}</Typography>
        </Box>
      )}
    </Card>
  )
}

/** Both charts live here so the heavy chart library loads as one lazy chunk. */
export default function OverviewCharts({ overview }: { overview: AdminOverviewResponse }) {
  const { t } = useTranslation()
  const postSlices: Slice[] = [
    { id: 'open', label: t('overview.sliceOpen'), value: overview.openPostsCount, color: CHART_COLORS.open },
    { id: 'active', label: t('overview.sliceActive'), value: overview.activePostsCount, color: CHART_COLORS.active },
    { id: 'completed', label: t('overview.sliceCompleted'), value: overview.completedPostsCount, color: CHART_COLORS.completed },
    { id: 'cancelled', label: t('overview.sliceCancelled'), value: overview.cancelledPostsCount, color: CHART_COLORS.cancelled },
  ]
  const userSlices: Slice[] = [
    { id: 'clients', label: t('overview.sliceClients'), value: overview.clientsCount, color: CHART_COLORS.clients },
    { id: 'providers', label: t('overview.sliceProviders'), value: overview.providersCount, color: CHART_COLORS.providers },
  ]

  return (
    <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
      <DonutCard title={t('overview.postsByStatus')} slices={postSlices} />
      <DonutCard title={t('overview.usersByRole')} slices={userSlices} />
    </Box>
  )
}
