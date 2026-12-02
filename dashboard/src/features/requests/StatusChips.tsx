import { Chip } from '@mui/material'
import type { PostStatus } from '../../api/types'
import { STATUS_COLORS, STATUS_LABELS } from './requestLabels'

interface StatusChipsProps {
  status: PostStatus
  isExpired: boolean
}

/** Status badge, plus an "منتهي" (expired) badge when `isExpired` is true. */
export function StatusChips({ status, isExpired }: StatusChipsProps) {
  return (
    <>
      <Chip size="small" label={STATUS_LABELS[status]} color={STATUS_COLORS[status]} sx={{ maxWidth: '100%' }} />
      {isExpired ? (
        <Chip size="small" label="منتهي" color="default" variant="outlined" sx={{ maxWidth: '100%', ml: 0.5 }} />
      ) : null}
    </>
  )
}