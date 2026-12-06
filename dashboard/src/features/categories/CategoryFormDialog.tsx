import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'
import { useLanguage } from '../../i18n/useLanguage'
import { isApiError } from '../../api/errors'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { CategoryIcon } from './CategoryIcon'
import { DEFAULT_CATEGORY_ICON_ID } from './categoryIcons'
import { IconPicker } from './IconPicker'

type FieldName = 'nameAr' | 'nameEn' | 'slug' | 'iconName'
type FormValues = Record<FieldName, string>
type FieldErrors = Partial<Record<FieldName, string>>

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const FIELDS: FieldName[] = ['nameAr', 'nameEn', 'slug', 'iconName']

function isFieldName(value: string | undefined): value is FieldName {
  return FIELDS.some((f) => f === value)
}

export type CategoryFormSubmit =
  | { mode: 'create'; body: CreateCategoryRequest }
  | { mode: 'edit'; id: string; body: UpdateCategoryRequest }

interface CategoryFormDialogProps {
  /** `null` = create a new category; otherwise edit this one. */
  category: CategoryResponse | null
  onClose: () => void
  /** Resolves on success (dialog is closed by the parent). Rejects with ApiError on failure. */
  onSubmit: (submit: CategoryFormSubmit) => Promise<void>
}

function validate(values: FormValues, isEdit: boolean): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.nameAr.trim()) errors.nameAr = i18n.t('categories.form.nameArRequired')
  if (!values.nameEn.trim()) errors.nameEn = i18n.t('categories.form.nameEnRequired')
  if (!values.iconName.trim()) errors.iconName = i18n.t('categories.form.iconRequired')
  if (!isEdit) {
    const slug = values.slug.trim()
    if (!slug) errors.slug = i18n.t('categories.form.slugRequired')
    else if (!SLUG_PATTERN.test(slug)) errors.slug = i18n.t('categories.form.slugInvalid')
  }
  return errors
}

/** Only the fields that actually changed (the PATCH body must not contain `slug`). */
function buildUpdateBody(values: FormValues, original: CategoryResponse): UpdateCategoryRequest {
  const body: UpdateCategoryRequest = {}
  if (values.nameAr.trim() !== original.nameAr) body.nameAr = values.nameAr.trim()
  if (values.nameEn.trim() !== original.nameEn) body.nameEn = values.nameEn.trim()
  if (values.iconName.trim() !== original.iconName) body.iconName = values.iconName.trim()
  return body
}

export function CategoryFormDialog({ category, onClose, onSubmit }: CategoryFormDialogProps) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const isEdit = category !== null
  const [values, setValues] = useState<FormValues>({
    nameAr: category?.nameAr ?? '',
    nameEn: category?.nameEn ?? '',
    slug: category?.slug ?? '',
    // New categories start with a sensible default so the required icon is never left empty by accident.
    iconName: category?.iconName ?? DEFAULT_CATEGORY_ICON_ID,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field: FieldName) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setFormError(null)
  }

