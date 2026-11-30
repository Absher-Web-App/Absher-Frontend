
import {
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import type {
  AdminUserItemResponse,
  UserRole,
  VerificationStatus,
} from '../../api/types'
import { formatDate } from '../../utils/format'

const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Client',
  provider: 'Provider',
  admin: 'Admin',
}

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  pending: 'Pending',
  verified: 'Verified',
  rejected: 'Rejected',
}

const VERIFICATION_COLORS: Record<
  VerificationStatus,
  'default' | 'warning' | 'success' | 'error'
> = {
  unverified: 'default',
  pending: 'warning',
  verified: 'success',
  rejected: 'error',
}

interface UsersTableProps {
  users: AdminUserItemResponse[]
  onToggleSuspension: (user: AdminUserItemResponse) => void
}

export function UsersTable({ users, onToggleSuspension }: UsersTableProps) {
  return (
    <TableContainer
      sx={{
        width: '100%',
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      <Table
        aria-label="Users"
        sx={{
          width: '100%',
          tableLayout: 'fixed',
          '& th, & td': {
            px: { xs: 0.5, sm: 1, md: 1.5 },
            py: 2,
            fontSize: { xs: '0.68rem', sm: '0.75rem', md: '0.875rem' },
            overflowWrap: 'anywhere',
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Phone</TableCell>
            <TableCell>City</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Registered</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Verification</TableCell>
            <TableCell align="center">Rating</TableCell>
            <TableCell align="center">Completed jobs</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {users.map((user) => {
            const isProvider = user.role === 'provider'

            return (
              <TableRow key={user.id} hover>
                <TableCell sx={{ fontWeight: 700 }}>
                  {user.fullName}
                </TableCell>

                <TableCell>
                  {user.email}
                </TableCell>

                <TableCell dir="ltr">
                  {user.phone}
                </TableCell>

                <TableCell>
                  {user.city}
                </TableCell>

                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={ROLE_LABELS[user.role]}
                    sx={{ maxWidth: '100%' }}
                  />
                </TableCell>

                <TableCell>
                  {formatDate(user.createdAt)}
                </TableCell>

                <TableCell>
                  <Chip
                    size="small"
                    label={user.isSuspended ? 'Suspended' : 'Active'}
                    color={user.isSuspended ? 'error' : 'success'}
                    variant={user.isSuspended ? 'filled' : 'outlined'}
                    sx={{ maxWidth: '100%' }}
                  />
                </TableCell>

                <TableCell>
                  {isProvider && user.verificationStatus ? (
                    <Chip
                      size="small"
                      label={VERIFICATION_LABELS[user.verificationStatus]}
                      color={VERIFICATION_COLORS[user.verificationStatus]}
                      variant="outlined"
                      sx={{ maxWidth: '100%' }}
                    />
                  ) : (
                    '—'
                  )}
                </TableCell>

                <TableCell align="center">
                  {isProvider && user.avgRating != null
                    ? user.avgRating.toFixed(1)
                    : '—'}
                </TableCell>

                <TableCell align="center">
                  {isProvider && user.completedJobsCount != null
                    ? user.completedJobsCount
                    : '—'}
                </TableCell>

                <TableCell align="center">
                  <Button
                    size="small"
                    variant="outlined"
                    color={user.isSuspended ? 'success' : 'error'}
                    onClick={() => onToggleSuspension(user)}
                    aria-label={`${user.isSuspended ? 'Unsuspend' : 'Suspend'} ${user.fullName}`}
                    sx={{
                      minWidth: 0,
                      fontSize: { xs: '0.6rem', sm: '0.75rem' },
                      px: 0.75,
                    }}
                  >
                    {user.isSuspended ? 'Unsuspend' : 'Suspend'}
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
