import {
  AirVent,
  Baby,
  Bath,
  BatteryCharging,
  Bed,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Camera,
  Car,
  CarFront,
  ChefHat,
  Construction,
  Dog,
  Drill,
  Droplets,
  Dumbbell,
  Fan,
  Flame,
  Flower2,
  Fuel,
  Gift,
  GraduationCap,
  Hammer,
  HardHat,
  HeartPulse,
  Home,
  Key,
  Laptop,
  LayoutGrid,
  Lightbulb,
  Lock,
  MapPin,
  Monitor,
  Music,
  Package,
  PaintBucket,
  PaintRoller,
  PartyPopper,
  PawPrint,
  Plane,
  Plug,
  Recycle,
  Refrigerator,
  Ruler,
  Scissors,
  Settings,
  Shield,
  ShoppingBag,
  Shirt,
  ShowerHead,
  Shovel,
  Siren,
  Smartphone,
  Snowflake,
  Sofa,
  Sparkles,
  SprayCan,
  Stethoscope,
  Sun,
  Thermometer,
  Brush,
  Trash2,
  Trees,
  Truck,
  Utensils,
  Wallet,
  WashingMachine,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * Registry of icons an administrator can assign to a service category.
 *
 * The API stores only the string `id` (kebab-case, e.g. "car-front"). The React
 * component is resolved from this registry at render time, so unknown or legacy
 * values can never crash the UI (see `resolveCategoryIcon`).
 */
export interface CategoryIconEntry {
  id: string
  labelAr: string
  /** Extra search terms (Arabic and English). */
  keywords: readonly string[]
  Icon: LucideIcon
}

function entry(id: string, labelAr: string, Icon: LucideIcon, keywords: readonly string[] = []): CategoryIconEntry {
  return { id, labelAr, Icon, keywords }
}

export const DEFAULT_CATEGORY_ICON_ID = 'layout-grid'

export const CATEGORY_ICONS: readonly CategoryIconEntry[] = [
  // Cars & transport
  entry('car', 'سيارات', Car, ['car', 'سيارة', 'مركبة', 'غسيل سيارات', 'car wash']),
  entry('car-front', 'مركبات', CarFront, ['vehicle', 'سيارة', 'ميكانيك']),
  entry('fuel', 'وقود', Fuel, ['fuel', 'بنزين', 'محطة']),
  entry('battery-charging', 'بطارية وشحن', BatteryCharging, ['battery', 'بطارية', 'شحن']),
  entry('truck', 'نقل وشحن', Truck, ['truck', 'نقل', 'شحن', 'عفش', 'moving']),
  entry('bus', 'مواصلات', Bus, ['bus', 'حافلة', 'باص', 'نقل']),
  entry('bike', 'دراجات', Bike, ['bike', 'دراجة', 'توصيل']),
  entry('siren', 'طوارئ وسحب', Siren, ['emergency', 'طوارئ', 'سحب', 'إسعاف']),
  entry('plane', 'سفر', Plane, ['travel', 'طيران', 'رحلات']),
  entry('map-pin', 'مواقع وخرائط', MapPin, ['location', 'موقع', 'خريطة']),

  // Cleaning
  entry('sparkles', 'تنظيف', Sparkles, ['cleaning', 'نظافة', 'تلميع']),
  entry('spray-can', 'مواد تنظيف', SprayCan, ['spray', 'تعقيم', 'مبيدات', 'مكافحة حشرات']),
  entry('brush', 'تلميع وتنظيف', Brush, ['brush', 'فرشاة', 'جلي']),
  entry('washing-machine', 'غسيل ملابس', WashingMachine, ['laundry', 'مغسلة', 'غسالة']),
  entry('shirt', 'ملابس وكوي', Shirt, ['clothes', 'كوي', 'خياطة']),
  entry('trash', 'جمع النفايات', Trash2, ['trash', 'قمامة', 'نفايات']),
  entry('recycle', 'إعادة تدوير', Recycle, ['recycle', 'تدوير']),

  // Plumbing
  entry('droplets', 'سباكة', Droplets, ['plumbing', 'مياه', 'ماء', 'تسريب']),
  entry('bath', 'حمامات', Bath, ['bathroom', 'حمام', 'سباك']),
  entry('shower-head', 'دش وتمديدات', ShowerHead, ['shower', 'دش', 'تمديدات صحية']),

  // Electrical
  entry('zap', 'كهرباء', Zap, ['electric', 'electrical', 'كهربائي', 'طاقة']),
  entry('plug', 'مقابس وتمديدات', Plug, ['plug', 'مقبس', 'تمديدات كهربائية']),
  entry('lightbulb', 'إنارة', Lightbulb, ['light', 'lamp', 'إضاءة', 'مصباح']),
  entry('sun', 'طاقة شمسية', Sun, ['solar', 'شمس', 'ألواح']),

  // Maintenance & tools
  entry('wrench', 'صيانة', Wrench, ['maintenance', 'repair', 'إصلاح', 'تصليح', 'مفتاح']),
  entry('hammer', 'نجارة', Hammer, ['carpentry', 'مطرقة', 'خشب', 'حداد']),
  entry('drill', 'حفر وتركيب', Drill, ['drill', 'تركيب', 'مثقاب', 'تعليق']),
  entry('settings', 'ضبط وإصلاح', Settings, ['settings', 'gear', 'ترس', 'إعدادات']),
  entry('hard-hat', 'مقاولات', HardHat, ['contractor', 'بناء', 'عمال']),
  entry('construction', 'أعمال إنشائية', Construction, ['construction', 'ترميم', 'إنشاءات']),
  entry('ruler', 'قياس وتصميم', Ruler, ['measure', 'مسطرة', 'هندسة', 'ديكور']),
  entry('paint-roller', 'دهان', PaintRoller, ['paint', 'دهانات', 'صباغة']),
  entry('paint-bucket', 'طلاء', PaintBucket, ['paint', 'بوية', 'ديكور']),
  entry('shovel', 'حفر وأعمال أرضية', Shovel, ['shovel', 'جاروف', 'حفريات']),

  // Home services
  entry('home', 'خدمات منزلية', Home, ['house', 'home', 'منزل', 'بيت']),
  entry('sofa', 'أثاث', Sofa, ['furniture', 'كنب', 'تنجيد']),
  entry('bed', 'غرف نوم', Bed, ['bed', 'سرير', 'فراش']),
  entry('refrigerator', 'أجهزة منزلية', Refrigerator, ['appliances', 'ثلاجة', 'أجهزة']),
  entry('air-vent', 'تكييف', AirVent, ['ac', 'air conditioning', 'مكيف', 'تهوية']),
  entry('fan', 'مراوح وتهوية', Fan, ['fan', 'مروحة']),
  entry('snowflake', 'تبريد', Snowflake, ['cooling', 'ثلج', 'برودة']),
  entry('flame', 'تدفئة وغاز', Flame, ['heating', 'gas', 'غاز', 'سخان']),
  entry('thermometer', 'حرارة', Thermometer, ['temperature', 'درجة الحرارة']),
  entry('key', 'مفاتيح وأقفال', Key, ['key', 'locksmith', 'قفل', 'مفتاح']),
  entry('lock', 'أمان', Lock, ['lock', 'security', 'حماية', 'قفل']),
  entry('shield', 'حماية وأمن', Shield, ['shield', 'security', 'تأمين', 'حراسة']),
  entry('wifi', 'إنترنت وشبكات', Wifi, ['wifi', 'internet', 'شبكة', 'راوتر']),

  // Outdoor
  entry('flower', 'حدائق', Flower2, ['garden', 'gardening', 'زراعة', 'ورد']),
  entry('trees', 'تشجير وتنسيق', Trees, ['trees', 'شجر', 'تنسيق حدائق']),

  // Personal & lifestyle
  entry('utensils', 'طعام', Utensils, ['food', 'مطعم', 'وجبات']),
  entry('chef-hat', 'طبخ', ChefHat, ['cooking', 'طباخ', 'مطبخ']),
  entry('scissors', 'حلاقة وتجميل', Scissors, ['beauty', 'salon', 'حلاق', 'صالون']),
  entry('baby', 'رعاية أطفال', Baby, ['child', 'طفل', 'مربية']),
  entry('dog', 'حيوانات أليفة', Dog, ['pet', 'كلب', 'بيطري']),
  entry('paw-print', 'عناية بالحيوانات', PawPrint, ['pets', 'قطط']),
  entry('graduation-cap', 'تعليم', GraduationCap, ['education', 'تدريس', 'دروس خصوصية']),
  entry('book-open', 'دورات ودروس', BookOpen, ['book', 'courses', 'كتاب']),
  entry('stethoscope', 'رعاية صحية', Stethoscope, ['health', 'طبيب', 'طبي', 'تمريض']),
  entry('heart-pulse', 'صحة', HeartPulse, ['health', 'نبض', 'علاج']),
  entry('dumbbell', 'رياضة', Dumbbell, ['sport', 'gym', 'لياقة', 'مدرب']),
  entry('gift', 'هدايا', Gift, ['gift', 'هدية']),
  entry('party-popper', 'مناسبات', PartyPopper, ['events', 'party', 'حفلات', 'تنظيم']),
  entry('music', 'موسيقى وترفيه', Music, ['music', 'ترفيه', 'دي جي']),
  entry('camera', 'تصوير', Camera, ['photo', 'camera', 'مصور']),

  // Tech, shopping & business
  entry('smartphone', 'هواتف', Smartphone, ['phone', 'mobile', 'جوال', 'موبايل']),
  entry('laptop', 'حواسيب', Laptop, ['computer', 'لابتوب', 'كمبيوتر']),
  entry('monitor', 'شاشات وأجهزة', Monitor, ['screen', 'تلفاز', 'شاشة']),
  entry('package', 'توصيل طرود', Package, ['delivery', 'طرد', 'شحنة']),
  entry('shopping-bag', 'تسوق', ShoppingBag, ['shopping', 'مشتريات', 'تسوق']),
  entry('briefcase', 'خدمات أعمال', Briefcase, ['business', 'أعمال', 'مكتب', 'استشارات']),
  entry('wallet', 'خدمات مالية', Wallet, ['money', 'مال', 'محاسبة']),

]

/** Lower-cases and strips everything but a-z / 0-9, so "car-front", "CarFront" and "car_front" all match. */
function toKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

const ICONS_BY_KEY: ReadonlyMap<string, CategoryIconEntry> = new Map(
  CATEGORY_ICONS.map((item) => [toKey(item.id), item]),
)

/** Returns the registry entry for a stored icon name, or `undefined` if it is empty/unknown. */
export function findCategoryIcon(name: string | null | undefined): CategoryIconEntry | undefined {
  if (!name) return undefined
  const key = toKey(name)
  return key ? ICONS_BY_KEY.get(key) : undefined
}

/** Always returns a renderable icon: the matching one, or the default for empty/unknown values. */
export function resolveCategoryIcon(name: string | null | undefined): LucideIcon {
  return findCategoryIcon(name)?.Icon ?? LayoutGrid
}

/** Arabic-friendly normalisation for search (alef/teh-marbuta/yeh variants, diacritics, tatweel). */
function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\u064B-\u065F\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}

const SEARCH_INDEX = CATEGORY_ICONS.map((item) => ({
  item,
  haystack: normalizeSearch([item.labelAr, item.id, ...item.keywords].join(' ')),
}))

/** Filters the registry by Arabic label, id or keywords. An empty query returns everything. */
export function searchCategoryIcons(query: string): readonly CategoryIconEntry[] {
  const needle = normalizeSearch(query)
  if (!needle) return CATEGORY_ICONS
  const terms = needle.split(/\s+/)
  return SEARCH_INDEX.filter(({ haystack }) => terms.every((term) => haystack.includes(term))).map(
    ({ item }) => item,
  )
}
