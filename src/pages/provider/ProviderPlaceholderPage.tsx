import { useParams } from 'react-router'

// Route scaffolding only; feature owners replace each usage as its task is implemented.
export function ProviderPlaceholderPage({ title }: { title: string }) {
  const { postId } = useParams()

  return (
    <>
      <h1>{title}</h1>
      {postId && <p>Post reference: {postId}</p>}
      <p>This feature is not available yet.</p>
    </>
  )
}
