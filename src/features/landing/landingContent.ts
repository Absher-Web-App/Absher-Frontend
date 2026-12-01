import carWashImage from '../../assets/landing/service-car-wash.webp'
import deliveryImage from '../../assets/landing/service-delivery.webp'
import shoppingImage from '../../assets/landing/service-shopping.webp'
import waitingImage from '../../assets/landing/service-waiting.webp'

/** Where the landing page calls to action lead. Guests reach client pages through login. */
export const landingLinks = {
  requestService: '/client/posts/new',
  joinAsProvider: '/register/provider',
  registerClient: '/register/client',
  login: '/login',
} as const

export const navSections = [
  { id: 'top', label: 'الرئيسية' },
  { id: 'services', label: 'خدماتنا' },
  { id: 'clients', label: 'للعملاء' },
  { id: 'providers', label: 'لمزودي الخدمة' },
  { id: 'reviews', label: 'التقييمات' },
] as const

// Marketing figures from the design. Replace them with real numbers before launch.
export const heroStats = [
  { icon: 'star', label: '+4 مليون تقييم من المستخدمين' },
  { icon: 'shield', label: '+2.5 مليون مهمة منجزة' },
  { icon: 'users', label: '+1 مليون عميل' },
] as const

export const services = [
  { title: 'التوصيل والاستلام', description: 'نقل واستلام أغراضك بسرعة وأمان', image: deliveryImage },
  { title: 'الانتظار بالنيابة', description: 'حجز دورك وتخليص معاملاتك بسهولة', image: waitingImage },
  { title: 'التسوق والمقاضي', description: 'شراء احتياجاتك وتوصيلها لباب بيتك', image: shoppingImage },
  { title: 'غسيل السيارات', description: 'تنظيف سيارتك في موقعك دون عناء', image: carWashImage },
] as const

export type Review = {
  name: string
  service: string
  comment: string
  rating: number
  price: string
}

// Placeholder reviews that follow the design's card layout. Replace them with real
// ratings once the backend exposes public reviews.
export const reviewRows: Review[][] = [
  [
    { name: 'سارة', service: 'توصيل', comment: 'وصل الطلب قبل موعده بكثير', rating: 5, price: '$750' },
    { name: 'أحمد', service: 'غسيل سيارة', comment: 'سيارتي صارت كأنها جديدة', rating: 5, price: '$750' },
    { name: 'ليلى', service: 'تسوق', comment: 'اشترى كل الأغراض المطلوبة بدقة', rating: 5, price: '$750' },
    { name: 'محمد', service: 'انتظار', comment: 'خلّص معاملتي وأنا في عملي', rating: 5, price: '$750' },
  ],
  [
    { name: 'نور', service: 'استلام', comment: 'استلم الطرد وأوصله بأمان', rating: 5, price: '$750' },
    { name: 'خالد', service: 'تسوق', comment: 'تواصل ممتاز وسعر مناسب', rating: 5, price: '$750' },
    { name: 'هدى', service: 'غسيل سيارة', comment: 'خدمة سريعة في موقف البيت', rating: 5, price: '$750' },
    { name: 'يوسف', service: 'توصيل', comment: 'أنصح به لكل من وقته ضيق', rating: 5, price: '$750' },
  ],
]

export const footerColumns = [
  {
    title: 'تصفح',
    links: [
      { label: 'الرئيسية', href: '#top' },
      { label: 'خدماتنا', href: '#services' },
      { label: 'لماذا أبشر', href: '#clients' },
      { label: 'آراء المستخدمين', href: '#reviews' },
    ],
  },
  {
    title: 'خدماتنا',
    links: [
      { label: 'غسيل سيارة', href: '#services' },
      { label: 'تسوق', href: '#services' },
      { label: 'توصيل واستلام', href: '#services' },
      { label: 'انتظار', href: '#services' },
    ],
  },
  {
    title: 'المزيد',
    // Policy pages do not exist yet; entries without a link render as plain text.
    links: [
      { label: 'انضم كمزود خدمة', href: landingLinks.joinAsProvider },
      { label: 'الشروط والأحكام' },
      { label: 'سياسة الخصوصية' },
      { label: 'سياسة الإلغاء' },
    ],
  },
] satisfies { title: string; links: { label: string; href?: string }[] }[]
