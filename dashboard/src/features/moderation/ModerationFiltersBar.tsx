import { Box, Button, Card, MenuItem, Tab, Tabs, TextField } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ADMIN_STATUSES } from './moderationFilters'
import type { ModerationFilters, StatusFilter, TypeFilter } from './moderationFilters'
import { ADMIN_STATUS_LABELS } from './moderationLabels'

interface ModerationFiltersBarProps {
  filters: ModerationFilters
  /** True when a type or status filter is applied (shows the clear button). */
  showingFilters: boolean
  onChange: (patch: Partial<ModerationFilters>) => void
  onClear: () => void
}

/** Type tabs and status select above the moderation list. */
export function ModerationFiltersBar({ filters, showingFilters, onChange, onClear }: ModerationFiltersBarProps) {
  const { t } = useTranslation()

  return (
    <Card sx={{ mb: 2.5 }}>
      <Tabs
        value={filters.type}
        onChange={(_event, value: TypeFilter) => onChange({ type: value })}
        aria-label={t('moderation.tabsAria')}
        variant="scrollable"
        sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label={t('common.all')} value="all" />
        <Tab label={t('moderation.tabNotes')} value="admin_note" />
        <Tab label={t('moderation.tabCancellations')} value="cancellation" />
      </Tabs>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, p: 2 }}>
        <TextField
          select
          label={t('common.status')}
          value={filters.status}
          onChange={(event) => onChange({ status: event.target.value as StatusFilter })}
          size="small"
          sx={{ flex: '1 1 180px', minWidth: 160, maxWidth: 240 }}
        >
          <MenuItem value="all">{t('common.allStatuses')}</MenuItem>
          {ADMIN_STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {t(ADMIN_STATUS_LABELS[status])}
            </MenuItem>
          ))}
        </TextField>
        {showingFilters ? (
          <Button color="inherit" onClick={onClear}>
            {t('common.clearFilters')}
          </Button>
        ) : null}
      </Box>
    </Card>
  )
}