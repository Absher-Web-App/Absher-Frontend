import type {
  ProviderProfileSource,
  PublicProviderProfile,
} from '../features/client/providers/providers.types.ts'
import { mockDelay } from './mockDelay.ts'

export const mockProviderProfiles = {
  omar: {
    id: 'provider-1',
    displayName: 'Omar',
    city: 'Riyadh',
    bio: 'I handle parcel pickup and local deliveries across Riyadh.',
    photoUrl: new URL('./assets/omar-profile.webp', import.meta.url).href,
    avgRating: 4.8,
    completedJobsCount: 24,
  },
  samir: {
    id: 'provider-2',
    displayName: 'Samir',
    city: 'Riyadh',
    bio: 'I take on small repair and installation jobs.',
    photoUrl: null,
    avgRating: 4.2,
    completedJobsCount: 10,
  },
  noura: {
    id: 'provider-3',
    displayName: 'Noura',
    city: 'Riyadh',
    bio: 'I assemble furniture and help set up home offices.',
    photoUrl: null,
    avgRating: 4.9,
    completedJobsCount: 31,
  },
  yousef: {
    id: 'provider-4',
    displayName: 'Yousef',
    city: 'Riyadh',
    bio: null,
    photoUrl: null,
    avgRating: null,
    completedJobsCount: 0,
  },
  lina: {
    id: 'provider-5',
    displayName: 'Lina',
    city: 'Riyadh',
    bio: 'I help with furniture assembly and household maintenance.',
    photoUrl: null,
    avgRating: 4.5,
    completedJobsCount: 24,
  },
} satisfies Record<string, PublicProviderProfile>

export const mockProviderProfile: ProviderProfileSource = async (providerId, signal) => {
  await mockDelay(signal)

  if (providerId === 'provider-error') {
    throw new Error('Could not load provider profile.')
  }

  return Object.values(mockProviderProfiles).find(({ id }) => id === providerId) ?? null
}
