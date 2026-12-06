import { useOwnProviderProfile } from '../../features/provider/profile/profile.queries'
import { ProfileEditor } from '../../features/provider/profile/ProfileEditor'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { VerificationUpload } from '../../features/provider/profile/VerificationUpload'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { useLang } from '../../shared/i18n/i18n'
import { PageBody, PageHero, RefreshButton } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function ProviderProfilePage() {
  const { tr } = useLang()
  const { query, accountId, profileId } = useOwnProviderProfile()
  const ready = Boolean(profileId && query.data && !query.isError)
  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={tr('ملفي الشخصي', 'My profile')}
        subtitle={tr('هذا ما يراه العملاء عند مقارنة عرضك بعروض الآخرين، فاجعل نبذتك واضحة ومقنعة.', 'This is what clients see when they compare your offer with others, so make your bio clear and convincing.')}
        back={{ to: '/provider', label: tr('لوحتي', 'Dashboard') }}
      />
      <PageBody className="app-narrow">
        {!profileId ? <p className="alert alert--info" role="status">{tr('ملفك الشخصي غير متاح حاليًا.', 'Your profile is not available right now.')}</p>
          : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
          : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">{tr('بانتظار الاتصال…', 'Waiting for a connection…')}</p>
            : <ContentSkeleton label={tr('جارٍ تحميل ملفك…', 'Loading your profile…')} rows={1} />
          : <>
              {query.isFetching && <p className="alert alert--loading" role="status">{tr('جارٍ تحديث الملف…', 'Updating your profile…')}</p>}
              <ProfileEditor key={accountId + ':' + profileId} accountId={accountId} profile={query.data} />
              <VerificationUpload key={'verification:' + accountId + ':' + profileId} accountId={accountId} profileId={profileId} verification={query.data.verification} />
            </>}
        {ready && (
          <div className="app-pager">
            <RefreshButton busy={query.isFetching} label={tr('إعادة تحميل الملف', 'Reload profile')} onClick={() => void query.refetch()} />
          </div>
        )}
      </PageBody>
    </>
  )
}
