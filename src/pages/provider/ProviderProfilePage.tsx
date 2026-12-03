import { useOwnProviderProfile } from '../../features/provider/profile/profile.queries'
import { ProfileEditor } from '../../features/provider/profile/ProfileEditor'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { VerificationUpload } from '../../features/provider/profile/VerificationUpload'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function ProviderProfilePage() {
  const { query, accountId, profileId } = useOwnProviderProfile()
  return (
    <>
      <h1>ملفي الشخصي</h1>
      {!profileId ? <p className="alert alert--info" role="status">ملفك الشخصي غير متاح حاليًا.</p>
        : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">بانتظار الاتصال…</p> : <ContentSkeleton label="جارٍ تحميل ملفك…" rows={1} />
        : <>
            {query.isFetching && <p className="alert alert--loading" role="status">جارٍ تحديث الملف…</p>}
            <VerificationUpload key={'verification:' + accountId + ':' + profileId} accountId={accountId} profileId={profileId} verification={query.data.verification} />
            <ProfileEditor key={accountId + ':' + profileId} accountId={accountId} profile={query.data} />
            <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>إعادة تحميل الملف</button>
          </>}
    </>
  )
}
