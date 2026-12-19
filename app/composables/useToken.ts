/**
 * Token JWT dibagikan lewat useState (satu sumber kebenaran) dan
 * disimpan di cookie supaya tetap ada setelah halaman di-refresh.
 */
export function useToken() {
  const cookie = useCookie<string | null>('rms_token', { maxAge: 60 * 60 * 8, sameSite: 'lax' })
  const token = useState<string | null>('auth:token', () => cookie.value ?? null)

  function setToken(value: string | null) {
    token.value = value
    cookie.value = value
  }

  return { token: readonly(token), setToken }
}
