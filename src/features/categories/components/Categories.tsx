import { useCategories } from '../categories.queries'
import { ContentSkeleton } from '../../../shared/ui/Skeleton'

export function Categories({ asPicker = false }: { asPicker?: boolean }) {
  const { data, isFetching, isPaused, refetch } = useCategories()

  if (!data) {
    if (isPaused) return <p className="alert alert--loading" role="status">Waiting for a connection to load categories.</p>
    if (isFetching) return <ContentSkeleton label="Loading categories…" rows={2} />
    return (
      <>
        <p className="alert alert--error" role="alert">Could not load categories.</p>
        <button type="button" onClick={() => { void refetch() }}>Try again</button>
      </>
    )
  }

  if (!data.length) return <p>No categories are available.</p>

  return asPicker ? (
    <label>
      Category{' '}
      <select name="categoryId" defaultValue="" required>
        <option value="" disabled>Select a category</option>
        {data.map(category => <option key={category.id} value={category.id}>{category.nameEn}</option>)}
      </select>
    </label>
  ) : (
    <ul>
      {data.map(category => <li key={category.id}>{category.nameEn}</li>)}
    </ul>
  )
}
