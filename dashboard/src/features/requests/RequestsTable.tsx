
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

import { useTranslation } from 'react-i18next'
import type { AdminPostItemResponse } from '../../api/types'
import { useLanguage } from '../../i18n/useLanguage'
import { primaryCategoryName, secondaryCategoryName } from '../../utils/categoryName'
import { formatNumber } from '../../utils/format'
import { StatusChips } from './StatusChips'

interface RequestsTableProps {
  requests: AdminPostItemResponse[]
  onOpen: (request: AdminPostItemResponse) => void
}

export function RequestsTable({ requests, onOpen }: RequestsTableProps) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const cellSx = {
    px: { xs: 1, sm: 1.5, md: 2 },
    py: { xs: 1.5, sm: 1.75, md: 2 },
    fontSize: { xs: '0.7rem', sm: '0.8rem', md: '0.875rem' },
    whiteSpace: 'normal',
    overflowWrap: 'break-word',
    wordBreak: 'normal',
    minWidth: 0,
    verticalAlign: 'middle',
  }

  return (
    <TableContainer
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflowX: 'hidden',
      }}
    >
      <Table
        aria-label={t('requests.table.aria')}
        sx={{
          width: '100%',
          tableLayout: 'fixed',

          '& th, & td': cellSx,

          // Category
          '& th:nth-of-type(1), & td:nth-of-type(1)': {
            width: { xs: '25%', md: '20%' },
          },

          // Client
          '& th:nth-of-type(2), & td:nth-of-type(2)': {
            width: { xs: '25%', md: '20%' },
          },

          // City / Area
          '& th:nth-of-type(3), & td:nth-of-type(3)': {
            display: { xs: 'none', sm: 'table-cell' },
            width: { sm: '20%', md: '18%' },
          },

          // Max price
          '& th:nth-of-type(4), & td:nth-of-type(4)': {
            display: { xs: 'none', sm: 'table-cell' },
            width: { sm: '15%', md: '14%' },
          },

          // Status
          '& th:nth-of-type(5), & td:nth-of-type(5)': {
            width: { xs: '25%', md: '16%' },
          },

          // Details
          '& th:nth-of-type(6), & td:nth-of-type(6)': {
            width: { xs: '25%', md: '12%' },
          },

          '& .MuiChip-root': {
            maxWidth: '100%',
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{t('requests.table.category')}</TableCell>
            <TableCell>{t('requests.table.client')}</TableCell>
            <TableCell>{t('requests.table.cityArea')}</TableCell>
            <TableCell align="center">{t('requests.table.maxPrice')}</TableCell>
            <TableCell>{t('requests.table.status')}</TableCell>
            <TableCell align="center">{t('requests.table.details')}</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {requests.map((request) => (
            <TableRow
              key={request.id}
              hover
              onClick={() => onOpen(request)}
              sx={{ cursor: 'pointer' }}
            >
              <TableCell sx={{ fontWeight: 700 }}>
                {primaryCategoryName(request.category, language)}

                <Box
                  component="span"
                  dir={language === 'en' ? 'rtl' : 'ltr'}
                  sx={{
                    display: 'block',
                    fontWeight: 400,
                    color: 'text.secondary',
                    textAlign: 'start',
                  }}
                >
                  {secondaryCategoryName(request.category, language)}
                </Box>
              </TableCell>

              <TableCell>
                {request.clientName}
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

              <TableCell align="center">
                {formatNumber(request.maxPrice)}
              </TableCell>

              <TableCell>
                <Box
                  sx={{
                    maxWidth: '100%',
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

              <TableCell align="center">
                <Button
                  size="small"
                  variant="outlined"
                  sx={{
                    minWidth: 0,
                    px: { xs: 0.75, sm: 1.5 },
                    fontSize: { xs: '0.7rem', sm: '0.8125rem' },
                    whiteSpace: 'nowrap',
                  }}
                  onClick={(event) => {
                    event.stopPropagation()
                    onOpen(request)
                  }}
                  aria-label={t('requests.table.viewDetailsAria', {
                    category: primaryCategoryName(request.category, language),
                    client: request.clientName,
                  })}
                >
                  {t('common.view')}
                </Button>
              </TableCell>
            </TableRow>
          ))}

          {requests.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} align="center">
                {t('requests.table.none')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
