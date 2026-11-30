
import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'

import type { AdminPostItemResponse } from '../../api/types'
import { formatDate } from '../../utils/format'
import { StatusChips } from './StatusChips'

interface RequestsTableProps {
  requests: AdminPostItemResponse[]
  onOpen: (request: AdminPostItemResponse) => void
}

export function RequestsTable({ requests, onOpen }: RequestsTableProps) {
  const cellSx = {
    px: { xs: 0.75, sm: 1, md: 1.5 },
    py: { xs: 1.25, sm: 1.5, md: 1.75 },
    fontSize: { xs: '0.75rem', sm: '0.8125rem', md: '0.875rem' },
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
    minWidth: 0,
  }

  return (
    <TableContainer
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflowX: 'hidden',
        overflowY: 'hidden',
      }}
    >
      <Table
        aria-label="Service requests"
        sx={{
          width: '100%',
          minWidth: 0,
          tableLayout: 'fixed',

          '& th, & td': {
            ...cellSx,
          },

          // Category
          '& th:nth-of-type(1), & td:nth-of-type(1)': {
            width: { xs: '17%', md: '14%' },
          },

          // Client
          '& th:nth-of-type(2), & td:nth-of-type(2)': {
            width: { xs: '15%', md: '12%' },
          },

          // Provider
          '& th:nth-of-type(3), & td:nth-of-type(3)': {
            width: { xs: '14%', md: '12%' },
          },

          // City / Area
          '& th:nth-of-type(4), & td:nth-of-type(4)': {
            width: { xs: '16%', md: '13%' },
          },

          // Max price
          '& th:nth-of-type(5), & td:nth-of-type(5)': {
            width: { xs: '12%', md: '11%' },
          },

          // Offers
          '& th:nth-of-type(6), & td:nth-of-type(6)': {
            width: '7%',
            display: { xs: 'none', md: 'table-cell' },
          },

          // Status
          '& th:nth-of-type(7), & td:nth-of-type(7)': {
            width: { xs: '16%', md: '12%' },
          },

          // Created
          '& th:nth-of-type(8), & td:nth-of-type(8)': {
            width: '11%',
            display: { xs: 'none', md: 'table-cell' },
          },

          // Details
          '& th:nth-of-type(9), & td:nth-of-type(9)': {
            width: { xs: '10%', md: '8%' },
          },

          '& .MuiTableCell-root': {
            verticalAlign: 'middle',
          },

          '& .MuiChip-root': {
            maxWidth: '100%',
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Category</TableCell>
            <TableCell>Client</TableCell>
            <TableCell>Provider</TableCell>
            <TableCell>City / Area</TableCell>
            <TableCell align="right">Max price</TableCell>
            <TableCell align="center">Offers</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Created</TableCell>
            <TableCell align="center">Details</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {requests.map((request) => (
            <TableRow
              key={request.id}
              hover
              onClick={() => onOpen(request)}
              sx={{
                cursor: 'pointer',
              }}
            >
              <TableCell sx={{ fontWeight: 700 }}>
                {request.category.nameEn}

                <Box
                  component="span"
                  dir="rtl"
                  sx={{
                    display: 'block',
                    fontWeight: 400,
                    color: 'text.secondary',
                  }}
                >
                  {request.category.nameAr}
                </Box>
              </TableCell>

              <TableCell>
                {request.clientName}
              </TableCell>

              <TableCell>
                {request.assignedProviderName ?? '—'}
              </TableCell>

              <TableCell>
                {request.city}

                <Box
                  component="span"
                  sx={{
                    display: 'block',
                    color: 'text.secondary',
                  }}
                >
                  {request.area}
                </Box>
              </TableCell>

              <TableCell align="right">
                {request.maxPrice.toLocaleString('en-US')}
              </TableCell>

              <TableCell align="center">
                {request.offersCount}
              </TableCell>

              <TableCell>
                <Box
                  sx={{
                    maxWidth: '100%',
                    overflowWrap: 'anywhere',
                    '& .MuiChip-root': {
                      maxWidth: '100%',
                      height: 'auto',
                    },
                    '& .MuiChip-label': {
                      whiteSpace: 'normal',
                      display: 'block',
                      px: 1,
                      py: 0.5,
                    },
                  }}
                >
                  <StatusChips
                    status={request.status}
                    isExpired={request.isExpired}
                  />
                </Box>
              </TableCell>

              <TableCell>
                {formatDate(request.createdAt)}
              </TableCell>

              <TableCell align="center">
                <Button
                  size="small"
                  variant="outlined"
                  sx={{
                    minWidth: 0,
                    px: { xs: 0.75, sm: 1.5 },
                    fontSize: { xs: '0.7rem', sm: '0.8125rem' },
                  }}
                  onClick={(event) => {
                    event.stopPropagation()
                    onOpen(request)
                  }}
                  aria-label={`View details of ${request.category.nameEn} request by ${request.clientName}`}
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}

          {requests.length === 0 && (
            <TableRow>
              <TableCell colSpan={9} align="center">
                No requests found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
