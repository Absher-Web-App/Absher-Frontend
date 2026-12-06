import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { WhenPicker } from '../../features/client/posts/WhenPicker'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../../app/providers/session'
import { getSession } from '../../features/auth/session'
import { useCategories } from '../../features/categories/categories.queries'
import { createPostSchema, type CreatePost } from '../../features/client/posts/createPost.schema'
import { createPost } from '../../features/client/posts/posts.api'
import { LocationFields } from '../../shared/map/LocationFields'
import { ApiError } from '../../shared/api/apiError'
import { queryKeys } from '../../shared/lib/queryKeys'
import { useLang } from '../../shared/i18n/i18n'
import { InfoIcon, PageBody, PageHero } from '../../layouts/PageParts'
import './CreatePostPage.css'

/* Small icons in the card headings and fields, on the same 24px grid as the rest of the app. */
function Glyph({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
const DocIcon = () => <Glyph><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></Glyph>
const CityPinIcon = () => <Glyph size={18}><path d="M12 21s-7-7.6-7-12a7 7 0 0 1 14 0c0 4.4-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></Glyph>
const MapIcon = () => <Glyph size={18}><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></Glyph>
const WalletIcon = () => <Glyph size={18}><path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12" /><path d="M16 13.5h2" /></Glyph>
const SendIcon = () => <Glyph size={18}><path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z" /></Glyph>
const ClockIcon = () => <Glyph><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Glyph>
const BoltIcon = () => <Glyph size={18}><path d="M13 2 4 14h7l-1 8 9-12h-7Z" /></Glyph>
const CalendarIcon = () => <Glyph size={18}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Glyph>

/* Suggestions for the city field; any other city can still be typed. */
const cities = [
  { ar: 'دمشق', en: 'Damascus' }, { ar: 'ريف دمشق', en: 'Rif Dimashq' }, { ar: 'حلب', en: 'Aleppo' },
  { ar: 'حمص', en: 'Homs' }, { ar: 'حماة', en: 'Hama' }, { ar: 'اللاذقية', en: 'Latakia' },
  { ar: 'طرطوس', en: 'Tartus' }, { ar: 'درعا', en: 'Daraa' }, { ar: 'السويداء', en: 'As-Suwayda' },
  { ar: 'إدلب', en: 'Idlib' }, { ar: 'دير الزور', en: 'Deir ez-Zor' }, { ar: 'الحسكة', en: 'Al-Hasakah' },
  { ar: 'الرقة', en: 'Raqqa' }, { ar: 'القنيطرة', en: 'Quneitra' },
]

const descriptionLimit = 1000

function CategorySelect() {
  const { lang, tr } = useLang()
  const { data, isFetching, isPaused, refetch } = useCategories()

  if (!data) {
    if (isPaused || isFetching) {
      return (
        <select id="cp-category" disabled defaultValue="">
          <option value="">{isPaused ? tr('بانتظار الاتصال لتحميل الفئات…', 'Waiting for a connection to load categories…') : tr('جارٍ تحميل الفئات…', 'Loading categories…')}</option>
        </select>
      )
    }
    return (
      <div className="app-actions">
        <p className="alert alert--error" role="alert">{tr('تعذّر تحميل الفئات.', "Couldn't load categories.")}</p>
        <button type="button" className="app-btn app-btn-ghost" onClick={() => { void refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
      </div>
    )
  }

  if (!data.length) return <p className="alert alert--info" role="status">{tr('لا توجد فئات متاحة حاليًا.', 'No categories are available right now.')}</p>

  return (
    <select id="cp-category" name="categoryId" required defaultValue="">
      <option value="" disabled>{tr('اختر الفئة المناسبة', 'Choose a category')}</option>
      {data.map(category => (
        <option key={category.id} value={category.id}>{lang === 'en' ? category.nameEn : category.nameAr || category.nameEn}</option>
      ))}
    </select>
  )
}

/** Hero art: a map with a pin beside a checked list. */
function RequestArt() {
  return (
    <svg className="cp-hero-art" viewBox="0 0 260 170" aria-hidden="true">
      <g transform="translate(10 70) skewY(-14)">
        <rect width="120" height="80" rx="8" fill="#5d86b8" />
        <path d="M0 30h120M40 0v80M80 0v80" stroke="#9cc0e6" strokeWidth="5" />
      </g>
      <path d="M70 20a26 26 0 0 0-26 26c0 20 26 50 26 50s26-30 26-50a26 26 0 0 0-26-26Z" fill="#6f8496" stroke="#c9d6e2" strokeWidth="2" />
      <circle cx="70" cy="46" r="9" fill="#24394d" />
      <g transform="rotate(-8 190 85)">
        <rect x="140" y="30" width="100" height="110" rx="14" fill="rgba(171,208,221,0.18)" stroke="#a6e66b" strokeWidth="2" />
        {[55, 83, 111].map(y => (
          <g key={y}>
            <rect x="152" y={y - 9} width="18" height="18" rx="4" fill="#a6e66b" />
            <path d={`m156 ${y}l4 4 7-8`} stroke="#051628" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <rect x="178" y={y - 5} width="48" height="4" rx="2" fill="#dbe5ea" />
            <rect x="178" y={y + 3} width="32" height="3" rx="1.5" fill="#abd0dd" />
          </g>
        ))}
      </g>
      <path d="M226 14l10-10M236 26l14-4M216 8l2-8" stroke="#a6e66b" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function CreatePostPage() {
  const { tr } = useLang()
  const session = useSession()
  const categories = useCategories()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const busy = useRef(false)
  const publication = useRef<{ key: string; input: CreatePost; formValues: string; accountId: string } | null>(null)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [pending, setPending] = useState(false)
  const [locating, setLocating] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [checkPosts, setCheckPosts] = useState(false)
  const [timing, setTiming] = useState('asap')
  const [descriptionLength, setDescriptionLength] = useState(0)

  function editPublication() {
    if (!publication.current || busy.current) return
    publication.current = null
    setUnconfirmed(false)
    setErrors([])
    setCheckPosts(true)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || locating || session.status !== 'authenticated') return
    const form = event.currentTarget
    const accountId = session.user.id
    if (publication.current?.accountId !== accountId) publication.current = null
    const values = Object.fromEntries(new FormData(form))
    // A category refresh can remove the selected radio during a retry.
    const formValues = JSON.stringify({ categoryId: publication.current?.input.categoryId, ...values })
    if (publication.current && publication.current.formValues !== formValues) editPublication()
    if (!publication.current) {
      const parsed = createPostSchema.safeParse(values)
      if (!parsed.success) {
        setErrors(parsed.error.issues.map(issue => issue.message))
        const field = form.elements.namedItem(String(parsed.error.issues[0].path[0]))
        const target = field instanceof RadioNodeList ? field[0] : field
        if (target instanceof HTMLElement) target.focus()
        return
      }
      if (!categories.data?.some(item => item.id === parsed.data.categoryId)) {
        setErrors([tr('اختر فئة متاحة.', 'Choose an available category.')])
        return
      }
      publication.current = { key: crypto.randomUUID(), input: parsed.data, formValues, accountId }
    }
    const attempt = publication.current
    busy.current = true
    setPending(true)
    setErrors([])
    setCheckPosts(false)
    try {
      const { id } = await createPost(attempt.input, attempt.key)
      publication.current = null
      setUnconfirmed(false)
      const current = getSession()
      if (current.status !== 'authenticated' || current.user.id !== session.user.id) return
      void cache.invalidateQueries({ queryKey: queryKeys.clientPosts(current.user.id) })
      if (form.isConnected) navigate('/client/posts/' + encodeURIComponent(id), { state: { published: true } })
    } catch (error) {
      const current = getSession()
      if (current.status !== 'authenticated' || current.user.id !== accountId) return
      const status = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
      if (status === 409) {
        publication.current = null
        setUnconfirmed(false)
        setCheckPosts(true)
        void cache.invalidateQueries({ queryKey: queryKeys.clientPosts(accountId) })
        return
      }
      // The gateway checks for the original post before validating a replay.
      const refused = status !== undefined && ([400, 404, 422].includes(status) ||
        (!unconfirmed && [401, 403, 429].includes(status)))
      if (refused) {
        publication.current = null
        setUnconfirmed(false)
        setErrors([tr('تعذّر نشر الطلب. راجع البيانات أو حاول مرة أخرى لاحقًا.', 'Could not post your request. Check the details or try again later.')])
      } else {
        setUnconfirmed(true)
        setErrors([tr('تعذّر تأكيد نشر الطلب. أعد محاولة النشر للتحقق من الطلب نفسه.', 'Could not confirm your request was posted. Try again to check the same request.')])
      }
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return (
    <>
      <PageHero
        title={tr('إنشاء طلب جديد', 'Create a new request')}
        subtitle={tr('أخبرنا بما تحتاجه وسنصل إليك بأفضل مزودي الخدمات', "Tell us what you need and we'll connect you with the best service providers")}
      >
        <RequestArt />
      </PageHero>

      <PageBody>
        <form className="cp-grid" onSubmit={submit} onChange={editPublication} noValidate={unconfirmed} aria-label={tr('تفاصيل الطلب', 'Request details')}>
          <div className="cp-main">
            <fieldset className="cp-card cp-details" disabled={pending}>
              <legend className="cp-card-title"><DocIcon />{tr('تفاصيل الطلب', 'Request details')}</legend>

              <div className="cp-field">
                <label htmlFor="cp-category">{tr('الفئة الرئيسية', 'Main category')} <span className="cp-required" aria-hidden="true">*</span></label>
                <CategorySelect />
              </div>

              <div className="cp-field">
                <label htmlFor="cp-description">{tr('الوصف التفصيلي', 'Detailed description')} <span className="cp-required" aria-hidden="true">*</span></label>
                <div className="cp-textarea">
                  <textarea id="cp-description" name="description" required rows={5} maxLength={descriptionLimit}
                    placeholder={tr('اكتب وصفًا واضحًا للخدمة المطلوبة…', 'Write a clear description of the service you need…')}
                    aria-describedby="cp-description-count" onInput={event => setDescriptionLength(event.currentTarget.value.length)} />
                  <span id="cp-description-count" className="cp-count" dir="ltr">{descriptionLength} / {descriptionLimit}</span>
                </div>
              </div>

              <div className="cp-row">
                <div className="cp-field">
                  <label htmlFor="cp-city"><CityPinIcon />{tr('المدينة', 'City')} <span className="cp-required" aria-hidden="true">*</span></label>
                  <input id="cp-city" name="city" required autoComplete="address-level2" list="cp-cities" placeholder={tr('اختر المدينة', 'Choose the city')} />
                  <datalist id="cp-cities">{cities.map(city => <option key={city.en} value={tr(city.ar, city.en)} />)}</datalist>
                </div>
                <div className="cp-field">
                  <label htmlFor="cp-area"><MapIcon />{tr('المنطقة', 'Area')} <span className="cp-required" aria-hidden="true">*</span></label>
                  <input id="cp-area" name="area" required autoComplete="address-level3" placeholder={tr('اكتب المنطقة أو الحي', 'Type the area or neighborhood')} />
                </div>
              </div>

              <div className="cp-field cp-field-inline">
                <label htmlFor="cp-price"><WalletIcon />{tr('أقصى سعر مستعد لدفعه', 'Most you are willing to pay')} <span className="cp-required" aria-hidden="true">*</span></label>
                <div className="cp-price">
                  <input id="cp-price" name="max_price" inputMode="decimal" dir="ltr" required placeholder={tr('أدخل المبلغ', 'Enter the amount')} />
                  <span className="cp-price-unit">$</span>
                </div>
              </div>
            </fieldset>

            <div className="cp-submit">
              {errors.length > 0 && <ul className="alert alert--error" role="alert">{errors.map(message => <li key={message}>{message}</li>)}</ul>}
              {checkPosts && (
                <div className="alert alert--warning" role="alert">
                  <p>{tr('ربما حُفظ طلبك السابق بالتفاصيل الأصلية. تحقّق من طلباتك قبل نشر طلب آخر.', 'Your earlier request may already be saved with its original details. Check My Posts before publishing another request.')}</p>
                  <Link to="/client/posts">{tr('عرض طلباتي', 'View My Posts')}</Link>
                </div>
              )}
              <button type="submit" className="cp-publish" disabled={pending || locating || (!unconfirmed && !categories.data?.length)}>
                <SendIcon />
                {pending ? tr('جارٍ النشر…', 'Posting…') : unconfirmed ? tr('إعادة محاولة النشر', 'Retry posting') : tr('نشر الطلب', 'Post request')}
              </button>
            </div>
          </div>

          <div className="cp-side">
            <LocationFields
              locating={locating}
              onLocatingChange={setLocating}
              disabled={pending}
              legend={tr('موقعك (اختياري)', 'Your location (optional)')}
            />

            <fieldset className="cp-card" disabled={pending}>
              <legend className="cp-card-title"><ClockIcon />{tr('الجدول الزمني', 'Schedule')}</legend>
              <div className="cp-timing">
                <label className="cp-timing-option">
                  <input type="radio" name="timing_type" value="asap" checked={timing === 'asap'} onChange={() => setTiming('asap')} />
                  <strong><BoltIcon />{tr('عاجل الآن', 'Urgent now')}</strong>
                  <small>{tr('أريد تنفيذ الطلب في أقرب وقت ممكن', 'I want it done as soon as possible')}</small>
                </label>
                <label className="cp-timing-option">
                  <input type="radio" name="timing_type" value="scheduled" checked={timing === 'scheduled'} onChange={() => setTiming('scheduled')} />
                  <strong><CalendarIcon />{tr('محدد لاحقًا', 'Scheduled')}</strong>
                  <small>{tr('أختار تاريخ ووقت محدد', 'I pick a specific date and time')}</small>
                </label>
              </div>
              <WhenPicker key={timing} timing={timing === 'scheduled' ? 'scheduled' : 'asap'} />
            </fieldset>

            <p className="cp-info"><InfoIcon />{tr('لن تدفع شيئًا حتى تختار عرضًا، ويمكنك إلغاء الطلب مجانًا ما دام مفتوحًا.', "You pay nothing until you choose an offer, and you can cancel for free while the request is open.")}</p>
          </div>
        </form>
      </PageBody>
    </>
  )
}
