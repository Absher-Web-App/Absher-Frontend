import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import '../details/AcceptOfferDialog.css'
import './DemoCardDialog.css'

/*
 * Demo only: a card form shown after a request is posted, so the demo shows where payment would go.
 * Nothing is sent anywhere and nothing is stored; the digits live in this component's state until it
 * closes. Loaded only when the app runs on the mock API (see PostDetailsPage).
 */

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const Icon = ({ children, size = 20 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const CardIcon = () => <Icon size={30}><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6.5 15h4" /></Icon>
const CheckIcon = () => <Icon size={30}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>

const digits = (value: string) => value.replace(/\D/g, '')

function luhn(number: string) {
  let sum = 0
  for (let i = 0; i < number.length; i++) {
    let digit = Number(number[number.length - 1 - i])
    if (i % 2 === 1) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
    sum += digit
  }
  return sum % 10 === 0
}

function brandOf(number: string) {
  if (/^4/.test(number)) return 'Visa'
  if (/^(5[1-5]|2[2-7])/.test(number)) return 'Mastercard'
  if (/^3[47]/.test(number)) return 'Amex'
  return null
}

export default function DemoCardDialog({ amount, onClose }: { amount: number; onClose: () => void }) {
  const { lang, tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [phase, setPhase] = useState<'form' | 'processing' | 'done'>('form')
  const total = `${price.format(amount)}$`
  const brand = brandOf(digits(number))

  useEffect(() => {
    const element = dialog.current
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut it at once.
    if (element && !element.open) {
      if (typeof element.showModal === 'function') element.showModal()
      else element.setAttribute('open', '')
    }
    return () => window.clearTimeout(timer.current)
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const card = digits(number)
    const problems: string[] = []
    if (!name.trim()) problems.push(tr('اكتب الاسم كما يظهر على البطاقة.', 'Enter the name as it appears on the card.'))
    if (card.length < 13 || card.length > 19 || !luhn(card)) problems.push(tr('رقم البطاقة غير صحيح.', 'The card number is not valid.'))
    setErrors(problems)
    if (problems.length) return
    setPhase('processing')
    timer.current = window.setTimeout(() => setPhase('done'), 1200)
  }

  const last4 = digits(number).slice(-4)

  return (
    <dialog ref={dialog} className="accept-dialog card-dialog" aria-labelledby="card-dialog-title"
      onClose={onClose} onCancel={event => { if (phase === 'processing') event.preventDefault() }}
      onClick={event => { if (event.target === event.currentTarget && phase !== 'processing') onClose() }}>
      {phase === 'done' ? <>
        <span className="accept-dialog-icon" aria-hidden="true"><CheckIcon /></span>
        <h2 id="card-dialog-title">{tr('تم حفظ البطاقة', 'Card saved')}</h2>
        <p className="card-dialog-lead" role="status">{lang === 'ar'
          ? <>ستُستخدم البطاقة المنتهية بـ <bdi dir="ltr">•••• {last4}</bdi> لحجز مبلغ العرض عند قبولك له، بحد أقصى <bdi dir="ltr">{total}</bdi>.</>
          : <>The card ending in <bdi dir="ltr">•••• {last4}</bdi> will hold the offer amount when you accept one, up to <bdi dir="ltr">{total}</bdi>.</>}</p>
        <div className="accept-dialog-actions">
          <button type="button" className="accept-dialog-confirm" autoFocus onClick={onClose}>{tr('تم', 'Done')}</button>
        </div>
      </> : <>
        <span className="accept-dialog-icon" aria-hidden="true"><CardIcon /></span>
        <h2 id="card-dialog-title">{tr('بيانات الدفع', 'Payment details')}</h2>
        <p className="card-dialog-lead">{lang === 'ar'
          ? <>أضف بطاقتك ليُحجز مبلغ العرض الذي تختاره (حتى <bdi dir="ltr">{total}</bdi>). لن يُخصم شيء الآن.</>
          : <>Add your card to hold the offer you choose (up to <bdi dir="ltr">{total}</bdi>). Nothing is charged now.</>}</p>

        <form className="card-dialog-form" onSubmit={submit} noValidate>
          <fieldset disabled={phase === 'processing'}>
            <div className="card-dialog-field">
              <label htmlFor="card-name">{tr('الاسم على البطاقة', 'Name on card')}</label>
              <input id="card-name" autoComplete="off" value={name} onChange={event => setName(event.target.value)}
                placeholder={tr('مثال: أحمد محمد', 'e.g. Ahmad Mohammad')} />
            </div>

            <div className="card-dialog-field">
              <label htmlFor="card-number">{tr('رقم البطاقة', 'Card number')}</label>
              <div className="card-dialog-number">
                <input id="card-number" dir="ltr" inputMode="numeric" autoComplete="off" value={number}
                  placeholder="0000 0000 0000 0000"
                  onChange={event => setNumber(digits(event.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '))} />
                {brand && <span className="card-dialog-brand">{brand}</span>}
              </div>
            </div>
          </fieldset>

          {errors.length > 0 && <ul className="alert alert--error card-dialog-errors" role="alert">{errors.map(message => <li key={message}>{message}</li>)}</ul>}

          <div className="accept-dialog-actions">
            <button type="submit" className="accept-dialog-confirm" disabled={phase === 'processing'}>
              {phase === 'processing' ? tr('جارٍ التحقق…', 'Verifying…') : tr('حفظ البطاقة', 'Save card')}
            </button>
            <button type="button" className="accept-dialog-cancel" disabled={phase === 'processing'} onClick={onClose}>{tr('لاحقًا', 'Later')}</button>
          </div>
        </form>
      </>}
    </dialog>
  )
}
