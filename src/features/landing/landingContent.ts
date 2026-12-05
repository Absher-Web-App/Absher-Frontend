import carWashImage from '../../assets/landing/service-car-wash.webp'
import deliveryImage from '../../assets/landing/service-delivery.webp'
import shoppingImage from '../../assets/landing/service-shopping.webp'
import waitingImage from '../../assets/landing/service-waiting.webp'
import carWashPhoto from '../../assets/landing/service-car-wash-wide.webp'
import deliveryPhoto from '../../assets/landing/service-delivery-wide.webp'
import shoppingPhoto from '../../assets/landing/service-shopping-wide.webp'
import waitingPhoto from '../../assets/landing/service-waiting-wide.webp'
import type { Text } from '../../shared/i18n/i18n'

/** Where the landing page calls to action lead. Guests reach client pages through login. */
export const landingLinks = {
  requestService: '/client/posts/new',
  joinAsProvider: '/register/provider',
  registerClient: '/register/client',
  login: '/login',
} as const

export const navSections: { id: string; label: Text }[] = [
  { id: 'top', label: { ar: 'الرئيسية', en: 'Home' } },
  { id: 'services', label: { ar: 'خدماتنا', en: 'Services' } },
  { id: 'clients', label: { ar: 'للعملاء', en: 'For clients' } },
  { id: 'providers', label: { ar: 'لمزودي الخدمة', en: 'For providers' } },
  { id: 'reviews', label: { ar: 'التقييمات', en: 'Reviews' } },
]

// Marketing figures from the design. Replace them with real numbers before launch.
export const heroStats = [
  { icon: 'star', label: { ar: '+4 مليون تقييم من المستخدمين', en: '4M+ user ratings' } },
  { icon: 'shield', label: { ar: '+2.5 مليون مهمة منجزة', en: '2.5M+ tasks completed' } },
  { icon: 'users', label: { ar: '+1 مليون عميل', en: '1M+ clients' } },
] as const satisfies readonly { icon: string; label: Text }[]

export type ServiceDetails = {
  /** The page address: /services/:id. */
  id: string
  /** Backend category slugs this card covers. Delivery and pickup share a card. */
  slugs: string[]
  title: Text
  description: Text
  /** Card photo on the landing page. */
  image: string
  /** Wide photo on the service page. */
  photo: string
  overview: Text
  /** One line above the feature cards in "ماذا تشمل الخدمة". */
  summary: Text
  features: { title: Text; text: Text }[]
  faqs: { question: Text; answer: Text }[]
}

// Questions every service shares; each service adds its own first.
const sharedFaqs = [
  {
    question: { ar: 'كيف أضمن حقي؟', en: 'How is my payment protected?' },
    answer: {
      ar: 'يبقى المبلغ محفوظاً لدى أبشر ولا يُحوَّل لمزود الخدمة إلا بعد أن تؤكد استلام المهمة. وإن واجهتك مشكلة يمكنك التواصل معنا قبل التأكيد.',
      en: 'Absher holds the payment and only releases it to the provider after you confirm the task is done. If something goes wrong, contact us before confirming.',
    },
  },
  {
    question: { ar: 'هل يمكنني إلغاء الطلب؟', en: 'Can I cancel my request?' },
    answer: {
      ar: 'نعم، يمكنك إلغاء الطلب قبل قبول أي عرض دون أي رسوم. بعد قبول العرض تنطبق سياسة الإلغاء الموضحة في صفحة الطلب.',
      en: 'Yes. You can cancel free of charge before accepting an offer. After that, the cancellation policy shown on the request page applies.',
    },
  },
]

