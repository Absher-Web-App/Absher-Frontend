import type { ComponentType } from 'react'
import type { PostStatus } from './posts.types'

export type JobLifecyclePanelProps = {
  postId: string
  status: PostStatus
}

// FE2 supplies this named export. Until it lands, the owned post can still be viewed.
const jobs = import.meta.glob<{ JobLifecyclePanel: ComponentType<JobLifecyclePanelProps> }>(
  '../jobs/JobLifecyclePanel.tsx',
  { eager: true },
)
const JobLifecyclePanel = jobs['../jobs/JobLifecyclePanel.tsx']?.JobLifecyclePanel

export function PostLifecycleSlot(props: JobLifecyclePanelProps) {
  return JobLifecyclePanel ? <JobLifecyclePanel key={props.postId} {...props} /> : null
}
