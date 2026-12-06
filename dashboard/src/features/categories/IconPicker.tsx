import {
  Alert,
  Box,
  ButtonBase,
  FormHelperText,
  IconButton,
  InputAdornment,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Check, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useLanguage } from '../../i18n/useLanguage'
import { findCategoryIcon, searchCategoryIcons } from './categoryIcons'

interface IconPickerProps {
  /** The stored icon identifier (may be empty or a legacy value not in the registry). */
  value: string
  onChange: (iconId: string) => void
  error?: string
}

export function IconPicker({ value, onChange, error }: IconPickerProps) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchCategoryIcons(query), [query])
  const selected = findCategoryIcon(value)
  const hasUnknownValue = value.trim() !== '' && !selected

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {hasUnknownValue ? (
        <Alert severity="info" sx={{ alignItems: 'center' }}>
          <Trans i18nKey="categories.iconPicker.unknown" values={{ value }} components={{ ltr: <span dir="ltr" /> }} />
        </Alert>
      ) : null}

      {/* Search */}
      <TextField
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('categories.iconPicker.searchPlaceholder')}
        size="small"
        fullWidth
        slotProps={{
          htmlInput: { 'aria-label': t('categories.iconPicker.searchAria') },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search size={18} aria-hidden />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconButton size="small" aria-label={t('categories.iconPicker.clearSearch')} onClick={() => setQuery('')} edge="end">
                  <X size={16} aria-hidden />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
      />

      {/* Icon grid */}
      {results.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
          {t('categories.iconPicker.noResults')}
        </Typography>
      ) : (
        <Box
          role="radiogroup"
          aria-label={t('categories.iconPicker.groupAria')}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(auto-fill, minmax(72px, 1fr))', sm: 'repeat(auto-fill, minmax(84px, 1fr))' },
            gap: 1,
            maxHeight: 240,
            overflowY: 'auto',
            p: 0.5,
          }}
        >
          {results.map((item) => {
            const isSelected = selected?.id === item.id
            const { Icon } = item
            const label = language === 'en' ? item.labelEn : item.labelAr
            return (
              <Tooltip key={item.id} title={label} arrow enterDelay={400}>
                <ButtonBase
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={label}
                  onClick={() => onChange(item.id)}
                  sx={(theme) => ({
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.5,
                    px: 0.5,
                    py: 1.25,
                    minHeight: 76,
                    borderRadius: 2,
                    border: `1.5px solid ${isSelected ? theme.palette.primary.main : theme.palette.divider}`,
                    bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.08) : theme.palette.background.paper,
                    color: isSelected ? theme.palette.primary.main : theme.palette.text.secondary,
                    transition: theme.transitions.create(['background-color', 'border-color', 'color'], {
                      duration: theme.transitions.duration.shortest,
                    }),
                    '&:hover': {
                      borderColor: theme.palette.primary.main,
                      bgcolor: alpha(theme.palette.primary.main, 0.05),
                      color: theme.palette.primary.main,
                    },
                    '&.Mui-focusVisible': {
                      outline: `2px solid ${theme.palette.primary.main}`,
                      outlineOffset: 2,
                    },
                  })}
                >
                  <Icon size={24} aria-hidden />
                  <Typography
                    variant="caption"
                    sx={{
                      maxWidth: '100%',
                      lineHeight: 1.3,
                      fontWeight: isSelected ? 700 : 500,
                      textAlign: 'center',
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {label}
                  </Typography>
                  {isSelected ? (
                    <Box
                      sx={(theme) => ({
                        position: 'absolute',
                        top: 4,
                        insetInlineEnd: 4,
                        width: 16,
                        height: 16,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: '50%',
                        bgcolor: theme.palette.success.main,
                        color: theme.palette.success.contrastText,
                      })}
                    >
                      <Check size={11} strokeWidth={3} aria-hidden />
                    </Box>
                  ) : null}
                </ButtonBase>
              </Tooltip>
            )
          })}
        </Box>
      )}

      {error ? <FormHelperText error>{error}</FormHelperText> : null}
    </Box>
  )
}