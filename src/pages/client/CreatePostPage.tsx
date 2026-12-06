import { useRef, useState, type FormEvent } from 'react'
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
import { Skeleton } from '../../shared/ui/Skeleton'
import { ShieldIcon } from '../../features/landing/components/LandingIcons'
import { InfoIcon, PageBody, PageHero } from '../../layouts/PageParts'

function CategoryPicker() {
  const { lang, tr } = useLang()
  const { data, isFetching, isPaused, refetch } = useCategories()

  if (!data) {
    if (isPaused) return <p className="alert alert--loading" role="status">{tr('بانتظار الاتصال لتحميل الفئات…', 'Waiting for a connection to load categories…')}</p>
    if (isFetching) {
      return (
        <div className="app-choices" role="status" aria-label={tr('جارٍ تحميل الفئات…', 'Loading categories…')}>
          {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} style={{ height: 64, borderRadius: 12 }} />)}
        </div>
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
    <div className="app-choices" role="radiogroup" aria-label={tr('فئة الخدمة', 'Service category')}>
      {data.map(category => (
        <label key={category.id} className="app-choice">
          <input type="radio" name="categoryId" value={category.id} required />
          {lang === 'en' ? category.nameEn : category.nameAr || category.nameEn}
        </label>
      ))}
    </div>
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
        title={tr('اطلب خدمة جديدة', 'Request a new service')}
        subtitle={tr('صف مهمتك وحدّد ميزانيتك، وسيتنافس مزودو الخدمة القريبون منك على تقديم أفضل العروض.', 'Describe your task and set your budget, and nearby providers will compete to send you the best offers.')}
        back={{ to: '/client', label: tr('طلباتي', 'My requests') }}
      />

      <PageBody className="app-split">
        <form className="app-form" onSubmit={submit} onChange={editPublication} noValidate={unconfirmed} aria-label={tr('تفاصيل الطلب', 'Request details')}>
          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">1</span>{tr('ما الخدمة التي تحتاجها؟', 'What service do you need?')}</legend>
            <CategoryPicker />
          </fieldset>

          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">2</span>{tr('صف المهمة', 'Describe the task')}</legend>
            <label className="app-field">
              {tr('وصف المهمة', 'Task description')}
              <span className="app-field-hint">{tr('اذكر ما يلزم إنجازه بدقة، وأي تفاصيل تساعد المزوّد على تسعير عرضه.', 'Say exactly what needs doing, plus any details that help providers price their offer.')}</span>
              <textarea name="description" required rows={5} />
            </label>
          </fieldset>

          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">3</span>{tr('الميزانية والتوقيت', 'Budget and timing')}</legend>
            <div className="app-fields">
              <label className="app-field">
                {tr('السعر الأقصى', 'Maximum price')}
                <span className="app-affix">
                  <input name="max_price" inputMode="decimal" dir="ltr" required />
                  <span className="app-affix-sign" aria-hidden="true">$</span>
                </span>
              </label>
              <div className="app-field">
                <span id="timing-label">{tr('التوقيت', 'Timing')}</span>
                <div className="app-segment" role="radiogroup" aria-labelledby="timing-label">
                  <label>
                    <input type="radio" name="timing_type" value="asap" checked={timing === 'asap'} onChange={() => setTiming('asap')} />
                    {tr('بأسرع وقت', 'As soon as possible')}
                  </label>
                  <label>
                    <input type="radio" name="timing_type" value="scheduled" checked={timing === 'scheduled'} onChange={() => setTiming('scheduled')} />
                    {tr('مجدول', 'Scheduled')}
                  </label>
                </div>
              </div>
              <label className="app-field app-field-wide">
                {timing === 'asap' ? tr('آخر موعد لاستقبال العروض', 'Deadline for offers') : tr('موعد التنفيذ', 'Service time')}
                <span className="app-field-hint">{tr('بالتوقيت المحلي لجهازك.', "In your device's local time.")}</span>
                <input key={timing} type="datetime-local" name="localTime" required />
              </label>
            </div>
          </fieldset>

          <LocationFields
            locating={locating}
            onLocatingChange={setLocating}
            disabled={pending}
            legend={<><span className="app-step-number">4</span>{tr('أين تُنفَّذ الخدمة؟', 'Where is the service needed?')}</>}
          />

          {errors.length > 0 && <ul className="alert alert--error" role="alert">{errors.map(message => <li key={message}>{message}</li>)}</ul>}
          {checkPosts && (
            <div className="alert alert--warning" role="alert">
              <p>{tr('ربما حُفظ طلبك السابق بالتفاصيل الأصلية. تحقّق من طلباتك قبل نشر طلب آخر.', 'Your earlier request may already be saved with its original details. Check My Posts before publishing another request.')}</p>
              <Link to="/client/posts">{tr('عرض طلباتي', 'View My Posts')}</Link>
            </div>
          )}

          <div className="app-form-submit">
            <p>{tr('بعد النشر ستصلك العروض في صفحة الطلب، ولن تدفع شيئًا حتى تختار عرضًا.', "Once posted, offers arrive on the request page. You pay nothing until you choose one.")}</p>
            <button type="submit" className="app-btn app-btn-lime" disabled={pending || locating || (!unconfirmed && !categories.data?.length)}>
              {pending ? tr('جارٍ النشر…', 'Posting…') : unconfirmed ? tr('إعادة محاولة النشر', 'Retry posting') : tr('نشر الطلب', 'Post request')}
            </button>
          </div>
        </form>

        <aside className="app-stack app-sticky" aria-label={tr('كيف يعمل الطلب', 'How requests work')}>
          <section className="app-card">
            <h2 className="app-card-title">{tr('كيف يعمل؟', 'How it works')}</h2>
            <ol className="app-how">
              <li><div><strong>{tr('انشر طلبك', 'Post your request')}</strong><span>{tr('حدّد الخدمة والميزانية والموعد المناسب لك.', 'Choose the service, budget and time that suit you.')}</span></div></li>
              <li><div><strong>{tr('قارن العروض', 'Compare offers')}</strong><span>{tr('يرسل المزودون أسعارهم، وتطّلع على ملف كل منهم.', 'Providers send their prices, and you can view each profile.')}</span></div></li>
              <li><div><strong>{tr('اختر الأنسب', 'Choose the best fit')}</strong><span>{tr('يُحجز المبلغ بأمان حتى تتم المهمة.', 'The amount is held securely until the task is done.')}</span></div></li>
              <li><div><strong>{tr('أكمل وقيّم', 'Complete and rate')}</strong><span>{tr('عند انتهاء المهمة أكّدها وقيّم المزوّد.', 'When the task is done, confirm it and rate the provider.')}</span></div></li>
            </ol>
          </section>
          <p className="app-note"><ShieldIcon />{tr('لا يظهر رقمك ولا عنوانك التفصيلي إلا للمزوّد الذي تختار عرضه.', 'Your number and exact address are shown only to the provider whose offer you accept.')}</p>
          <p className="app-note"><InfoIcon />{tr('يمكنك إلغاء الطلب مجانًا ما دام مفتوحًا ولم تختر أي عرض.', 'You can cancel for free while the request is open and no offer is accepted.')}</p>
        </aside>
      </PageBody>
    </>
  )
}
