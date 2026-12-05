import type { ReactNode } from 'react'
import { useClientAccount } from '../../features/client/profile/profile.queries'
import { useLang } from '../../shared/i18n/i18n'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { EmptyState, HomeIcon, PageBody, PageHero, PhoneIcon, RefreshButton, UserIcon } from '../../layouts/PageParts'
import './ClientProfilePage.css'

const formatDate = (value: string, locale: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale, { dateStyle: 'long' })
}

function Field({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="client-profile-field">
      <dt>{icon}{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

const MailIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
  </svg>
)

export function ClientProfilePage() {
  const { locale, tr } = useLang()
  const account = useClientAccount()
  const data = account.data

  return (
    <>
      <PageHero
        title={tr('الملف الشخصي', 'Profile')}
        subtitle={tr('معلومات حسابك كما سجّلتها في أبشر.', 'Your account details as registered with Absher.')}
        back={{ to: '/client/home', label: tr('الرئيسية', 'Home') }}
      />
      <PageBody className="app-narrow">
        {account.isPending && <ContentSkeleton label={tr('جارٍ تحميل ملفك…', 'Loading your profile…')} rows={1} />}
        {account.isError && (
          <EmptyState role="alert" title={tr('تعذّر تحميل ملفك الشخصي.', "Couldn't load your profile.")}>
            <button type="button" className="landing-button landing-button-navy" disabled={account.isFetching} onClick={() => void account.refetch()}>
              {account.isFetching ? tr('جارٍ إعادة المحاولة…', 'Retrying…') : tr('إعادة المحاولة', 'Try again')}
            </button>
          </EmptyState>
        )}
        {data && (
          <section className="app-card client-profile" aria-labelledby="client-profile-name">
            <header className="client-profile-head">
              {data.avatarUrl
                ? <img className="client-profile-avatar" src={data.avatarUrl} alt="" width={72} height={72} />
                : <span className="client-profile-avatar" aria-hidden="true">{data.fullName.trim().charAt(0) || tr('؟', '?')}</span>}
              <div>
                <h2 id="client-profile-name">{data.fullName}</h2>
                <p>{tr('عميل منذ', 'Client since')} {formatDate(data.createdAt, locale)}</p>
              </div>
            </header>
            <dl className="client-profile-fields">
              <Field icon={<UserIcon />} label={tr('الاسم الكامل', 'Full name')}>{data.fullName}</Field>
              <Field icon={<MailIcon />} label={tr('البريد الإلكتروني', 'Email')}><bdi>{data.email}</bdi></Field>
              <Field icon={<PhoneIcon />} label={tr('رقم الجوال', 'Mobile number')}><bdi dir="ltr">{data.phone}</bdi></Field>
              <Field icon={<HomeIcon />} label={tr('المدينة', 'City')}>{data.city || '—'}</Field>
            </dl>
          </section>
        )}
        {data && (
          <div className="app-pager">
            <RefreshButton busy={account.isFetching} label={tr('إعادة تحميل الملف', 'Reload profile')} onClick={() => void account.refetch()} />
          </div>
        )}
      </PageBody>
    </>
  )
}
