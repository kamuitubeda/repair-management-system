import type { ApiResponse, User } from '~/types'

export function useAuth() {
  const { token, setToken } = useToken()
  const user = useState<User | null>('auth:user', () => null)
  const api = useApi()

  async function login(email: string, password: string) {
    const res = await api<ApiResponse<{ token: string, user: User }>>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setToken(res.data.token)
    await fetchMe()
  }

  async function fetchMe() {
    if (!token.value) return null
    const res = await api<ApiResponse<User>>('/auth/me')
    user.value = res.data
    return user.value
  }

  function logout() {
    setToken(null)
    user.value = null
    return navigateTo('/login')
  }

  return { token, setToken, user, isLoggedIn: computed(() => !!token.value), login, logout, fetchMe }
}
