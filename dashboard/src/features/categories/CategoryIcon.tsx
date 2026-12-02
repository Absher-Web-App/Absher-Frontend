import { createElement } from 'react'
import type { LucideProps } from 'lucide-react'
import { resolveCategoryIcon } from './categoryIcons'

interface CategoryIconProps extends Omit<LucideProps, 'ref' | 'name'> {
  /** The icon identifier stored on the category (e.g. "car-front"). Unknown or empty values fall back to a default icon. */
  name: string | null | undefined
}

/**
 * Renders a category's icon from its stored string identifier.
 * Safe for any value coming from the API: it never throws and never renders nothing.
 */
export function CategoryIcon({ name, size = 20, ...rest }: CategoryIconProps) {
  return createElement(resolveCategoryIcon(name), { size, 'aria-hidden': true, ...rest })
}