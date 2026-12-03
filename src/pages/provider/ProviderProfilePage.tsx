import { useOwnProviderProfile } from '../../features/provider/profile/profile.queries'
import { ProfileEditor } from '../../features/provider/profile/ProfileEditor'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function ProviderProfilePage() {
  const { query, accountId, profileId } = useOwnProviderProfile()
  return (
    <>
      <h1>My profile</h1>
      {!profileId ? <p role="status">Your profile is currently unavailable.</p>
        : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? query.isPaused ? <p role="status">Waiting for a connection.</p> : <ContentSkeleton label="Loading your profile…" rows={1} />
        : <>
            {query.isFetching && <p role="status">Refreshing profile…</p>}
            <ProfileEditor key={accountId + ':' + profileId} accountId={accountId} profile={query.data} />
            <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Reload profile</button>
          </>}
    </>
  )
}
