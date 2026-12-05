import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../../app/providers/session'
import { getSession } from '../../features/auth/session'
import { useCategories } from '../../features/categories/categories.queries'
import { createPostSchema } from '../../features/client/posts/createPost.schema'
import { createPost } from '../../features/client/posts/posts.api'
import { LocationFields } from '../../shared/map/LocationFields'
import { queryKeys } from '../../shared/lib/queryKeys'
import { Skeleton } from '../../shared/ui/Skeleton'
import { ShieldIcon } from '../../features/landing/components/LandingIcons'
import { InfoIcon, PageBody, PageHero } from '../../layouts/PageParts'

function CategoryPicker() {
  const { data, isFetching, isPaused, refetch } = useCategories()

  if (!data) {
    if (isPaused) return <p className="alert alert--loading" role="status">بانتظار الاتصال لتحميل الفئات…</p>
    if (isFetching) {
      return (
        <div className="app-choices" role="status" aria-label="جارٍ تحميل الفئات…">
          {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} style={{ height: 64, borderRadius: 12 }} />)}
        </div>
      )
    }
    return (
      <div className="app-actions">
        <p className="alert alert--error" role="alert">تعذّر تحميل الفئات.</p>
        <button type="button" className="app-btn app-btn-ghost" onClick={() => { void refetch() }}>إعادة المحاولة</button>
      </div>
    )
  }

  if (!data.length) return <p className="alert alert--info" role="status">لا توجد فئات متاحة حاليًا.</p>

  return (
    <div className="app-choices" role="radiogroup" aria-label="فئة الخدمة">
      {data.map(category => (
        <label key={category.id} className="app-choice">
          <input type="radio" name="categoryId" value={category.id} required />
          {category.nameAr || category.nameEn}
        </label>
      ))}
    </div>
  )
}

export function CreatePostPage() {
  const session = useSession()
  const categories = useCategories()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [locating, setLocating] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [timing, setTiming] = useState('asap')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || locating || session.status !== 'authenticated') return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const parsed = createPostSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(parsed.error.issues.map(issue => issue.message))
      const field = form.elements.namedItem(String(parsed.error.issues[0].path[0]))
      const target = field instanceof RadioNodeList ? field[0] : field
      if (target instanceof HTMLElement) target.focus()
      return
    }
    const category = categories.data?.find(item => item.id === parsed.data.categoryId)
    if (!category) {
      setErrors(['اختر فئة متاحة.'])
      return
    }
    busy.current = true
    setPending(true)
    setErrors([])
    try {
      const { id } = await createPost(parsed.data)
      const current = getSession()
      if (current.status !== 'authenticated' || current.user.id !== session.user.id) return
      void cache.invalidateQueries({ queryKey: queryKeys.clientPosts(current.user.id) })
      if (form.isConnected) navigate('/client/posts/' + encodeURIComponent(id), { state: { published: true } })
    } catch {
      setErrors(['تعذّر تأكيد نشر الطلب. بياناتك ما زالت محفوظة هنا.'])
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return (
    <>
      <PageHero
        title="اطلب خدمة جديدة"
        subtitle="صف مهمتك وحدّد ميزانيتك، وسيتنافس مزودو الخدمة القريبون منك على تقديم أفضل العروض."
        back={{ to: '/client', label: 'طلباتي' }}
      />

      <PageBody className="app-split">
        <form className="app-form" onSubmit={submit} aria-label="تفاصيل الطلب">
          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">1</span>ما الخدمة التي تحتاجها؟</legend>
            <CategoryPicker />
          </fieldset>

          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">2</span>صف المهمة</legend>
            <label className="app-field">
              وصف المهمة
              <span className="app-field-hint">اذكر ما يلزم إنجازه بدقة، وأي تفاصيل تساعد المزوّد على تسعير عرضه.</span>
              <textarea name="description" required rows={5} />
            </label>
          </fieldset>

          <fieldset className="app-form-section" disabled={pending}>
            <legend><span className="app-step-number">3</span>الميزانية والتوقيت</legend>
            <div className="app-fields">
              <label className="app-field">
                السعر الأقصى
                <span className="app-affix">
                  <input name="max_price" inputMode="decimal" dir="ltr" required />
                  <span className="app-affix-sign" aria-hidden="true">$</span>
                </span>
              </label>
              <div className="app-field">
                <span id="timing-label">التوقيت</span>
                <div className="app-segment" role="radiogroup" aria-labelledby="timing-label">
                  <label>
                    <input type="radio" name="timing_type" value="asap" checked={timing === 'asap'} onChange={() => setTiming('asap')} />
                    بأسرع وقت
                  </label>
                  <label>
                    <input type="radio" name="timing_type" value="scheduled" checked={timing === 'scheduled'} onChange={() => setTiming('scheduled')} />
                    مجدول
                  </label>
                </div>
              </div>
              <label className="app-field app-field-wide">
                {timing === 'asap' ? 'آخر موعد لاستقبال العروض' : 'موعد التنفيذ'}
                <span className="app-field-hint">بالتوقيت المحلي لجهازك.</span>
                <input key={timing} type="datetime-local" name="localTime" required />
              </label>
            </div>
          </fieldset>

          <LocationFields
            locating={locating}
            onLocatingChange={setLocating}
            disabled={pending}
            legend={<><span className="app-step-number">4</span>أين تُنفَّذ الخدمة؟</>}
          />

          {errors.length > 0 && <ul className="alert alert--error" role="alert">{errors.map(message => <li key={message}>{message}</li>)}</ul>}

          <div className="app-form-submit">
            <p>بعد النشر ستصلك العروض في صفحة الطلب، ولن تدفع شيئًا حتى تختار عرضًا.</p>
            <button type="submit" className="app-btn app-btn-lime" disabled={pending || locating || !categories.data?.length}>
              {pending ? 'جارٍ النشر…' : 'نشر الطلب'}
            </button>
          </div>
        </form>

        <aside className="app-stack app-sticky" aria-label="كيف يعمل الطلب">
          <section className="app-card">
            <h2 className="app-card-title">كيف يعمل؟</h2>
            <ol className="app-how">
              <li><div><strong>انشر طلبك</strong><span>حدّد الخدمة والميزانية والموعد المناسب لك.</span></div></li>
              <li><div><strong>قارن العروض</strong><span>يرسل المزودون أسعارهم، وتطّلع على ملف كل منهم.</span></div></li>
              <li><div><strong>اختر الأنسب</strong><span>يُحجز المبلغ بأمان حتى تتم المهمة.</span></div></li>
              <li><div><strong>أكمل وقيّم</strong><span>عند انتهاء المهمة أكّدها وقيّم المزوّد.</span></div></li>
            </ol>
          </section>
          <p className="app-note"><ShieldIcon />لا يظهر رقمك ولا عنوانك التفصيلي إلا للمزوّد الذي تختار عرضه.</p>
          <p className="app-note"><InfoIcon />يمكنك إلغاء الطلب مجانًا ما دام مفتوحًا ولم تختر أي عرض.</p>
        </aside>
      </PageBody>
    </>
  )
}
