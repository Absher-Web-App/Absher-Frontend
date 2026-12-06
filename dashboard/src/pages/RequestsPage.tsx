import {
  Alert,
  Box,
  Button,
  Card,
  InputAdornment,
  MenuItem,
  Skeleton,
  TablePagination,
  TextField,
  Typography,
} from '@mui/material'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES_QUERY_KEY, listCategories } from '../api/categoriesApi'
import { getErrorMessage } from '../api/errors'
import { ADMIN_POSTS_QUERY_KEY, listAdminPosts } from '../api/requestsApi'
import type { AdminPostItemResponse } from '../api/types'
import { useLanguage } from '../i18n/useLanguage'
import { primaryCategoryName } from '../utils/categoryName'
import { PageHeader } from '../components/PageHeader'
import { RequestDetailsDrawer } from '../features/requests/RequestDetailsDrawer'
import {
  CITY_MAX_LENGTH,
  DEFAULT_FILTERS,
  LIMIT_OPTIONS,
  POST_STATUSES,
  hasActiveFilters,
  parseFilters,
  toQuery,
  toSearchParams,
} from '../features/requests/requestFilters'
import type { RequestFilters, StatusFilter } from '../features/requests/requestFilters'
import { RequestsTable } from '../features/requests/RequestsTable'
import { STATUS_LABELS } from '../features/requests/requestLabels'
import { useDocumentTitle } from '../utils/useDocumentTitle'

const CITY_DEBOUNCE_MS = 400

export default function RequestsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('requests.title'))
  const { language } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  // Typing in the city box is held in a draft and applied to the URL after a short pause.
  const [cityDraft, setCityDraft] = useState<string | null>(null)
  const [selected, setSelected] = useState<AdminPostItemResponse | null>(null)

  const updateFilters = useCallback(
    (patch: Partial<RequestFilters>) => {
      // Any filter change goes back to page 1 unless a page is given explicitly.
      setSearchParams(toSearchParams({ ...filters, page: 1, ...patch }), { replace: true })
    },
    [filters, setSearchParams],
  )

  useEffect(() => {
    if (cityDraft === null) return
    const timer = window.setTimeout(() => {
      updateFilters({ city: cityDraft.trim() })
      setCityDraft(null)
    }, CITY_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [cityDraft, updateFilters])

  const query = useMemo(() => toQuery(filters), [filters])
  const requestsQuery = useQuery({
    queryKey: [...ADMIN_POSTS_QUERY_KEY, query],
    queryFn: () => listAdminPosts(query),
    placeholderData: keepPreviousData,
  })
  const categoriesQuery = useQuery({ queryKey: CATEGORIES_QUERY_KEY, queryFn: listCategories })

  const requests = requestsQuery.data?.data ?? []
  const total = requestsQuery.data?.total ?? 0
  const categories = categoriesQuery.data ?? []

  // If the current page no longer exists (e.g. after filtering), jump to the last page.
  const lastPage = Math.max(1, Math.ceil(total / filters.limit))
  useEffect(() => {
    if (requestsQuery.isSuccess && !requestsQuery.isPlaceholderData && filters.page > lastPage) {
      updateFilters({ page: lastPage })
    }
  }, [requestsQuery.isSuccess, requestsQuery.isPlaceholderData, filters.page, lastPage, updateFilters])

  const clearFilters = () => {
    setCityDraft(null)
    setSearchParams(toSearchParams({ ...DEFAULT_FILTERS, limit: filters.limit }), { replace: true })
  }

  const showingFilters = hasActiveFilters(filters)
  const categoryKnown = categories.some((category) => category.id === filters.categoryId)

  return (
    <>
      <PageHeader title={t('requests.title')} description={t('requests.description')} />

      <Card>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, p: 2 }}>
          <TextField
            select
            label={t('common.status')}
            value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value as StatusFilter })}
            size="small"
            sx={{ flex: '1 1 160px', minWidth: 140, maxWidth: 220 }}
          >
            <MenuItem value="all">{t('common.allStatuses')}</MenuItem>
            {POST_STATUSES.map((status) => (
              <MenuItem key={status} value={status}>
                {t(STATUS_LABELS[status])}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label={t('requests.category')}
            value={filters.categoryId}
            onChange={(event) => updateFilters({ categoryId: event.target.value })}
            size="small"
            error={categoriesQuery.isError}
            helperText={categoriesQuery.isError ? t('requests.categoriesLoadFailed') : undefined}
            sx={{ flex: '1 1 200px', minWidth: 160, maxWidth: 260 }}
          >
            <MenuItem value="">{t('requests.allCategories')}</MenuItem>
            {filters.categoryId && !categoryKnown ? (
              <MenuItem value={filters.categoryId}>{t('requests.selectedCategory')}</MenuItem>
            ) : null}
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {primaryCategoryName(category, language)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label={t('requests.city')}
            placeholder={t('requests.cityPlaceholder')}
            type="search"
            value={cityDraft ?? filters.city}
            onChange={(event) => setCityDraft(event.target.value)}
            size="small"
            sx={{ flex: '1 1 200px', minWidth: 160, maxWidth: 260 }}
            slotProps={{
              htmlInput: { maxLength: CITY_MAX_LENGTH },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} aria-hidden="true" />
                  </InputAdornment>
                ),
              },
            }}
          />

          {showingFilters ? (
            <Button color="inherit" onClick={clearFilters}>
              {t('common.clearFilters')}
            </Button>
          ) : null}
        </Box>

        {requestsQuery.isPending ? (
          <Box sx={{ p: 2 }} role="status" aria-busy="true" aria-label={t('requests.loading')}>
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={46} sx={{ mb: 1.25 }} />
            ))}
          </Box>
        ) : requestsQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void requestsQuery.refetch()}>
                  {t('common.retry')}
                </Button>
              }
            >
              {getErrorMessage(requestsQuery.error, t('requests.loadFailed'))}
            </Alert>
          </Box>
        ) : requests.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h3" component="h2" gutterBottom>
              {showingFilters ? t('requests.emptyFiltered') : t('requests.empty')}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: showingFilters ? 2 : 0 }}>
              {showingFilters ? t('common.adjustFilters') : t('requests.emptyHint')}
            </Typography>
            {showingFilters ? (
              <Button variant="outlined" onClick={clearFilters}>
                {t('common.clearFilters')}
              </Button>
            ) : null}
          </Box>
        ) : (
          <Box sx={{ opacity: requestsQuery.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
            <RequestsTable requests={requests} onOpen={setSelected} />
            <TablePagination
              component="div"
              count={total}
              page={Math.min(filters.page, lastPage) - 1}
              rowsPerPage={filters.limit}
              rowsPerPageOptions={[...LIMIT_OPTIONS]}
              onPageChange={(_event, page) => updateFilters({ page: page + 1 })}
              onRowsPerPageChange={(event) => updateFilters({ limit: Number(event.target.value), page: 1 })}
            />
          </Box>
        )}
      </Card>

      <RequestDetailsDrawer request={selected} onClose={() => setSelected(null)} />
    </>
  )
}