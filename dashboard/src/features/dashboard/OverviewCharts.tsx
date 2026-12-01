import { Box, Card, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { PieChart } from '@mui/x-charts/PieChart'
import type { AdminOverviewResponse } from '../../api/types'

interface Slice {
  id: string
  label: string
  value: number
  color: string
}

function DonutCard({ title, slices }: { title: string; slices: Slice[] }) {
  const hasData = slices.some((slice) => slice.value > 0)
  return (
    <Card sx={{ p: 2.5 }}>
      <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {hasData ? (
        <PieChart
          height={260}
          series={[{ data: slices, innerRadius: 55, outerRadius: 100, paddingAngle: 2, cornerRadius: 4 }]}
        />
      ) : (
        <Box sx={{ minHeight: 160, display: 'grid', placeItems: 'center' }}>
          <Typography color="text.secondary">No data yet.</Typography>
        </Box>
      )}
    </Card>
  )
}

/** Both charts live here so the heavy chart library loads as one lazy chunk. */
export default function OverviewCharts({ overview }: { overview: AdminOverviewResponse }) {
  const { palette } = useTheme()

  const postSlices: Slice[] = [
    { id: 'open', label: 'Open', value: overview.openPostsCount, color: palette.info.main },
    { id: 'active', label: 'Active', value: overview.activePostsCount, color: palette.primary.main },
    { id: 'completed', label: 'Completed', value: overview.completedPostsCount, color: palette.success.main },
    { id: 'cancelled', label: 'Cancelled', value: overview.cancelledPostsCount, color: palette.error.main },
  ]
  const userSlices: Slice[] = [
    { id: 'clients', label: 'Clients', value: overview.clientsCount, color: palette.info.main },
    { id: 'providers', label: 'Providers', value: overview.providersCount, color: palette.primary.main },
  ]

  return (
    <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
      <DonutCard title="Posts by status" slices={postSlices} />
      <DonutCard title="Users by role" slices={userSlices} />
    </Box>
  )
}
