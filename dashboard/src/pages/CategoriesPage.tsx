import { Alert, Box, Button, Card, Skeleton, Snackbar, Typography } from '@mui/material'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getErrorMessage } from '../api/errors'
import { PageHeader } from '../components/PageHeader'
import { CategoriesTable } from '../features/categories/CategoriesTable'
import { CategoryFormDialog } from '../features/categories/CategoryFormDialog'
import { CategoryToggleDialog } from '../features/categories/CategoryToggleDialog'
import { useCategoryManagement } from '../features/categories/useCategoryManagement'
import { useDocumentTitle } from '../utils/useDocumentTitle'

export default function CategoriesPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('categories.title'))
  const {
    categoriesQuery,
    categories,
    form,
    openForm,
    closeForm,
    saveCategory,
    toggleTarget,
    togglePending,
    openToggle,
    confirmToggle,
    cancelToggle,
    toggleError,
    dismissToggleError,
    notice,
    dismissNotice,
  } = useCategoryManagement()

  return (
    <>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.description')}
        actions={
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => openForm(null)}>
            {t('categories.add')}
          </Button>
        }
      />

      {toggleError ? (
        <Alert severity="error" onClose={dismissToggleError} sx={{ mb: 2 }}>
          {toggleError}
        </Alert>
      ) : null}

      <Card>
        {categoriesQuery.isPending ? (
          <Box sx={{ p: 2 }} aria-busy="true" aria-label={t('categories.loading')}>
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
                  {t('common.retry')}
                </Button>
              }
            >
              {getErrorMessage(categoriesQuery.error, t('categories.loadFailed'))}
            </Alert>
          </Box>
        ) : categories.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h3" component="h2" gutterBottom>
              {t('categories.empty')}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {t('categories.emptyHint')}
            </Typography>
            <Button variant="contained" onClick={() => openForm(null)}>
              {t('categories.add')}
            </Button>
          </Box>
        ) : (
          <CategoriesTable categories={categories} onEdit={openForm} onToggle={openToggle} />
        )}
      </Card>

      {form.open ? (
        <CategoryFormDialog
          // Remount so the form state always starts from the selected category.
          key={form.category?.id ?? 'new'}
          category={form.category}
          onClose={closeForm}
          onSubmit={saveCategory}
        />
      ) : null}

      <CategoryToggleDialog
        target={toggleTarget}
        loading={togglePending}
        onConfirm={confirmToggle}
        onCancel={cancelToggle}
      />

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={dismissNotice}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={dismissNotice}>
          {notice}
        </Alert>
      </Snackbar>
    </>
  )
}