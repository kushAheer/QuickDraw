const API_URL = import.meta.env.VITE_API_URL || ''

export async function apiClient<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(body.message || body.error || 'Something went wrong. Please try again.')
  }

  return body as T
}