const handleIconChange: (iconId: string) => void = (iconId) => {
  setValues((prev) => ({ ...prev, iconName: iconId }))
  setErrors((prev) => ({ ...prev, iconName: undefined }))
  setFormError(null)
}

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values, isEdit)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    if (category && Object.keys(buildUpdateBody(values, category)).length === 0) {
      setFormError(t('categories.form.noChanges'))
      return
    }
    setFormError(null)
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      if (category) {
        await onSubmit({ mode: 'edit', id: category.id, body: buildUpdateBody(values, category) })
      } else {
        await onSubmit({
          mode: 'create',
          body: {
            nameAr: values.nameAr.trim(),
            nameEn: values.nameEn.trim(),
            slug: values.slug.trim(),
            iconName: values.iconName.trim(),
          },
        })
      }
    } catch (error) {
      setConfirmOpen(false)
      if (isApiError(error)) {
        const mapped: FieldErrors = {}
        for (const detail of error.details) {
          if (isFieldName(detail.field) && detail.message) mapped[detail.field] = detail.message
        }
        if (error.status === 409 && !isEdit) mapped.slug = error.message
        setErrors(mapped)
        if (Object.keys(mapped).length === 0) setFormError(error.message)
      } else {
        setFormError(t('errors.unexpected'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const title = isEdit ? t('categories.form.editTitle') : t('categories.form.addTitle')
  const subtitle = isEdit ? t('categories.form.editSubtitle') : t('categories.form.addSubtitle')

  return (
    <>
      <Dialog
        open
        onClose={submitting ? undefined : onClose}
        fullWidth
        maxWidth="sm"
        aria-labelledby="category-form-title"
        slotProps={{ paper: { sx: { borderRadius: 3, m: 2, width: 'calc(100% - 32px)' } } }}
      >
        <Box
          component="form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 }}
        >
          <DialogTitle
            id="category-form-title"
            component="div"
            sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 3, pt: 3, pb: 2 }}
          >
            <Box
              sx={(theme) => ({
                width: 44,
                height: 44,
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 2,
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: theme.palette.primary.main,
              })}
            >
              <CategoryIcon name={values.iconName} size={24} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 800, lineHeight: 1.3 }}>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            </Box>
          </DialogTitle>

          <DialogContent dividers sx={{ px: 3, py: 2.5 }}>
            <Box sx={{ display: 'grid', gap: 3 }}>
              {formError ? <Alert severity="error">{formError}</Alert> : null}

              <Box component="section" sx={{ display: 'grid', gap: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }} color="primary">
                  {t('categories.form.details')}
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                    alignItems: 'start',
                  }}
                >
                  <TextField
                    label={t('categories.form.nameAr')}
                    value={values.nameAr}
                    onChange={handleChange('nameAr')}
                    error={Boolean(errors.nameAr)}
                    helperText={errors.nameAr}
                    required
                    autoFocus
                    fullWidth
                    slotProps={{ htmlInput: { dir: 'rtl' } }}
                  />
                  <TextField
                    label={t('categories.form.nameEn')}
                    value={values.nameEn}
                    onChange={handleChange('nameEn')}
                    error={Boolean(errors.nameEn)}
                    helperText={errors.nameEn}
                    required
                    fullWidth
                    slotProps={{ htmlInput: { dir: 'ltr', style: { textAlign: 'left' } } }}
                  />
                </Box>
                <TextField
                  label={t('categories.form.slug')}
                  value={values.slug}
                  onChange={handleChange('slug')}
                  error={Boolean(errors.slug)}
                  helperText={
                    errors.slug ??
                    (isEdit ? t('categories.form.slugEditHelp') : t('categories.form.slugHelp'))
                  }
                  required={!isEdit}
                  disabled={isEdit}
                  fullWidth
                  slotProps={{ htmlInput: { dir: 'ltr', style: { textAlign: 'left' } } }}
                />
              </Box>

              <Box component="section" sx={{ display: 'grid', gap: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }} color="primary">
                  {t('categories.form.icon')}
                </Typography>
                <IconPicker value={values.iconName} onChange={handleIconChange} error={errors.iconName} />
              </Box>
            </Box>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: 'wrap' }}>
            <Button onClick={onClose} disabled={submitting} color="inherit">
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={submitting}>
              {isEdit ? t('categories.form.saveChanges') : t('categories.form.create')}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        title={isEdit ? t('categories.form.confirmEditTitle') : t('categories.form.confirmCreateTitle')}
        message={
          isEdit
            ? t('categories.form.confirmEditBody', {
              name: language === 'en' ? category.nameEn || category.nameAr : category.nameAr,
            })
            : t('categories.form.confirmCreateBody', {
              name: (language === 'en' ? values.nameEn.trim() : values.nameAr.trim()) || values.nameAr.trim() || values.nameEn.trim(),
              slug: values.slug.trim(),
            })
        }
        confirmLabel={isEdit ? t('categories.form.confirmSave') : t('categories.form.confirmCreate')}
        loading={submitting}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}