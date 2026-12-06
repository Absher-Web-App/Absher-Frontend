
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

import { useTranslation } from 'react-i18next'
import { StatusBadge } from '../../components/StatusBadge'
import type { StatusTone } from '../../components/StatusBadge'
import { UI_COLORS } from '../../theme/brand'
import type {
  AdminUserItemResponse,
  UserRole,
  VerificationStatus,
} from '../../api/types'

// Translation keys, resolved with t(...) where they are rendered.
const ROLE_LABELS: Record<UserRole, string> = {
  client: 'roles.client',
  provider: 'roles.provider',
  admin: 'roles.admin',
}

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'verification.unverified',
  pending: 'verification.pending',
  verified: 'verification.verified',
  rejected: 'verification.rejected',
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
  const { t } = useTranslation()
  return (
    <TableContainer
      sx={{
        width: '100%',
        minWidth: 0,
        overflowX: 'hidden',
      }}
    >
      <Table
        aria-label={t('users.table.aria')}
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
              {t('users.table.name')}
            </TableCell>

            <TableCell
              sx={{
                display: { xs: 'none', md: 'table-cell' },
                width: '25%',
              }}
            >
              {t('users.table.email')}
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '20%', md: '12%' },
              }}
            >
              {t('users.table.role')}
            </TableCell>

            <TableCell
              sx={{
                display: { xs: 'none', md: 'table-cell' },
                width: '17%',
              }}
            >
              {t('users.table.verification')}
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '23%', md: '13%' },
              }}
            >
              {t('users.table.status')}
            </TableCell>

            <TableCell
              align="center"
              sx={{
                width: { xs: '23%', md: '13%' },
              }}
            >
              {t('users.table.actions')}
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
                  <StatusBadge label={t(ROLE_LABELS[user.role])} tone="neutral" dot={false} />
                </TableCell>

                <TableCell
                  sx={{
                    display: { xs: 'none', md: 'table-cell' },
                  }}
                >
                  {isProvider && user.verificationStatus ? (
                    <StatusBadge
                      label={t(VERIFICATION_LABELS[user.verificationStatus])}
                      tone={VERIFICATION_TONES[user.verificationStatus]}
                    />
                  ) : (
                    '—'
                  )}
                </TableCell>

                <TableCell>
                  <StatusBadge
                    label={user.isSuspended ? t('common.suspended') : t('common.active')}
                    tone={user.isSuspended ? 'error' : 'success'}
                  />
                </TableCell>

                <TableCell align="center">
                  <Button
                    size="small"
                    variant="outlined"
                    color={user.isSuspended ? 'success' : 'error'}
                    onClick={() => onToggleSuspension(user)}
                    aria-label={
                      user.isSuspended
                        ? t('users.table.unsuspendAria', { name: user.fullName })
                        : t('users.table.suspendAria', { name: user.fullName })
                    }
                    sx={{
                      minWidth: 0,
                      px: { xs: 0.5, sm: 1 },
                      fontSize: { xs: '0.7rem', sm: '0.75rem' },
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user.isSuspended ? t('users.table.unsuspend') : t('users.table.suspend')}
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