// One card and one details page per service, as in the design.
export const services: ServiceDetails[] = [
  {
    id: 'delivery',
    slugs: ['delivery', 'pickup'],
    title: { ar: 'التوصيل والاستلام', en: 'Delivery & Pickup' },
    description: { ar: 'نقل واستلام أغراضك بسرعة وأمان', en: 'Send and collect your items quickly and safely' },
    image: deliveryImage,
    photo: deliveryPhoto,
    overview: {
      ar: 'سواء كان طرداً تريد إيصاله أو طلباً تنتظر استلامه، حدد مكان الاستلام والتسليم، وسيتكفل مزود خدمة موثوق بنقله بأمان حتى يصل إلى وجهته، مع متابعة حالة المهمة خطوة بخطوة.',
      en: 'Whether it is a parcel to send or an order to collect, set the pickup and drop-off points and a trusted provider will carry it safely to its destination, while you follow the task step by step.',
    },
    summary: {
      ar: 'ننقل أغراضك داخل المدينة، من المتاجر والمكاتب وشركات الشحن إلى أي عنوان تحدده.',
      en: 'We move your items around the city, from stores, offices and couriers to any address you choose.',
    },
    features: [
      {
        title: { ar: 'توصيل الطرود والمستندات', en: 'Parcels and documents' },
        text: { ar: 'يستلم المزود أغراضك منك ويسلّمها يداً بيد لمن تحدده.', en: 'The provider picks up your items and hands them directly to whoever you choose.' },
      },
      {
        title: { ar: 'استلام الطلبات نيابة عنك', en: 'Order pickup on your behalf' },
        text: { ar: 'يستلم طلبك من المتجر أو مكتب الشحن ويوصله إليك.', en: 'Your order is collected from the store or courier office and brought to you.' },
      },
    ],
    faqs: [
      {
        question: { ar: 'ما الأغراض التي يمكن توصيلها؟', en: 'What items can be delivered?' },
        answer: {
          ar: 'الطرود والمستندات والمشتريات التي يمكن حملها باليد أو بسيارة عادية. لا يُسمح بنقل المواد الخطرة أو الممنوعة.',
          en: 'Parcels, documents and purchases that can be carried by hand or in a regular car. Hazardous or prohibited items are not allowed.',
        },
      },
      ...sharedFaqs,
    ],
  },
  {
    id: 'waiting',
    slugs: ['waiting'],
    title: { ar: 'الانتظار بالنيابة', en: 'Queue Waiting' },
    description: { ar: 'حجز دورك وتخليص معاملاتك بسهولة', en: 'Hold your place in line and finish errands with ease' },
    image: waitingImage,
    photo: waitingPhoto,
    overview: {
      ar: 'لا داعي لقضاء ساعات في الطوابير. يقف مزود الخدمة في الدور نيابة عنك ويبقيك على اطلاع، لتصل في الوقت المناسب، أو يُنجز عنك المعاملات التي لا تتطلب حضورك.',
      en: 'No more hours in line. A provider waits in the queue for you and keeps you posted so you arrive just in time, or handles paperwork that does not need you there.',
    },
    summary: {
      ar: 'نحجز دورك في المراكز والجهات الخدمية ونبلغك فور اقترابه.',
      en: 'We hold your place at service centers and let you know as your turn approaches.',
    },
    features: [
      {
        title: { ar: 'الوقوف في الطابور', en: 'Waiting in line' },
        text: { ar: 'ينتظر المزود في الدور بدلاً منك ويحدّثك بتقدّمه.', en: 'The provider waits in line for you and updates you on progress.' },
      },
      {
        title: { ar: 'تخليص المعاملات البسيطة', en: 'Simple paperwork' },
        text: { ar: 'تسليم الأوراق واستلامها في المعاملات التي لا تتطلب حضورك.', en: 'Submitting and collecting documents for errands that do not need you in person.' },
      },
    ],
    faqs: [
      {
        question: { ar: 'هل يجب أن أحضر بنفسي؟', en: 'Do I need to be there in person?' },
        answer: {
          ar: 'يعتمد ذلك على الجهة. في المعاملات التي تتطلب حضورك يحجز المزود دورك ويبلغك قبل وصوله لتحضر في الوقت المناسب.',
          en: 'It depends on the office. When your presence is required, the provider holds your place and alerts you ahead of time so you arrive when it is your turn.',
        },
      },
      ...sharedFaqs,
    ],
  },
  {
    id: 'shopping',
    slugs: ['shopping'],
    title: { ar: 'التسوق والمقاضي', en: 'Shopping & Groceries' },
    description: { ar: 'شراء احتياجاتك وتوصيلها لباب بيتك', en: 'Get what you need bought and brought to your door' },
    image: shoppingImage,
    photo: shoppingPhoto,
    overview: {
      ar: 'اكتب قائمة مشترياتك والمتجر الذي تفضله، وسيشتري مزود الخدمة كل ما تحتاجه بعناية، ملتزماً بقائمتك وبالسعر الذي تضعه، ثم يوصله إلى باب بيتك.',
      en: 'Write your shopping list and pick your preferred store. A provider will buy everything carefully, sticking to your list and budget, then deliver it to your door.',
    },
    summary: {
      ar: 'نشتري احتياجاتك من السوبرماركت والأسواق والصيدليات ونوصلها إليك.',
      en: 'We shop at supermarkets, markets and pharmacies and bring it all to you.',
    },
    features: [
      {
        title: { ar: 'شراء المقاضي', en: 'Grocery shopping' },
        text: { ar: 'يشتري المزود كل ما في قائمتك من المتجر الذي تحدده.', en: 'The provider buys everything on your list from the store you choose.' },
      },
      {
        title: { ar: 'التوصيل لباب بيتك', en: 'Doorstep delivery' },
        text: { ar: 'تصلك المشتريات مع الفاتورة إلى عنوانك.', en: 'Your purchases arrive at your address with the receipt.' },
      },
    ],
    faqs: [
      {
        question: { ar: 'كيف أدفع ثمن المشتريات؟', en: 'How do I pay for the purchases?' },
        answer: {
          ar: 'تضع السعر الأقصى للمهمة شاملاً المشتريات وأجرة المزود، ويُرفق المزود الفاتورة عند التسليم.',
          en: 'You set a maximum price covering both the purchases and the provider\'s fee, and the provider includes the receipt on delivery.',
        },
      },
      ...sharedFaqs,
    ],
  },
  {
    id: 'car-wash',
    slugs: ['car-wash'],
    title: { ar: 'غسيل السيارات', en: 'Car Wash' },
    description: { ar: 'تنظيف سيارتك في موقعك دون عناء', en: 'Your car cleaned wherever it is parked' },
    image: carWashImage,
    photo: carWashPhoto,
    overview: {
      ar: 'حدد موقع سيارتك والوقت المناسب لك، وسيأتي مزود الخدمة لغسلها وتنظيفها في مكانها، في البيت أو العمل، دون أن تضطر للذهاب إلى المغسلة.',
      en: 'Set your car\'s location and a time that suits you, and a provider will come to wash and clean it on the spot, at home or at work, with no trip to the car wash.',
    },
    summary: {
      ar: 'تُغسل سيارتك أينما كنت، في البيت أو العمل أو موقف السيارات.',
      en: 'Your car gets washed wherever you are: at home, at work or in a parking lot.',
    },
    features: [
      {
        title: { ar: 'تنظيف خارجي وداخلي', en: 'Exterior and interior cleaning' },
        text: {
          ar: 'غسيل هيكل السيارة وتنظيف المقاعد والأرضيات على يد مزود موثوق ومقيّم من العملاء.',
          en: 'Body wash plus seats and floor cleaning by a trusted provider rated by clients.',
        },
      },
      {
        title: { ar: 'تلميع وتعطير', en: 'Polish and freshen' },
        text: { ar: 'تلميع الزجاج والإطارات وتعطير المقصورة بعد التنظيف.', en: 'Glass and tire shine, plus a fresh-scented cabin after cleaning.' },
      },
    ],
    faqs: [
      {
        question: { ar: 'هل أحتاج لتوفير الماء؟', en: 'Do I need to provide water?' },
        answer: {
          ar: 'لا، يحضر المزود أدواته ومواد التنظيف معه. إن احتاج إلى مصدر ماء فسيوضح ذلك في عرضه قبل أن تقبله.',
          en: 'No, the provider brings their own tools and cleaning supplies. If they need a water source, they will say so in their offer before you accept it.',
        },
      },
      ...sharedFaqs,
    ],
  },
]

