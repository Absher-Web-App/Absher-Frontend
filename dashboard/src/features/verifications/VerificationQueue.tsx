import {
  Box, Button, Card, Chip, Divider, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography, useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import type { ProviderVerificationItemResponse } from '../../api/types'
import { formatDateTime } from '../../utils/format'
import { VERIFICATION_COLORS, VERIFICATION_LABELS } from './verificationLabels'

interface VerificationQueueProps {
  items: ProviderVerificationItemResponse[]
  disabled: boolean
  onReview: (item: ProviderVerificationItemResponse, trigger: HTMLButtonElement) => void
}

function uploadDate(item: ProviderVerificationItemResponse) {
  return item.submittedAt ? formatDateTime(item.submittedAt) : 'تاريخ الرفع غير معروف'
}

export function VerificationQueue({ items, disabled, onReview }: VerificationQueueProps) {
  const mobile = useMediaQuery(useTheme().breakpoints.down('sm'))

  function status(item: ProviderVerificationItemResponse) {
    return <Chip size="small" variant="outlined" color={VERIFICATION_COLORS[item.verificationStatus]}
      label={VERIFICATION_LABELS[item.verificationStatus]} />
  }

  function review(item: ProviderVerificationItemResponse) {
    return (
      <Button size="small" variant="outlined" disabled={disabled}
        aria-label={'مراجعة ' + item.fullName} onClick={(event) => onReview(item, event.currentTarget)}>
        مراجعة
      </Button>
    )
  }

  if (mobile) {
    return (
      <Card>
        <Stack component="ul" aria-label="طلبات التوثيق" divider={<Divider component="li" aria-hidden="true" />}
          sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {items.map((item) => (
            <Box component="li" key={item.userId} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto',
              alignItems: 'center', px: 1.5, py: 1.25, gap: 1 }}>
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography sx={{ fontWeight: 700 }} dir="auto">{item.fullName}</Typography>
                <Typography variant="body2" color="text.secondary">
                  <bdi>{item.city}</bdi> · {uploadDate(item)}
                </Typography>
              </Box>
              <Stack spacing={0.75} sx={{ alignItems: 'flex-end' }}>{status(item)}{review(item)}</Stack>
            </Box>
          ))}
        </Stack>
      </Card>
    )
  }

  return (
    <TableContainer component={Card}>
      <Table size="small" aria-label="طلبات التوثيق">
        <TableHead>
          <TableRow>
            <TableCell>المزوّد</TableCell>
            <TableCell>المدينة</TableCell>
            <TableCell>الحالة</TableCell>
            <TableCell>تاريخ رفع الهوية</TableCell>
            <TableCell>الإجراء</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.userId} hover>
              <TableCell component="th" scope="row" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                <bdi>{item.fullName}</bdi>
              </TableCell>
              <TableCell sx={{ overflowWrap: 'anywhere' }}><bdi>{item.city}</bdi></TableCell>
              <TableCell>{status(item)}</TableCell>
              <TableCell>{uploadDate(item)}</TableCell>
              <TableCell>{review(item)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
