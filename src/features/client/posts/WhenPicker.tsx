import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import './WhenPicker.css'

/*
 * A simple replacement for the browser's date-time box, which many older users find hard to use.
 * The day is a big button with a default already chosen ("another day" opens a plain date box);
 * the time is typed as hour and minute with a ص / م choice. The form receives one local "YYYY-MM-DDTHH:mm" value.
 */

const pad = (value: number) => String(value).padStart(2, '0')
const localValue = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
const dateValue = (date: Date) => localValue(date).slice(0, 10)

// Arabic keyboards type ٠–٩ (or Persian ۰–۹); turn them into 0–9 and drop anything else.
const digitsOnly = (text: string) =>
  text.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\D/g, '')

const deadlines = [1, 3, 6, 12, 24] as const

function addDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return dateValue(date)
}

/*
 * The value the form submits. React never re-applies it on its own re-renders (a hidden input's value
 * and default value are the same attribute), so a publish retry sends exactly what was there before.
 */
function FormValue({ value }: { value: string }) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (input.current) input.current.value = value }, [value])
  return <input ref={input} type="hidden" name="localTime" />
}

function Choice({ name, checked, onChange, children }: { name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className="when-choice">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      {children}
    </label>
  )
}

/** Deadline for offers on an ASAP request: "within 1 / 3 / 6 / 12 / 24 hours". */
function DeadlinePicker() {
  const { tr } = useLang()
  // The deadline counts from the moment a choice is made.
  const [{ hours, at }, setDeadline] = useState(() => ({ hours: 3, at: Date.now() }))
  const value = localValue(new Date(at + hours * 3_600_000))
  const label = (count: number) => count === 1 ? tr('خلال ساعة', 'Within 1 hour')
    : count === 24 ? tr('خلال يوم', 'Within a day')
    // Arabic counts 3–10 take the plural (ساعات), 11 and up the singular (ساعة).
    : tr(`خلال ${count} ${count <= 10 ? 'ساعات' : 'ساعة'}`, `Within ${count} hours`)
  return (
    <fieldset className="when">
      <legend>{tr('متى تريد أن تُغلق العروض؟', 'When should offers close?')}</legend>
      <div className="when-choices">
        {deadlines.map(count => (
          <Choice key={count} name="when-deadline" checked={hours === count} onChange={() => setDeadline({ hours: count, at: Date.now() })}>{label(count)}</Choice>
        ))}
      </div>
      <FormValue value={value} />
    </fieldset>
  )
}

/** Service time for a scheduled request: a day, then a time of day. */
function SchedulePicker() {
  const { tr, locale } = useLang()
  const [day, setDay] = useState<string>(() => addDays(1))
  const [otherDay, setOtherDay] = useState(false)
  // The client types the time: hour 1–12, minutes 0–59, then morning (ص) or evening (م).
  const [hour, setHour] = useState('')
  const [minute, setMinute] = useState('')
  const [half, setHalf] = useState<'am' | 'pm'>('am')
  // "Now" for the past-time check, refreshed whenever the choice changes.
  const [now, setNow] = useState(() => Date.now())
  const today = addDays(0)
  const days = [
    { value: today, label: tr('اليوم', 'Today') },
    { value: addDays(1), label: tr('غدًا', 'Tomorrow') },
    { value: addDays(2), label: tr('بعد غد', 'Day after tomorrow') },
  ]
  const hourNumber = Number(hour)
  const minuteNumber = minute === '' ? 0 : Number(minute)
  const hourValid = /^\d{1,2}$/.test(hour) && hourNumber >= 1 && hourNumber <= 12
  const minuteValid = minute === '' || (/^\d{1,2}$/.test(minute) && minuteNumber <= 59)
  const time = hourValid && minuteValid ? `${pad((hourNumber % 12) + (half === 'pm' ? 12 : 0))}:${pad(minuteNumber)}` : ''
  const typed = hour !== '' || minute !== ''
  const value = day && time ? `${day}T${time}` : ''
  const past = value !== '' && new Date(value).getTime() <= now
  const summary = value && !past
    ? new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
    : ''

  return (
    <fieldset className="when" onChange={() => setNow(Date.now())}>
      <legend>{tr('متى تريد تنفيذ الخدمة؟', 'When do you need the service?')}</legend>

      <p className="when-step">{tr('أي يوم؟', 'Which day?')}</p>
      <div className="when-choices">
        {days.map(item => (
          <Choice key={item.value} name="when-day" checked={!otherDay && day === item.value} onChange={() => { setOtherDay(false); setDay(item.value) }}>{item.label}</Choice>
        ))}
        <Choice name="when-day" checked={otherDay} onChange={() => setOtherDay(true)}>{tr('يوم آخر', 'Another day')}</Choice>
      </div>
      {otherDay && (
        <label className="when-other">
          {tr('اختر اليوم', 'Pick the day')}
          <input type="date" min={today} value={day} onChange={event => setDay(event.target.value)} />
        </label>
      )}

      <p className="when-step">{tr('أي ساعة؟', 'What time?')}</p>
      <div className="when-choices">
        {/* Written like a clock, hour then minute from left to right: 9 : 30. */}
        <div className="when-clock" dir="ltr">
          <label className="when-number">
            {tr('الساعة', 'Hour')}
            <input inputMode="numeric" dir="ltr" maxLength={2} placeholder="9" value={hour} aria-invalid={hour !== '' && !hourValid}
              onChange={event => setHour(digitsOnly(event.target.value))} />
          </label>
          <span className="when-colon" aria-hidden="true">:</span>
          <label className="when-number">
            {tr('الدقيقة', 'Minute')}
            <input inputMode="numeric" dir="ltr" maxLength={2} placeholder="00" value={minute} aria-invalid={!minuteValid}
              onChange={event => setMinute(digitsOnly(event.target.value))} />
          </label>
        </div>
        <Choice name="when-half" checked={half === 'am'} onChange={() => setHalf('am')}>{tr('صباحًا', 'AM')}</Choice>
        <Choice name="when-half" checked={half === 'pm'} onChange={() => setHalf('pm')}>{tr('مساءً', 'PM')}</Choice>
      </div>
      {typed && !time && <p className="when-warning" role="alert">{tr('اكتب الساعة من 1 إلى 12، والدقائق من 0 إلى 59.', 'Type an hour from 1 to 12 and minutes from 0 to 59.')}</p>}

      {summary && <p className="when-summary" aria-live="polite">{tr('الموعد:', 'Time:')} <strong>{summary}</strong></p>}
      {past && <p className="when-warning" role="alert">{tr('هذا الوقت مضى. اختر وقتًا لاحقًا.', 'That time has passed. Pick a later time.')}</p>}
      <FormValue value={value} />
    </fieldset>
  )
}

export function WhenPicker({ timing }: { timing: 'asap' | 'scheduled' }) {
  return timing === 'asap' ? <DeadlinePicker /> : <SchedulePicker />
}