export type Review = {
  name: Text
  service: Text
  comment: Text
  rating: number
  price: string
}

// Placeholder reviews that follow the design's card layout. Replace them with real
// ratings once the backend exposes public reviews.
export const reviewRows: Review[][] = [
  [
    { name: { ar: 'سارة', en: 'Sara' }, service: { ar: 'توصيل', en: 'Delivery' }, comment: { ar: 'وصل الطلب قبل موعده بكثير', en: 'My order arrived well ahead of time' }, rating: 5, price: '$750' },
    { name: { ar: 'أحمد', en: 'Ahmed' }, service: { ar: 'غسيل سيارة', en: 'Car wash' }, comment: { ar: 'سيارتي صارت كأنها جديدة', en: 'My car looks brand new' }, rating: 5, price: '$750' },
    { name: { ar: 'ليلى', en: 'Layla' }, service: { ar: 'تسوق', en: 'Shopping' }, comment: { ar: 'اشترى كل الأغراض المطلوبة بدقة', en: 'Got every item on my list, exactly right' }, rating: 5, price: '$750' },
    { name: { ar: 'محمد', en: 'Mohammed' }, service: { ar: 'انتظار', en: 'Waiting' }, comment: { ar: 'خلّص معاملتي وأنا في عملي', en: 'Finished my paperwork while I was at work' }, rating: 5, price: '$750' },
  ],
  [
    { name: { ar: 'نور', en: 'Nour' }, service: { ar: 'استلام', en: 'Pickup' }, comment: { ar: 'استلم الطرد وأوصله بأمان', en: 'Collected the parcel and delivered it safely' }, rating: 5, price: '$750' },
    { name: { ar: 'خالد', en: 'Khaled' }, service: { ar: 'تسوق', en: 'Shopping' }, comment: { ar: 'تواصل ممتاز وسعر مناسب', en: 'Great communication and a fair price' }, rating: 5, price: '$750' },
    { name: { ar: 'هدى', en: 'Huda' }, service: { ar: 'غسيل سيارة', en: 'Car wash' }, comment: { ar: 'خدمة سريعة في موقف البيت', en: 'Quick service right in my driveway' }, rating: 5, price: '$750' },
    { name: { ar: 'يوسف', en: 'Youssef' }, service: { ar: 'توصيل', en: 'Delivery' }, comment: { ar: 'أنصح به لكل من وقته ضيق', en: 'A must for anyone short on time' }, rating: 5, price: '$750' },
  ],
]

