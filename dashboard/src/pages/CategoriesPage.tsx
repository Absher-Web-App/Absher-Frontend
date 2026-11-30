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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { CATEGORIES_QUERY_KEY, createCategory, listCategories, updateCategory } from '../api/categoriesApi'
import { getErrorMessage, isApiError } from '../api/errors'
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
      setNotice(submit.mode === 'create' ? 'Category created.' : 'Category updated.')
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (category: CategoryResponse) => updateCategory(category.id, { isActive: !category.isActive }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
      setToggleTarget(null)
      setNotice(saved.isActive ? 'Category activated.' : 'Category deactivated.')
    },
    onError: (error) => {
      setToggleError(getErrorMessage(error))
      setToggleTarget(null)
      // 404/409: the row is probably stale, so reload it.
      if (isApiError(error) && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })
      }
    },
  })

  const categories = categoriesQuery.data ?? []
  const hasInactive = categories.some((c) => !c.isActive)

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
        title="Service Categories"
        description="Service categories available on the platform."
        actions={
          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={() => setForm({ open: true, category: null })}
          >
            Add category
          </Button>
        }
      />

      {toggleError ? (
        <Alert severity="error" onClose={() => setToggleError(null)} sx={{ mb: 2 }}>
          {toggleError}
        </Alert>
      ) : null}

      {categoriesQuery.isSuccess && categories.length > 0 && !hasInactive ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Only active categories are shown. The API contract describes GET /categories as listing active categories
          only, so a deactivated category disappears from this list until the backend exposes inactive ones.
        </Alert>
      ) : null}

      <Card>
        {categoriesQuery.isPending ? (
          <Box sx={{ p: 2 }} aria-busy="true" aria-label="Loading categories">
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
                  Retry
                </Button>
              }
            >
              {getErrorMessage(categoriesQuery.error, 'Could not load categories.')}
            </Alert>
          </Box>
        ) : categories.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h3" component="h2" gutterBottom>
              No categories yet
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Add the first service category to get started.
            </Typography>
            <Button variant="contained" onClick={() => setForm({ open: true, category: null })}>
              Add category
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table aria-label="Service categories">
              <TableHead>
                <TableRow>
                  <TableCell>Name (Arabic)</TableCell>
                  <TableCell>Name (English)</TableCell>
                  <TableCell>Slug</TableCell>
                  <TableCell>Icon</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id} hover>
                    <TableCell dir="rtl" sx={{ textAlign: 'left', fontWeight: 700 }}>
                      {category.nameAr}
                    </TableCell>
                    <TableCell>{category.nameEn}</TableCell>
                    <TableCell>
                      <Box component="code">{category.slug}</Box>
                    </TableCell>
                    <TableCell>{category.iconName}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={category.isActive ? 'Active' : 'Inactive'}
                        color={category.isActive ? 'success' : 'default'}
                        variant={category.isActive ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Button
                        size="small"
                        color="inherit"
                        startIcon={<Pencil size={15} />}
                        onClick={() => setForm({ open: true, category })}
                        aria-label={`Edit ${category.nameEn}`}
                        sx={{ mr: 1 }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color={category.isActive ? 'error' : 'success'}
                        onClick={() => openToggle(category)}
                        aria-label={`${category.isActive ? 'Deactivate' : 'Activate'} ${category.nameEn}`}
                      >
                        {category.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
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
        title={activating ? 'Activate category?' : 'Deactivate category?'}
        message={
          toggleTarget
            ? activating
              ? `“${toggleTarget.nameEn}” will become active again and available for new service requests.`
              : `“${toggleTarget.nameEn}” will be deactivated and will no longer be available for new service requests.`
            : ''
        }
        confirmLabel={activating ? 'Activate' : 'Deactivate'}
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
