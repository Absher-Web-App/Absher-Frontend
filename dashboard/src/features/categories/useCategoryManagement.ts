import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORIES_QUERY_KEY, createCategory, listCategories, updateCategory } from '../../api/categoriesApi'
import { getWriteErrorMessage, isApiError, isUncertainWrite } from '../../api/errors'
import type { CategoryResponse } from '../../api/types'
import type { CategoryFormSubmit } from './CategoryFormDialog'

type FormState = { open: false } | { open: true; category: CategoryResponse | null }

/**
 * Data and state behind the categories page: the list query, the create/edit and
 * enable/disable mutations, and the dialog / error / notice state they drive.
 */
export function useCategoryManagement() {
  const { t } = useTranslation()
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
      setNotice(submit.mode === 'create' ? t('categories.noticeCreated') : t('categories.noticeUpdated'))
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
      setNotice(saved.isActive ? t('categories.noticeEnabled') : t('categories.noticeDisabled'))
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

  const openToggle = (category: CategoryResponse) => {
    setToggleError(null)
    setToggleTarget(category)
  }

  const confirmToggle = () => {
    if (toggleTarget && !toggleMutation.isPending) toggleMutation.mutate(toggleTarget)
  }

  return {
    categoriesQuery,
    categories: categoriesQuery.data ?? [],
    // create / edit form
    form,
    openForm: (category: CategoryResponse | null) => setForm({ open: true, category }),
    closeForm: () => setForm({ open: false }),
    saveCategory: async (submit: CategoryFormSubmit) => {
      await saveMutation.mutateAsync(submit)
    },
    // enable / disable confirmation
    toggleTarget,
    togglePending: toggleMutation.isPending,
    openToggle,
    confirmToggle,
    cancelToggle: () => setToggleTarget(null),
    // feedback
    toggleError,
    dismissToggleError: () => setToggleError(null),
    notice,
    dismissNotice: () => setNotice(null),
  }
}