export const footerColumns = [
  {
    title: { ar: 'تصفح', en: 'Browse' },
    links: [
      { label: { ar: 'الرئيسية', en: 'Home' }, href: '#top' },
      { label: { ar: 'خدماتنا', en: 'Services' }, href: '#services' },
      { label: { ar: 'لماذا أبشر', en: 'Why Absher' }, href: '#clients' },
      { label: { ar: 'آراء المستخدمين', en: 'Reviews' }, href: '#reviews' },
    ],
  },
  {
    title: { ar: 'خدماتنا', en: 'Services' },
    links: [
      { label: { ar: 'غسيل سيارة', en: 'Car wash' }, href: '/services/car-wash' },
      { label: { ar: 'تسوق', en: 'Shopping' }, href: '/services/shopping' },
      { label: { ar: 'توصيل واستلام', en: 'Delivery & pickup' }, href: '/services/delivery' },
      { label: { ar: 'انتظار', en: 'Queue waiting' }, href: '/services/waiting' },
    ],
  },
  {
    title: { ar: 'المزيد', en: 'More' },
    // Policy pages do not exist yet; entries without a link render as plain text.
    links: [
      { label: { ar: 'انضم كمزود خدمة', en: 'Become a provider' }, href: landingLinks.joinAsProvider },
      { label: { ar: 'الشروط والأحكام', en: 'Terms & conditions' } },
      { label: { ar: 'سياسة الخصوصية', en: 'Privacy policy' } },
      { label: { ar: 'سياسة الإلغاء', en: 'Cancellation policy' } },
    ],
  },
] satisfies { title: Text; links: { label: Text; href?: string }[] }[]
