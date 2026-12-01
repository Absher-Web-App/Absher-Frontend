import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { isApiError } from '../../api/errors'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'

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
  if (!values.nameAr.trim()) errors.nameAr = 'Arabic name is required.'
  if (!values.nameEn.trim()) errors.nameEn = 'English name is required.'
  if (!values.iconName.trim()) errors.iconName = 'Icon name is required.'
  if (!isEdit) {
    const slug = values.slug.trim()
    if (!slug) errors.slug = 'Slug is required.'
    else if (!SLUG_PATTERN.test(slug)) errors.slug = 'Use lowercase letters, numbers and hyphens only (e.g. car-wash).'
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
  const isEdit = category !== null
  const [values, setValues] = useState<FormValues>({
    nameAr: category?.nameAr ?? '',
    nameEn: category?.nameEn ?? '',
    slug: category?.slug ?? '',
    iconName: category?.iconName ?? '',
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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values, isEdit)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    if (category && Object.keys(buildUpdateBody(values, category)).length === 0) {
      setFormError('No changes to save.')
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
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const title = isEdit ? 'Edit category' : 'Add category'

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
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <DialogTitle id="category-form-title" sx={{ fontWeight: 800 }}>
            {title}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
              {formError ? <Alert severity="error">{formError}</Alert> : null}
              <TextField
                label="Name (Arabic)"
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
                label="Name (English)"
                value={values.nameEn}
                onChange={handleChange('nameEn')}
                error={Boolean(errors.nameEn)}
                helperText={errors.nameEn}
                required
                fullWidth
              />
              <TextField
                label="Slug"
                value={values.slug}
                onChange={handleChange('slug')}
                error={Boolean(errors.slug)}
                helperText={
                  errors.slug ??
                  (isEdit
                    ? 'The slug cannot be changed: the API does not accept it when updating a category.'
                    : 'Lowercase kebab-case, e.g. car-wash. It cannot be changed after creation.')
                }
                required={!isEdit}
                disabled={isEdit}
                fullWidth
              />
              <TextField
                label="Icon name"
                value={values.iconName}
                onChange={handleChange('iconName')}
                error={Boolean(errors.iconName)}
                helperText={errors.iconName}
                required
                fullWidth
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: 'wrap' }}>
            <Button onClick={onClose} disabled={submitting} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submitting}>
              {isEdit ? 'Save changes' : 'Create category'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        title={isEdit ? 'Save changes?' : 'Create category?'}
        message={
          isEdit
            ? `The changes will be applied to “${category.nameEn}” right away.`
            : `A new category “${values.nameEn.trim()}” (${values.slug.trim()}) will be created.`
        }
        confirmLabel={isEdit ? 'Save' : 'Create'}
        loading={submitting}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
