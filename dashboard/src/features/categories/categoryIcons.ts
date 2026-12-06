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
  labelEn: string
  /** Extra search terms (Arabic and English). */
  keywords: readonly string[]
  Icon: LucideIcon
}

function entry(
  id: string,
  labelAr: string,
  labelEn: string,
  Icon: LucideIcon,
  keywords: readonly string[] = [],
): CategoryIconEntry {
  return { id, labelAr, labelEn, Icon, keywords }
}

export const DEFAULT_CATEGORY_ICON_ID = 'layout-grid'

export const CATEGORY_ICONS: readonly CategoryIconEntry[] = [
  // Cars & transport
  entry('car', 'سيارات', 'Cars', Car, ['car', 'سيارة', 'مركبة', 'غسيل سيارات', 'car wash']),
  entry('car-front', 'مركبات', 'Vehicles', CarFront, ['vehicle', 'سيارة', 'ميكانيك']),
  entry('fuel', 'وقود', 'Fuel', Fuel, ['fuel', 'بنزين', 'محطة']),
  entry('battery-charging', 'بطارية وشحن', 'Battery & charging', BatteryCharging, ['battery', 'بطارية', 'شحن']),
  entry('truck', 'نقل وشحن', 'Moving & freight', Truck, ['truck', 'نقل', 'شحن', 'عفش', 'moving']),
  entry('bus', 'مواصلات', 'Public transport', Bus, ['bus', 'حافلة', 'باص', 'نقل']),
  entry('bike', 'دراجات', 'Bicycles', Bike, ['bike', 'دراجة', 'توصيل']),
  entry('siren', 'طوارئ وسحب', 'Emergency & towing', Siren, ['emergency', 'طوارئ', 'سحب', 'إسعاف']),
  entry('plane', 'سفر', 'Travel', Plane, ['travel', 'طيران', 'رحلات']),
  entry('map-pin', 'مواقع وخرائط', 'Locations & maps', MapPin, ['location', 'موقع', 'خريطة']),

  // Cleaning
  entry('sparkles', 'تنظيف', 'Cleaning', Sparkles, ['cleaning', 'نظافة', 'تلميع']),
  entry('spray-can', 'مواد تنظيف', 'Cleaning supplies', SprayCan, ['spray', 'تعقيم', 'مبيدات', 'مكافحة حشرات']),
  entry('brush', 'تلميع وتنظيف', 'Polishing & cleaning', Brush, ['brush', 'فرشاة', 'جلي']),
  entry('washing-machine', 'غسيل ملابس', 'Laundry', WashingMachine, ['laundry', 'مغسلة', 'غسالة']),
  entry('shirt', 'ملابس وكوي', 'Clothes & ironing', Shirt, ['clothes', 'كوي', 'خياطة']),
  entry('trash', 'جمع النفايات', 'Waste collection', Trash2, ['trash', 'قمامة', 'نفايات']),
  entry('recycle', 'إعادة تدوير', 'Recycling', Recycle, ['recycle', 'تدوير']),

  // Plumbing
  entry('droplets', 'سباكة', 'Plumbing', Droplets, ['plumbing', 'مياه', 'ماء', 'تسريب']),
  entry('bath', 'حمامات', 'Bathrooms', Bath, ['bathroom', 'حمام', 'سباك']),
  entry('shower-head', 'دش وتمديدات', 'Showers & fittings', ShowerHead, ['shower', 'دش', 'تمديدات صحية']),

  // Electrical
  entry('zap', 'كهرباء', 'Electricity', Zap, ['electric', 'electrical', 'كهربائي', 'طاقة']),
  entry('plug', 'مقابس وتمديدات', 'Sockets & wiring', Plug, ['plug', 'مقبس', 'تمديدات كهربائية']),
  entry('lightbulb', 'إنارة', 'Lighting', Lightbulb, ['light', 'lamp', 'إضاءة', 'مصباح']),
  entry('sun', 'طاقة شمسية', 'Solar energy', Sun, ['solar', 'شمس', 'ألواح']),

  // Maintenance & tools
  entry('wrench', 'صيانة', 'Maintenance', Wrench, ['maintenance', 'repair', 'إصلاح', 'تصليح', 'مفتاح']),
  entry('hammer', 'نجارة', 'Carpentry', Hammer, ['carpentry', 'مطرقة', 'خشب', 'حداد']),
  entry('drill', 'حفر وتركيب', 'Drilling & installation', Drill, ['drill', 'تركيب', 'مثقاب', 'تعليق']),
  entry('settings', 'ضبط وإصلاح', 'Adjustment & repair', Settings, ['settings', 'gear', 'ترس', 'إعدادات']),
  entry('hard-hat', 'مقاولات', 'Contracting', HardHat, ['contractor', 'بناء', 'عمال']),
  entry('construction', 'أعمال إنشائية', 'Construction work', Construction, ['construction', 'ترميم', 'إنشاءات']),
  entry('ruler', 'قياس وتصميم', 'Measuring & design', Ruler, ['measure', 'مسطرة', 'هندسة', 'ديكور']),
  entry('paint-roller', 'دهان', 'Painting', PaintRoller, ['paint', 'دهانات', 'صباغة']),
  entry('paint-bucket', 'طلاء', 'Coating', PaintBucket, ['paint', 'بوية', 'ديكور']),
  entry('shovel', 'حفر وأعمال أرضية', 'Digging & groundwork', Shovel, ['shovel', 'جاروف', 'حفريات']),

  // Home services
  entry('home', 'خدمات منزلية', 'Home services', Home, ['house', 'home', 'منزل', 'بيت']),
  entry('sofa', 'أثاث', 'Furniture', Sofa, ['furniture', 'كنب', 'تنجيد']),
  entry('bed', 'غرف نوم', 'Bedrooms', Bed, ['bed', 'سرير', 'فراش']),
  entry('refrigerator', 'أجهزة منزلية', 'Home appliances', Refrigerator, ['appliances', 'ثلاجة', 'أجهزة']),
  entry('air-vent', 'تكييف', 'Air conditioning', AirVent, ['ac', 'air conditioning', 'مكيف', 'تهوية']),
  entry('fan', 'مراوح وتهوية', 'Fans & ventilation', Fan, ['fan', 'مروحة']),
  entry('snowflake', 'تبريد', 'Cooling', Snowflake, ['cooling', 'ثلج', 'برودة']),
  entry('flame', 'تدفئة وغاز', 'Heating & gas', Flame, ['heating', 'gas', 'غاز', 'سخان']),
  entry('thermometer', 'حرارة', 'Temperature', Thermometer, ['temperature', 'درجة الحرارة']),
  entry('key', 'مفاتيح وأقفال', 'Keys & locks', Key, ['key', 'locksmith', 'قفل', 'مفتاح']),
  entry('lock', 'أمان', 'Security', Lock, ['lock', 'security', 'حماية', 'قفل']),
  entry('shield', 'حماية وأمن', 'Protection & safety', Shield, ['shield', 'security', 'تأمين', 'حراسة']),
  entry('wifi', 'إنترنت وشبكات', 'Internet & networks', Wifi, ['wifi', 'internet', 'شبكة', 'راوتر']),

  // Outdoor
  entry('flower', 'حدائق', 'Gardens', Flower2, ['garden', 'gardening', 'زراعة', 'ورد']),
  entry('trees', 'تشجير وتنسيق', 'Landscaping', Trees, ['trees', 'شجر', 'تنسيق حدائق']),

  // Personal & lifestyle
  entry('utensils', 'طعام', 'Food', Utensils, ['food', 'مطعم', 'وجبات']),
  entry('chef-hat', 'طبخ', 'Cooking', ChefHat, ['cooking', 'طباخ', 'مطبخ']),
  entry('scissors', 'حلاقة وتجميل', 'Haircuts & beauty', Scissors, ['beauty', 'salon', 'حلاق', 'صالون']),
  entry('baby', 'رعاية أطفال', 'Childcare', Baby, ['child', 'طفل', 'مربية']),
  entry('dog', 'حيوانات أليفة', 'Pets', Dog, ['pet', 'كلب', 'بيطري']),
  entry('paw-print', 'عناية بالحيوانات', 'Animal care', PawPrint, ['pets', 'قطط']),
  entry('graduation-cap', 'تعليم', 'Education', GraduationCap, ['education', 'تدريس', 'دروس خصوصية']),
  entry('book-open', 'دورات ودروس', 'Courses & lessons', BookOpen, ['book', 'courses', 'كتاب']),
  entry('stethoscope', 'رعاية صحية', 'Healthcare', Stethoscope, ['health', 'طبيب', 'طبي', 'تمريض']),
  entry('heart-pulse', 'صحة', 'Health', HeartPulse, ['health', 'نبض', 'علاج']),
  entry('dumbbell', 'رياضة', 'Sports', Dumbbell, ['sport', 'gym', 'لياقة', 'مدرب']),
  entry('gift', 'هدايا', 'Gifts', Gift, ['gift', 'هدية']),
  entry('party-popper', 'مناسبات', 'Events', PartyPopper, ['events', 'party', 'حفلات', 'تنظيم']),
  entry('music', 'موسيقى وترفيه', 'Music & entertainment', Music, ['music', 'ترفيه', 'دي جي']),
  entry('camera', 'تصوير', 'Photography', Camera, ['photo', 'camera', 'مصور']),

  // Tech, shopping & business
  entry('smartphone', 'هواتف', 'Phones', Smartphone, ['phone', 'mobile', 'جوال', 'موبايل']),
  entry('laptop', 'حواسيب', 'Computers', Laptop, ['computer', 'لابتوب', 'كمبيوتر']),
  entry('monitor', 'شاشات وأجهزة', 'Screens & devices', Monitor, ['screen', 'تلفاز', 'شاشة']),
  entry('package', 'توصيل طرود', 'Parcel delivery', Package, ['delivery', 'طرد', 'شحنة']),
  entry('shopping-bag', 'تسوق', 'Shopping', ShoppingBag, ['shopping', 'مشتريات', 'تسوق']),
  entry('briefcase', 'خدمات أعمال', 'Business services', Briefcase, ['business', 'أعمال', 'مكتب', 'استشارات']),
  entry('wallet', 'خدمات مالية', 'Financial services', Wallet, ['money', 'مال', 'محاسبة']),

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
  haystack: normalizeSearch([item.labelAr, item.labelEn, item.id, ...item.keywords].join(' ')),
}))

/** Filters the registry by Arabic or English label, id or keywords. An empty query returns everything. */
export function searchCategoryIcons(query: string): readonly CategoryIconEntry[] {
  const needle = normalizeSearch(query)
  if (!needle) return CATEGORY_ICONS
  const terms = needle.split(/\s+/)
  return SEARCH_INDEX.filter(({ haystack }) => terms.every((term) => haystack.includes(term))).map(
    ({ item }) => item,
  )
}
