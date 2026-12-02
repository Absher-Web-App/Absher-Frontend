
import {
  Avatar,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'

import { StatusBadge } from '../../components/StatusBadge'
import type { StatusTone } from '../../components/StatusBadge'
import { UI_COLORS } from '../../theme/brand'
import type {
  AdminUserItemResponse,
  UserRole,
  VerificationStatus,
} from '../../api/types'

const ROLE_LABELS: Record<UserRole, string> = {
  client: 'عميل',
  provider: 'مزوّد خدمة',
  admin: 'مسؤول',
}

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'غير موثّق',
  pending: 'قيد المراجعة',
  verified: 'موثّق',
  rejected: 'مرفوض',
}

const VERIFICATION_TONES: Record<VerificationStatus, StatusTone> = {
  unverified: 'neutral',
  pending: 'warning',
  verified: 'success',
  rejected: 'error',
}

const cellSx = {
  px: { xs: 1, sm: 1.5, md: 2 },
  py: 2,
  fontSize: { xs: '0.75rem', sm: '0.8125rem', md: '0.875rem' },
  whiteSpace: 'normal',
  overflowWrap: 'break-word',
  verticalAlign: 'middle',
}

interface UsersTableProps {
  users: AdminUserItemResponse[]
  onToggleSuspension: (user: AdminUserItemResponse) => void
}

export function UsersTable({
  users,
  onToggleSuspension,
}: UsersTableProps) {
  return (
    <TableContainer
      sx={{
        width: '100%',
        minWidth: 0,
        overflowX: 'hidden',
      }}
    >
      <Table
        aria-label="المستخدمون"
        sx={{
          width: '100%',
          tableLayout: 'fixed',

          '& th, & td': cellSx,

          '& th': {
            fontWeight: 700,
            lineHeight: 1.5,
            color: 'text.secondary',
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell
              sx={{
                width: { xs: '34%', md: '20%' },
              }}
            >
              الاسم
            </TableCell>

            <TableCell
              sx={{
                display: { xs: 'none', md: 'table-cell' },
                width: '25%',
              }}
            >
              البريد الإلكتروني
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '20%', md: '12%' },
              }}
            >
              الدور
            </TableCell>

            <TableCell
              sx={{
                display: { xs: 'none', md: 'table-cell' },
                width: '17%',
              }}
            >
              التوثيق
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '23%', md: '13%' },
              }}
            >
              الحالة
            </TableCell>

            <TableCell
              align="center"
              sx={{
                width: { xs: '23%', md: '13%' },
              }}
            >
              الإجراءات
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {users.map((user) => {
            const isProvider = user.role === 'provider'

            return (
              <TableRow key={user.id} hover>
                <TableCell sx={{ fontWeight: 700 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                    <Avatar
                      aria-hidden="true"
                      sx={{
                        width: 34,
                        height: 34,
                        flexShrink: 0,
                        bgcolor: UI_COLORS.softAccent,
                        color: UI_COLORS.primary,
                        fontSize: '0.9rem',
                        fontWeight: 800,
                        display: { xs: 'none', sm: 'flex' },
                      }}
                    >
                      {user.fullName.trim().charAt(0)}
                    </Avatar>
                    <Box component="span" sx={{ minWidth: 0 }}>
                      {user.fullName}
                    </Box>
                  </Box>
                </TableCell>

                <TableCell
                  sx={{
                    display: { xs: 'none', md: 'table-cell' },
                  }}
                >
                  <span dir="ltr">{user.email}</span>
                </TableCell>

                <TableCell>
                  <StatusBadge label={ROLE_LABELS[user.role]} tone="neutral" dot={false} />
                </TableCell>

                <TableCell
                  sx={{
                    display: { xs: 'none', md: 'table-cell' },
                  }}
                >
                  {isProvider && user.verificationStatus ? (
                    <StatusBadge
                      label={VERIFICATION_LABELS[user.verificationStatus]}
                      tone={VERIFICATION_TONES[user.verificationStatus]}
                    />
                  ) : (
                    '—'
                  )}
                </TableCell>

                <TableCell>
                  <StatusBadge
                    label={user.isSuspended ? 'موقوف' : 'نشط'}
                    tone={user.isSuspended ? 'error' : 'success'}
                  />
                </TableCell>

                <TableCell align="center">
                  <Button
                    size="small"
                    variant="outlined"
                    color={user.isSuspended ? 'success' : 'error'}
                    onClick={() => onToggleSuspension(user)}
                    aria-label={`${
                      user.isSuspended ? 'رفع الإيقاف عن' : 'إيقاف'
                    } ${user.fullName}`}
                    sx={{
                      minWidth: 0,
                      px: { xs: 0.5, sm: 1 },
                      fontSize: { xs: '0.7rem', sm: '0.75rem' },
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user.isSuspended ? 'رفع الإيقاف' : 'إيقاف'}
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
