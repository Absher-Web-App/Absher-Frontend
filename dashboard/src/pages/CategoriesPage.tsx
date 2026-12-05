import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Skeleton,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { UI_COLORS } from '../theme/brand'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { CATEGORIES_QUERY_KEY, createCategory, listCategories, updateCategory } from '../api/categoriesApi'
import { getErrorMessage, getWriteErrorMessage, isApiError, isUncertainWrite } from '../api/errors'
import type { CategoryResponse } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PageHeader } from '../components/PageHeader'
import { CategoryFormDialog } from '../features/categories/CategoryFormDialog'
import type { CategoryFormSubmit } from '../features/categories/CategoryFormDialog'


type FormState = { open: false } | { open: true; category: CategoryResponse | null }

export default function CategoriesPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<FormState>({ open: false })
  const [toggleTarget, setToggleTarget] = useState<CategoryResponse | null>(null)
  const [toggleError, setToggleError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const categoriesQuery = useQuery({ queryKey: CATEGORIES_QUERY_KEY, queryFn: listCategories })

  const saveMutation = useMutation({
    mutationFn: (submit: CategoryFormSubmit) =>
      submit.mode === 'create' ? createCategory(submit.body) : updateCategory(submit.id, submit.body),
    onSuccess: async (_saved, submit) => {
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
      setForm({ open: false })
      setNotice(submit.mode === 'create' ? 'تم إنشاء الفئة.' : 'تم تحديث الفئة.')
    },
    onError: (error) => {
      if (!isUncertainWrite(error)) return
      setForm({ open: false })
      setToggleError(getWriteErrorMessage(error))
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (category: CategoryResponse) => updateCategory(category.id, { isActive: !category.isActive }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
      setToggleTarget(null)
      setNotice(saved.isActive ? 'تم تفعيل الفئة.' : 'تم تعطيل الفئة.')
    },
    onError: (error) => {
      setToggleError(getWriteErrorMessage(error))
      setToggleTarget(null)
      // 404/409: the row is probably stale, so reload it.
      if (isUncertainWrite(error) || (isApiError(error) && (error.status === 404 || error.status === 409))) {
        void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
      }
    },
  })

  const categories = categoriesQuery.data ?? []

  const openToggle = (category: CategoryResponse) => {
    setToggleError(null)
    setToggleTarget(category)
  }

  const confirmToggle = () => {
    if (toggleTarget && !toggleMutation.isPending) toggleMutation.mutate(toggleTarget)
  }

  const activating = toggleTarget ? !toggleTarget.isActive : false

  return (
    <>
      <PageHeader
        title="فئات الخدمات"
        description="فئات الخدمات المتاحة على المنصة."
        actions={
          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={() => setForm({ open: true, category: null })}
          >
            إضافة فئة
          </Button>
        }
      />

      {toggleError ? (
        <Alert severity="error" onClose={() => setToggleError(null)} sx={{ mb: 2 }}>
          {toggleError}
        </Alert>
      ) : null}

     

      <Card>
        {categoriesQuery.isPending ? (
          <Box sx={{ p: 2 }} aria-busy="true" aria-label="جارٍ تحميل الفئات">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={44} sx={{ mb: 1.5 }} />
            ))}
          </Box>
        ) : categoriesQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void categoriesQuery.refetch()}>
                  إعادة المحاولة
                </Button>
              }
            >
              {getErrorMessage(categoriesQuery.error, 'تعذّر تحميل الفئات.')}
            </Alert>
          </Box>
        ) : categories.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h3" component="h2" gutterBottom>
              لا توجد فئات بعد
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              أضف أول فئة خدمة للبدء.
            </Typography>
            <Button variant="contained" onClick={() => setForm({ open: true, category: null })}>
              إضافة فئة
            </Button>
          </Box>
        ) : (
<TableContainer
  sx={{
    width: '100%',
    minWidth: 0,
    overflowX: 'hidden',
  }}
>
  <Table
    aria-label="فئات الخدمات"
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
          الاسم بالعربية
        </TableCell>

        <TableCell
          align="center"
          dir="ltr"
          sx={{
            
            display: { xs: 'none', md: 'table-cell' },
            width: '19%',
          }}
        >
          الاسم بالإنجليزية
        </TableCell>

        <TableCell
          sx={{
            display: { xs: 'none', sm: 'table-cell' },
            width: '17%',
          }}
        >
          المعرّف النصي
        </TableCell>

        <TableCell
          sx={{
            width: { xs: '17%', sm: '15%', md: '13%' },
          }}
        >
          الأيقونة
        </TableCell>

        <TableCell
          sx={{
            width: { xs: '23%', md: '14%' },
          }}
        >
          الحالة
        </TableCell>

        <TableCell
          align="center"
          sx={{
            width: { xs: '30%', md: '18%' },
          }}
        >
          الإجراءات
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
            <Box
              component="code"
              dir="ltr"
              sx={{ fontSize: '0.8rem' }}
            >
              {category.slug}
            </Box>
          </TableCell>

          <TableCell>
            {category.iconName}
          </TableCell>

          <TableCell>
            <Chip
              size="small"
              label={category.isActive ? 'مفعّلة' : 'معطّلة'}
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
                onClick={() => setForm({ open: true, category })}
                aria-label={`تعديل ${category.nameAr}`}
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
                تعديل
              </Button>

              <Button
                size="small"
                variant="outlined"
                color={category.isActive ? 'error' : 'success'}
                onClick={() => openToggle(category)}
                aria-label={`${category.isActive ? 'تعطيل' : 'تفعيل'} ${category.nameAr}`}
                sx={{
                  minWidth: 0,
                  px: { xs: 0.75, sm: 1 },
                  fontSize: { xs: '0.65rem', sm: '0.75rem' },
                  whiteSpace: 'nowrap',
                }}
              >
                {category.isActive ? 'تعطيل' : 'تفعيل'}
              </Button>
            </Box>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
</TableContainer>
        )}
      </Card>

      {form.open ? (
        <CategoryFormDialog
          // Remount so the form state always starts from the selected category.
          key={form.category?.id ?? 'new'}
          category={form.category}
          onClose={() => setForm({ open: false })}
          onSubmit={async (submit) => {
            await saveMutation.mutateAsync(submit)
          }}
        />
      ) : null}

      <ConfirmDialog
        open={toggleTarget !== null}
        title={activating ? 'تفعيل الفئة؟' : 'تعطيل الفئة؟'}
        message={
          toggleTarget
            ? activating
              ? `ستصبح الفئة «${toggleTarget.nameAr}» مفعّلة مجددًا ومتاحة لطلبات الخدمة الجديدة.`
              : `سيتم تعطيل الفئة «${toggleTarget.nameAr}» ولن تكون متاحة لطلبات الخدمة الجديدة.`
            : ''
        }
        confirmLabel={activating ? 'تفعيل' : 'تعطيل'}
        confirmColor={activating ? 'success' : 'error'}
        loading={toggleMutation.isPending}
        onConfirm={confirmToggle}
        onCancel={() => setToggleTarget(null)}
      />

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      </Snackbar>
    </>
  )
}
