import type { Category } from '../features/categories/categories.api'

// Absher-Backend 01b6fdd, apps/core/src/database/seed.ts.
const seed = [
  ['غسيل سيارة', 'Car Wash', 'car-wash', 'car'],
  ['تسوق', 'Shopping', 'shopping', 'shopping-cart'],
  ['توصيل', 'Delivery', 'delivery', 'package'],
  ['استلام', 'Pickup', 'pickup', 'package-check'],
  ['انتظار', 'Waiting', 'waiting', 'clock'],
]

export const mockCategories: Category[] = seed.map(([nameAr, nameEn, slug, iconName], index) => ({
  id: `11111111-1111-4111-8111-11111111110${index + 1}`,
  nameAr,
  nameEn,
  slug,
  iconName,
  isActive: true,
}))
