<script setup lang="ts">
import { Loader2Icon, WrenchIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

definePageMeta({ layout: 'auth', public: true })

const { login } = useAuth()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const errors = ref<Record<string, string>>({})
const message = ref('')
const loading = ref(false)

async function submit() {
  loading.value = true
  errors.value = {}
  message.value = ''
  try {
    await login(form.email, form.password)
    await navigateTo((route.query.redirect as string) || '/')
  }
  catch (err) {
    const e = toApiError(err)
    errors.value = e.errors
    message.value = e.message
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-sm space-y-6">
    <div class="flex flex-col items-center gap-2 text-center">
      <div class="size-11 rounded-xl bg-primary text-primary-foreground grid place-items-center">
        <WrenchIcon class="size-5" />
      </div>
      <h1 class="text-xl font-semibold">
        Repair Management System
      </h1>
      <p class="text-sm text-muted-foreground">
        Pelaporan &amp; perbaikan kerusakan aset
      </p>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Masuk</CardTitle>
        <CardDescription>Gunakan email dan password akun Anda.</CardDescription>
      </CardHeader>
      <CardContent>
        <form class="space-y-4" novalidate @submit.prevent="submit">
          <div
            v-if="message && !Object.keys(errors).length"
            class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {{ message }}
          </div>

          <div class="space-y-2">
            <Label for="email">Email</Label>
            <Input
              id="email" v-model="form.email" type="email" autocomplete="username"
              placeholder="nama@instansi.ac.id" :aria-invalid="!!errors.email"
            />
            <p v-if="errors.email" class="text-xs text-destructive">
              {{ errors.email }}
            </p>
          </div>

          <div class="space-y-2">
            <Label for="password">Password</Label>
            <Input
              id="password" v-model="form.password" type="password" autocomplete="current-password"
              :aria-invalid="!!errors.password"
            />
            <p v-if="errors.password" class="text-xs text-destructive">
              {{ errors.password }}
            </p>
          </div>

          <Button type="submit" class="w-full" :disabled="loading">
            <Loader2Icon v-if="loading" class="animate-spin" />
            Masuk
          </Button>
        </form>
      </CardContent>
    </Card>
  </div>
</template>
