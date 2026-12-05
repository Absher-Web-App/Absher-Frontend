import { useCategories } from '../categories.queries'
import { categoryDisplayName } from '../useCategoryName'
import { ContentSkeleton } from '../../../shared/ui/Skeleton'
import { useLang } from '../../../shared/i18n/i18n'

export function Categories({ asPicker = false }: { asPicker?: boolean }) {
  const { lang, tr } = useLang()
  const { data, isFetching, isPaused, refetch } = useCategories()

  if (!data) {
    if (isPaused) return <p className="alert alert--loading" role="status">{tr('بانتظار الاتصال لتحميل الفئات.', 'Waiting for a connection to load categories.')}</p>
    if (isFetching) return <ContentSkeleton label={tr('جارٍ تحميل الفئات…', 'Loading categories…')} rows={2} />
    return (
      <>
        <p className="alert alert--error" role="alert">{tr('تعذّر تحميل الفئات.', 'Could not load categories.')}</p>
        <button type="button" onClick={() => { void refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
      </>
    )
  }

  if (!data.length) return <p>{tr('لا توجد فئات متاحة.', 'No categories are available.')}</p>

  return asPicker ? (
    <label>
      {tr('الفئة', 'Category')}{' '}
      <select name="categoryId" defaultValue="" required>
        <option value="" disabled>{tr('اختر فئة', 'Select a category')}</option>
        {data.map(category => <option key={category.id} value={category.id}>{categoryDisplayName(category, lang)}</option>)}
      </select>
    </label>
  ) : (
    <ul>
      {data.map(category => <li key={category.id}>{categoryDisplayName(category, lang)}</li>)}
    </ul>
  )
}
