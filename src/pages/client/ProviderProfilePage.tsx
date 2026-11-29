import { useParams } from 'react-router'

export function ProviderProfilePage() {
  const { providerId } = useParams()

  return (
    <>
      <h1>Provider Profile</h1>
      <p>Provider ID: {providerId}</p>
    </>
  )
}
