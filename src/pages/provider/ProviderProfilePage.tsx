import { useOwnProviderProfile } from '../../features/provider/profile/profile.queries'
import { ProfileEditor } from '../../features/provider/profile/ProfileEditor'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { VerificationUpload } from '../../features/provider/profile/VerificationUpload'

export function ProviderProfilePage() {
  const { query, accountId, profileId } = useOwnProviderProfile()
  return (
    <>
      <h1>My profile</h1>
      {!profileId ? <p role="status">Your profile is currently unavailable.</p>
        : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? <p role="status">{query.isPaused ? 'Waiting for a connection.' : 'Loading your profile…'}</p>
        : <>
            {query.isFetching && <p role="status">Refreshing profile…</p>}
            <VerificationUpload key={'verification:' + accountId + ':' + profileId} accountId={accountId} profileId={profileId} verification={query.data.verification} />
            <ProfileEditor key={accountId + ':' + profileId} accountId={accountId} profile={query.data} />
            <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Reload profile</button>
          </>}
    </>
  )
}
