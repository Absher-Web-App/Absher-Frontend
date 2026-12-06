import { useTranslation } from 'react-i18next'
import type { CategoryResponse } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useLanguage } from '../../i18n/useLanguage'
import { primaryCategoryName } from '../../utils/categoryName'

interface CategoryToggleDialogProps {
  /** The category to enable/disable; null keeps the dialog closed. */
  target: CategoryResponse | null
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation for enabling / disabling a category, built on the shared ConfirmDialog. */
export function CategoryToggleDialog({ target, loading, onConfirm, onCancel }: CategoryToggleDialogProps) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const activating = target ? !target.isActive : false

  return (
    <ConfirmDialog
      open={target !== null}
      title={activating ? t('categories.toggle.enableTitle') : t('categories.toggle.disableTitle')}
      message={
        target
          ? t(activating ? 'categories.toggle.enableBody' : 'categories.toggle.disableBody', {
              name: primaryCategoryName(target, language),
            })
          : ''
      }
      confirmLabel={activating ? t('categories.toggle.enableConfirm') : t('categories.toggle.disableConfirm')}
      confirmColor={activating ? 'success' : 'error'}
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}