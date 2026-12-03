import carWashImage from '../../assets/landing/service-car-wash.webp'
import deliveryImage from '../../assets/landing/service-delivery.webp'
import shoppingImage from '../../assets/landing/service-shopping.webp'
import waitingImage from '../../assets/landing/service-waiting.webp'
import carWashPhoto from '../../assets/landing/service-car-wash-wide.webp'
import deliveryPhoto from '../../assets/landing/service-delivery-wide.webp'
import shoppingPhoto from '../../assets/landing/service-shopping-wide.webp'
import waitingPhoto from '../../assets/landing/service-waiting-wide.webp'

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

export type ServiceDetails = {
  /** The page address: /services/:id. */
  id: string
  /** Backend category slugs this card covers. Delivery and pickup share a card. */
  slugs: string[]
  title: string
  description: string
  /** Card photo on the landing page. */
  image: string
  /** Wide photo on the service page. */
  photo: string
  overview: string
  /** One line above the feature cards in "ماذا تشمل الخدمة". */
  summary: string
  features: { title: string; text: string }[]
  faqs: { question: string; answer: string }[]
}

// Questions every service shares; each service adds its own first.
const sharedFaqs = [
  {
    question: 'كيف أضمن حقي؟',
    answer: 'يبقى المبلغ محفوظاً لدى أبشر ولا يُحوَّل لمزود الخدمة إلا بعد أن تؤكد استلام المهمة. وإن واجهتك مشكلة يمكنك التواصل معنا قبل التأكيد.',
  },
  {
    question: 'هل يمكنني إلغاء الطلب؟',
    answer: 'نعم، يمكنك إلغاء الطلب قبل قبول أي عرض دون أي رسوم. بعد قبول العرض تنطبق سياسة الإلغاء الموضحة في صفحة الطلب.',
  },
]

// One card and one details page per service, as in the design.
export const services: ServiceDetails[] = [
  {
    id: 'delivery',
    slugs: ['delivery', 'pickup'],
    title: 'التوصيل والاستلام',
    description: 'نقل واستلام أغراضك بسرعة وأمان',
    image: deliveryImage,
    photo: deliveryPhoto,
    overview: 'سواء كان طرداً تريد إيصاله أو طلباً تنتظر استلامه، حدد مكان الاستلام والتسليم، وسيتكفل مزود خدمة موثوق بنقله بأمان حتى يصل إلى وجهته، مع متابعة حالة المهمة خطوة بخطوة.',
    summary: 'ننقل أغراضك داخل المدينة، من المتاجر والمكاتب وشركات الشحن إلى أي عنوان تحدده.',
    features: [
      { title: 'توصيل الطرود والمستندات', text: 'يستلم المزود أغراضك منك ويسلّمها يداً بيد لمن تحدده.' },
      { title: 'استلام الطلبات نيابة عنك', text: 'يستلم طلبك من المتجر أو مكتب الشحن ويوصله إليك.' },
    ],
    faqs: [
      { question: 'ما الأغراض التي يمكن توصيلها؟', answer: 'الطرود والمستندات والمشتريات التي يمكن حملها باليد أو بسيارة عادية. لا يُسمح بنقل المواد الخطرة أو الممنوعة.' },
      ...sharedFaqs,
    ],
  },
  {
    id: 'waiting',
    slugs: ['waiting'],
    title: 'الانتظار بالنيابة',
    description: 'حجز دورك وتخليص معاملاتك بسهولة',
    image: waitingImage,
    photo: waitingPhoto,
    overview: 'لا داعي لقضاء ساعات في الطوابير. يقف مزود الخدمة في الدور نيابة عنك ويبقيك على اطلاع، لتصل في الوقت المناسب، أو يُنجز عنك المعاملات التي لا تتطلب حضورك.',
    summary: 'نحجز دورك في المراكز والجهات الخدمية ونبلغك فور اقترابه.',
    features: [
      { title: 'الوقوف في الطابور', text: 'ينتظر المزود في الدور بدلاً منك ويحدّثك بتقدّمه.' },
      { title: 'تخليص المعاملات البسيطة', text: 'تسليم الأوراق واستلامها في المعاملات التي لا تتطلب حضورك.' },
    ],
    faqs: [
      { question: 'هل يجب أن أحضر بنفسي؟', answer: 'يعتمد ذلك على الجهة. في المعاملات التي تتطلب حضورك يحجز المزود دورك ويبلغك قبل وصوله لتحضر في الوقت المناسب.' },
      ...sharedFaqs,
    ],
  },
  {
    id: 'shopping',
    slugs: ['shopping'],
    title: 'التسوق والمقاضي',
    description: 'شراء احتياجاتك وتوصيلها لباب بيتك',
    image: shoppingImage,
    photo: shoppingPhoto,
    overview: 'اكتب قائمة مشترياتك والمتجر الذي تفضله، وسيشتري مزود الخدمة كل ما تحتاجه بعناية، ملتزماً بقائمتك وبالسعر الذي تضعه، ثم يوصله إلى باب بيتك.',
    summary: 'نشتري احتياجاتك من السوبرماركت والأسواق والصيدليات ونوصلها إليك.',
    features: [
      { title: 'شراء المقاضي', text: 'يشتري المزود كل ما في قائمتك من المتجر الذي تحدده.' },
      { title: 'التوصيل لباب بيتك', text: 'تصلك المشتريات مع الفاتورة إلى عنوانك.' },
    ],
    faqs: [
      { question: 'كيف أدفع ثمن المشتريات؟', answer: 'تضع السعر الأقصى للمهمة شاملاً المشتريات وأجرة المزود، ويُرفق المزود الفاتورة عند التسليم.' },
      ...sharedFaqs,
    ],
  },
  {
    id: 'car-wash',
    slugs: ['car-wash'],
    title: 'غسيل السيارات',
    description: 'تنظيف سيارتك في موقعك دون عناء',
    image: carWashImage,
    photo: carWashPhoto,
    overview: 'حدد موقع سيارتك والوقت المناسب لك، وسيأتي مزود الخدمة لغسلها وتنظيفها في مكانها، في البيت أو العمل، دون أن تضطر للذهاب إلى المغسلة.',
    summary: 'تُغسل سيارتك أينما كنت، في البيت أو العمل أو موقف السيارات.',
    features: [
      { title: 'تنظيف خارجي وداخلي', text: 'غسيل هيكل السيارة وتنظيف المقاعد والأرضيات على يد مزود موثوق ومقيّم من العملاء.' },
      { title: 'تلميع وتعطير', text: 'تلميع الزجاج والإطارات وتعطير المقصورة بعد التنظيف.' },
    ],
    faqs: [
      { question: 'هل أحتاج لتوفير الماء؟', answer: 'لا، يحضر المزود أدواته ومواد التنظيف معه. إن احتاج إلى مصدر ماء فسيوضح ذلك في عرضه قبل أن تقبله.' },
      ...sharedFaqs,
    ],
  },
]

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
      { label: 'غسيل سيارة', href: '/services/car-wash' },
      { label: 'تسوق', href: '/services/shopping' },
      { label: 'توصيل واستلام', href: '/services/delivery' },
      { label: 'انتظار', href: '/services/waiting' },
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
