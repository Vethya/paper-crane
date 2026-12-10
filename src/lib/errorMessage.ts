// A message to show the user for a failed request. fetch rejects with a
// TypeError ("Failed to fetch") when the network is down.
export function errorMessage(err: unknown, fallback: string) {
  if (err instanceof TypeError) return 'Network error. Please try again.'
  return err instanceof Error && err.message ? err.message : fallback
}
