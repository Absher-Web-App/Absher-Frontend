import { Box, Card, Skeleton } from '@mui/material'
import { useTranslation } from 'react-i18next'

export type PageSkeletonVariant = 'overview' | 'table' | 'generic'

interface PageSkeletonProps {
  variant?: PageSkeletonVariant
}

function HeaderSkeleton() {
  return (
    <Box sx={{ mb: 3 }}>
      <Skeleton variant="text" width={240} sx={{ fontSize: '1.75rem' }} />
      <Skeleton variant="text" width="min(420px, 80%)" />
    </Box>
  )
}

function StatCardsSkeleton() {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
        mb: 3,
      }}
    >
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} sx={{ p: 2.5 }}>
          <Skeleton variant="text" width="55%" />
          <Skeleton variant="text" width="35%" sx={{ fontSize: '2rem' }} />
          <Skeleton variant="text" width="70%" />
        </Card>
      ))}
    </Box>
  )
}

function OverviewSkeleton() {
  return (
    <>
      <StatCardsSkeleton />
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
        }}
      >
        <Card sx={{ p: 2.5 }}>
          <Skeleton variant="text" width={160} />
          <Skeleton variant="rounded" height={280} sx={{ mt: 2 }} />
        </Card>
        <Card sx={{ p: 2.5 }}>
          <Skeleton variant="text" width={140} />
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={44} sx={{ mt: 1.5 }} />
          ))}
        </Card>
      </Box>
    </>
  )
}

function TableSkeleton() {
  return (
    <Card sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2.5 }}>
        <Skeleton variant="rounded" width={180} height={40} />
        <Skeleton variant="rounded" width={140} height={40} />
        <Skeleton variant="rounded" width={140} height={40} />
      </Box>
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={46} sx={{ mb: 1.25 }} />
      ))}
    </Card>
  )
}

function GenericSkeleton() {
  return (
    <Card sx={{ p: 3 }}>
      <Skeleton variant="text" width={200} />
      <Skeleton variant="rounded" height={160} sx={{ mt: 2 }} />
    </Card>
  )
}

export function PageSkeleton({ variant = 'generic' }: PageSkeletonProps) {
  const { t } = useTranslation()
  return (
    <Box role="status" aria-busy="true" aria-label={t('skeleton.loadingPage')}>
      <HeaderSkeleton />
      {variant === 'overview' ? <OverviewSkeleton /> : null}
      {variant === 'table' ? <TableSkeleton /> : null}
      {variant === 'generic' ? <GenericSkeleton /> : null}
    </Box>
  )
}
