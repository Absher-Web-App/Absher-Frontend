import type { ReactNode } from 'react'
import { PostActivity } from '../jobs/PostActivity'

export function PostLifecycleSlot({ postId, info }: { postId: string; info: ReactNode }) {
  return <PostActivity key={postId} postId={postId} info={info} />
}
