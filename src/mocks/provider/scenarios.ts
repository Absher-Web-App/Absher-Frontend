export const providerScenarios = {
  normal: 'Normal', empty: 'Empty feed', feedError: 'Feed failure', profileError: 'Profile failure', detailError: 'Detail failure',
  suspended: 'Suspended provider', duplicate: 'Existing pending offer', cancelled: 'Cancelled offer', rejected: 'Rejected offer',
  expired: 'Expired post', conflict: 'Post changes during submit', suspendOnSubmit: 'Suspended during submit',
  lostResponse: 'Submission succeeds but response is lost', rateLimit: 'Rate limited submission',
} as const
export type ProviderScenario = keyof typeof providerScenarios
