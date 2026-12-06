import { Box, Button, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material'
import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CategoryResponse } from '../../api/types'
import { useLanguage } from '../../i18n/useLanguage'
import { UI_COLORS } from '../../theme/brand'
import { primaryCategoryName } from '../../utils/categoryName'

interface CategoriesTableProps {
  categories: CategoryResponse[]
  onEdit: (category: CategoryResponse) => void
  onToggle: (category: CategoryResponse) => void
}

export function CategoriesTable({ categories, onEdit, onToggle }: CategoriesTableProps) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const displayName = (category: CategoryResponse) => primaryCategoryName(category, language)

  return (
    <TableContainer
      sx={{
        width: '100%',
        minWidth: 0,
        overflowX: 'hidden',
      }}
    >
      <Table
        aria-label={t('categories.table.aria')}
        sx={{
          width: '100%',
          tableLayout: 'fixed',

          '& th, & td': {
            px: { xs: 1, sm: 1.5, md: 2 },
            py: 2,
            fontSize: { xs: '0.7rem', sm: '0.8125rem', md: '0.875rem' },
            whiteSpace: 'normal',
            overflowWrap: 'anywhere',
            verticalAlign: 'middle',
          },

          '& th': {
            fontWeight: 700,
            lineHeight: 1.5,
            color: 'text.secondary',
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: { xs: '30%', md: '19%' } }}>
              {t('categories.table.nameAr')}
            </TableCell>

            <TableCell
              align="center"
              dir="ltr"
              sx={{
                display: { xs: 'none', md: 'table-cell' },
                width: '19%',
              }}
            >
              {t('categories.table.nameEn')}
            </TableCell>

            <TableCell
              sx={{
                display: { xs: 'none', sm: 'table-cell' },
                width: '17%',
              }}
            >
              {t('categories.table.slug')}
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '17%', sm: '15%', md: '13%' },
              }}
            >
              {t('categories.table.icon')}
            </TableCell>

            <TableCell
              sx={{
                width: { xs: '23%', md: '14%' },
              }}
            >
              {t('categories.table.status')}
            </TableCell>

            <TableCell
              align="center"
              sx={{
                width: { xs: '30%', md: '18%' },
              }}
            >
              {t('categories.table.actions')}
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {categories.map((category) => (
            <TableRow key={category.id} hover>
              <TableCell dir="rtl" sx={{ fontWeight: 700 }}>
                {category.nameAr}
              </TableCell>

              <TableCell
                align="center"
                dir="ltr"
                sx={{
                  display: { xs: 'none', md: 'table-cell' },
                  textAlign: 'center',
                }}
              >
                {category.nameEn}
              </TableCell>

              <TableCell
                sx={{
                  display: { xs: 'none', sm: 'table-cell' },
                }}
              >
                <Box component="code" dir="ltr" sx={{ fontSize: '0.8rem' }}>
                  {category.slug}
                </Box>
              </TableCell>

              <TableCell>{category.iconName}</TableCell>

              <TableCell>
                <Chip
                  size="small"
                  label={category.isActive ? t('categories.table.enabled') : t('categories.table.disabled')}
                  color={category.isActive ? 'success' : 'default'}
                  variant={category.isActive ? 'filled' : 'outlined'}
                  sx={{
                    maxWidth: '100%',
                    '& .MuiChip-label': {
                      px: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    },
                  }}
                />
              </TableCell>

              <TableCell align="center">
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.75,
                  }}
                >
                  <Button
                    size="small"
                    color="inherit"
                    startIcon={<Pencil size={14} />}
                    onClick={() => onEdit(category)}
                    aria-label={t('categories.table.editAria', { name: displayName(category) })}
                    sx={{
                      minWidth: 0,
                      px: { xs: 0.75, sm: 1.25 },
                      fontSize: { xs: '0.65rem', sm: '0.75rem' },
                      whiteSpace: 'nowrap',
                      bgcolor: UI_COLORS.softAccent,
                      color: UI_COLORS.primary,
                      '&:hover': {
                        bgcolor: UI_COLORS.badge,
                      },
                    }}
                  >
                    {t('categories.table.edit')}
                  </Button>

                  <Button
                    size="small"
                    variant="outlined"
                    color={category.isActive ? 'error' : 'success'}
                    onClick={() => onToggle(category)}
                    aria-label={
                      category.isActive
                        ? t('categories.table.disableAria', { name: displayName(category) })
                        : t('categories.table.enableAria', { name: displayName(category) })
                    }
                    sx={{
                      minWidth: 0,
                      px: { xs: 0.75, sm: 1 },
                      fontSize: { xs: '0.65rem', sm: '0.75rem' },
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {category.isActive ? t('categories.table.disable') : t('categories.table.enable')}
                  </Button>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}