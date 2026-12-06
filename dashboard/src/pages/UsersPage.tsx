import {
  Alert,
  Box,
  Button,
  Card,
  InputAdornment,
  MenuItem,
  Skeleton,
  Snackbar,
  Tab,
  Tabs,
  TablePagination,
  TextField,
  Typography,
} from '@mui/material'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { getErrorMessage, getWriteErrorMessage, isApiError, isUncertainWrite } from '../api/errors'
import type { AdminUserItemResponse } from '../api/types'
import { ADMIN_MODERATION_QUERY_KEY } from '../api/moderationApi'
import { ADMIN_OVERVIEW_QUERY_KEY } from '../api/overviewApi'
import { ADMIN_USERS_QUERY_KEY, listAdminUsers, setUserSuspension } from '../api/usersApi'
import { PageHeader } from '../components/PageHeader'
import { SuspensionConfirm } from '../features/users/SuspensionConfirm'
import { UsersTable } from '../features/users/UsersTable'
import {
  DEFAULT_FILTERS,
  LIMIT_OPTIONS,
  SEARCH_MAX_LENGTH,
  hasActiveFilters,
  parseFilters,
  toQuery,
  toSearchParams,
} from '../features/users/userFilters'
import type { RoleFilter, StatusFilter, UserFilters } from '../features/users/userFilters'
import { useDocumentTitle } from '../utils/useDocumentTitle'

const SEARCH_DEBOUNCE_MS = 400

interface SuspensionVariables {
  user: AdminUserItemResponse
  reason: string
}

export default function UsersPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('users.title'))
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  // Typing is held in a draft and applied to the URL after a short pause.
  const [searchDraft, setSearchDraft] = useState<string | null>(null)
  const [target, setTarget] = useState<AdminUserItemResponse | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const updateFilters = useCallback(
    (patch: Partial<UserFilters>) => {
      // Any filter change goes back to page 1 unless a page is given explicitly.
      setSearchParams(toSearchParams({ ...filters, page: 1, ...patch }), { replace: true })
    },
    [filters, setSearchParams],
  )

  useEffect(() => {
    if (searchDraft === null) return
    const timer = window.setTimeout(() => {
      updateFilters({ search: searchDraft.trim() })
      setSearchDraft(null)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchDraft, updateFilters])

  const query = useMemo(() => toQuery(filters), [filters])
  const usersQuery = useQuery({
    queryKey: [...ADMIN_USERS_QUERY_KEY, query],
    queryFn: () => listAdminUsers(query),
    placeholderData: keepPreviousData,
  })

  const users = usersQuery.data?.data ?? []
  const total = usersQuery.data?.total ?? 0

  // If the current page no longer exists (e.g. after filtering), jump to the last page.
  const lastPage = Math.max(1, Math.ceil(total / filters.limit))
  useEffect(() => {
    if (usersQuery.isSuccess && !usersQuery.isPlaceholderData && filters.page > lastPage) {
      updateFilters({ page: lastPage })
    }
  }, [usersQuery.isSuccess, usersQuery.isPlaceholderData, filters.page, lastPage, updateFilters])

  const refreshSuspensionData = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ADMIN_USERS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ADMIN_MODERATION_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ADMIN_OVERVIEW_QUERY_KEY }),
  ])

  const suspensionMutation = useMutation({
    mutationFn: ({ user, reason }: SuspensionVariables) =>
      setUserSuspension(user.id, { isSuspended: !user.isSuspended, ...(reason ? { reason } : {}) }),
    onSuccess: async (_saved, { user }) => {
      await refreshSuspensionData()
      setTarget(null)
      setNotice(
        user.isSuspended
          ? t('users.noticeUnsuspended', { name: user.fullName })
          : t('users.noticeSuspended', { name: user.fullName }),
      )
    },
    onError: (error) => {
      // 403 (e.g. targeting your own account) and every other error end up here.
      setActionError(getWriteErrorMessage(error))
      setTarget(null)
      if (isUncertainWrite(error) || (isApiError(error) && error.status === 404)) {
        void refreshSuspensionData()
      }
    },
  })

  const openSuspension = (user: AdminUserItemResponse) => {
    setActionError(null)
    setTarget(user)
  }

  const confirmSuspension = (reason: string) => {
    if (target && !suspensionMutation.isPending) suspensionMutation.mutate({ user: target, reason })
  }

  const clearFilters = () => {
    setSearchDraft(null)
    setSearchParams(toSearchParams({ ...DEFAULT_FILTERS, limit: filters.limit }), { replace: true })
  }

  const showingFilters = hasActiveFilters(filters)

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.description')} />

      {actionError ? (
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      ) : null}

      <Card>
        <Tabs
          value={filters.role}
          onChange={(_event, value: RoleFilter) => updateFilters({ role: value })}
          aria-label={t('users.tabsAria')}
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label={t('common.all')} value="all" />
          <Tab label={t('users.tabClients')} value="client" />
          <Tab label={t('users.tabProviders')} value="provider" />
        </Tabs>

        <Box sx={{ display: 'grid', flexWrap: 'wrap', gap: 2, p: 2 }}>
          <TextField
            label={t('common.search')}
            placeholder={t('users.searchPlaceholder')}
            type="search"
            value={searchDraft ?? filters.search}
            onChange={(event) => setSearchDraft(event.target.value)}
            size="small"
            sx={{ flex: '1 1 260px', minWidth: 0 }}
            slotProps={{
              htmlInput: { maxLength: SEARCH_MAX_LENGTH },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} aria-hidden="true" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            label={t('common.status')}
            value={filters.status}
            onChange={(event) => updateFilters({ status: event.target.value as StatusFilter })}
            size="small"
            sx={{ flex: '0 1 180px', minWidth: 140 }}
          >
            <MenuItem value="all">{t('common.all')}</MenuItem>
            <MenuItem value="active">{t('common.active')}</MenuItem>
            <MenuItem value="suspended">{t('common.suspended')}</MenuItem>
          </TextField>
        </Box>

        {usersQuery.isPending ? (
          <Box sx={{ p: 2 }} role="status" aria-busy="true" aria-label={t('users.loading')}>
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={46} sx={{ mb: 1.25 }} />
            ))}
          </Box>
        ) : usersQuery.isError ? (
          <Box sx={{ p: 3 }}>
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void usersQuery.refetch()}>
                  {t('common.retry')}
                </Button>
              }
            >
              {getErrorMessage(usersQuery.error, t('users.loadFailed'))}
            </Alert>
          </Box>
        ) : users.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <Typography variant="h3" component="h2" gutterBottom>
              {showingFilters ? t('users.emptyFiltered') : t('users.empty')}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: showingFilters ? 2 : 0 }}>
              {showingFilters ? t('common.adjustFilters') : t('users.emptyHint')}
            </Typography>
            {showingFilters ? (
              <Button variant="outlined" onClick={clearFilters}>
                {t('common.clearFilters')}
              </Button>
            ) : null}
          </Box>
        ) : (
          <Box sx={{ opacity: usersQuery.isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
            <UsersTable users={users} onToggleSuspension={openSuspension} />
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

      <SuspensionConfirm
        key={target?.id ?? 'none'}
        user={target}
        loading={suspensionMutation.isPending}
        onConfirm={confirmSuspension}
        onCancel={() => setTarget(null)}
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