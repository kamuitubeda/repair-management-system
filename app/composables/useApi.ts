import type { ApiError } from '~/types'

/** Klien HTTP ke RMS API, otomatis menyertakan token JWT. */
export function useApi() {
  const config = useRuntimeConfig()
  const { token, setToken } = useToken()

  return $fetch.create({
    baseURL: config.public.apiBase as string,
    onRequest({ options }) {
      if (token.value) options.headers.set('Authorization', `Bearer ${token.value}`)
    },
    onResponseError({ response }) {
      // Token kedaluwarsa / tidak valid -> paksa login ulang
      if (response.status === 401 && token.value) {
        setToken(null)
        useState('auth:user').value = null
        navigateTo('/login')
      }
    },
  })
}

/** Menormalkan error dari $fetch menjadi bentuk yang mudah dipakai UI. */
export function toApiError(err: unknown): ApiError {
  const e = err as { status?: number, statusCode?: number, data?: { message?: string, errors?: Record<string, string>, data?: { errors?: Record<string, string> } } }
  const status = e?.status ?? e?.statusCode ?? 0
  return {
    status,
    message: e?.data?.message ?? (status === 0 ? 'Tidak dapat terhubung ke server API.' : 'Terjadi kesalahan.'),
    errors: e?.data?.errors ?? e?.data?.data?.errors ?? {},
  }
}
