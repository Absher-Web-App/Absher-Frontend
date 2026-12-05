import { useOwnProviderProfile } from '../../features/provider/profile/profile.queries'
import { ProfileEditor } from '../../features/provider/profile/ProfileEditor'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { VerificationUpload } from '../../features/provider/profile/VerificationUpload'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { PageBody, PageHero, RefreshButton } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function ProviderProfilePage() {
  const { query, accountId, profileId } = useOwnProviderProfile()
  const ready = Boolean(profileId && query.data && !query.isError)
  return (
    <>
      <PageHero
        image={heroImages.provider}
        title="ملفي الشخصي"
        subtitle="هذا ما يراه العملاء عند مقارنة عرضك بعروض الآخرين، فاجعل نبذتك واضحة ومقنعة."
        back={{ to: '/provider', label: 'لوحتي' }}
      />
      <PageBody className="app-narrow">
        {!profileId ? <p className="alert alert--info" role="status">ملفك الشخصي غير متاح حاليًا.</p>
          : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
          : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">بانتظار الاتصال…</p> : <ContentSkeleton label="جارٍ تحميل ملفك…" rows={1} />
          : <>
              {query.isFetching && <p className="alert alert--loading" role="status">جارٍ تحديث الملف…</p>}
              <VerificationUpload key={'verification:' + accountId + ':' + profileId} accountId={accountId} profileId={profileId} verification={query.data.verification} />
              <ProfileEditor key={accountId + ':' + profileId} accountId={accountId} profile={query.data} />
            </>}
        {ready && (
          <div className="app-pager">
            <RefreshButton busy={query.isFetching} label="إعادة تحميل الملف" onClick={() => void query.refetch()} />
          </div>
        )}
      </PageBody>
    </>
  )
}
