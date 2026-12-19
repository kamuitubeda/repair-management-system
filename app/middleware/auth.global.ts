export default defineNuxtRouteMiddleware(async (to) => {
  const { token, setToken, user, fetchMe } = useAuth()
  const isPublic = to.meta.public === true

  if (!token.value) {
    return isPublic ? undefined : navigateTo({ path: '/login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} })
  }
  if (isPublic) return navigateTo('/')

  if (!user.value) {
    try {
      await fetchMe()
    }
    catch {
      setToken(null)
      return navigateTo('/login')
    }
  }
})
