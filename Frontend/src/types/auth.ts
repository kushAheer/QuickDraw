export type AuthMode = 'login' | 'register'

export type User = {
  user_id: number
  username: string
  full_name: string
  email: string
  mobile_number?: string | null
}

export type LoginPayload = { identifier: string; password: string }

export type RegisterPayload = {
  full_name: string
  username: string
  email: string
  mobile_number?: string
  password: string
}

export type AuthResponse = { message: string; user: User }
