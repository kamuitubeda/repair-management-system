<script setup lang="ts">
import { ChevronDownIcon, LayoutDashboardIcon, LogOutIcon, WrenchIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const { user, logout } = useAuth()
const initials = computed(() =>
  (user.value?.name ?? '?').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase(),
)
</script>

<template>
  <div class="min-h-svh flex bg-muted/30">
    <aside class="hidden md:flex w-60 shrink-0 flex-col border-r bg-background">
      <div class="h-14 flex items-center gap-2 px-5 border-b">
        <div class="size-8 rounded-md bg-primary text-primary-foreground grid place-items-center">
          <WrenchIcon class="size-4" />
        </div>
        <div class="leading-tight">
          <p class="font-semibold text-sm">RMS</p>
          <p class="text-xs text-muted-foreground">Repair Management</p>
        </div>
      </div>
      <nav class="p-3 space-y-1">
        <NuxtLink
          to="/"
          class="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
          active-class="bg-muted font-medium"
        >
          <LayoutDashboardIcon class="size-4" />
          Manajemen SLA
        </NuxtLink>
      </nav>
    </aside>

    <div class="flex-1 min-w-0 flex flex-col">
      <header class="h-14 border-b bg-background flex items-center justify-between px-4 md:px-6">
        <p class="text-sm text-muted-foreground">
          Sistem Pelaporan Kerusakan Aset
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" class="gap-2">
              <span class="size-7 rounded-full bg-primary text-primary-foreground grid place-items-center text-xs">
                {{ initials }}
              </span>
              <span class="hidden sm:inline text-sm">{{ user?.name }}</span>
              <ChevronDownIcon class="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuLabel>
              <p class="font-medium">{{ user?.name }}</p>
              <p class="text-xs text-muted-foreground font-normal">{{ user?.roleName }}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" @click="logout">
              <LogOutIcon class="size-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <main class="flex-1 p-4 md:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
