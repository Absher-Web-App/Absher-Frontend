import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../shared/lib/queryKeys'
import { getCategories } from './categories.api'

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: 5 * 60 * 1000,
  })
}
