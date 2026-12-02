import { PostActivity } from '../jobs/PostActivity'

export function PostLifecycleSlot({ postId }: { postId: string }) {
  return <PostActivity key={postId} postId={postId} />
}
