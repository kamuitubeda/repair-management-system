<script setup lang="ts">
/**
 * Dashboard - Mengelola Kebijakan SLA (FR-26)
 * Pimpinan memilih menu -> cek hak akses -> tampil daftar SLA -> pilih aksi
 * (Tambah / Lihat / Ubah / Hapus).
 */
import type { ApiResponse, Option, Permissions, Sla } from '~/types'
import { watchDebounced } from '@vueuse/core'
import {
  ChevronLeftIcon, ChevronRightIcon, EyeIcon, FileClockIcon, LayersIcon, Loader2Icon,
  MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, ShieldAlertIcon, Trash2Icon, XIcon,
} from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

useHead({ title: 'Manajemen SLA · RMS' })

const api = useApi()
const { user } = useAuth()

// ---------- Hak akses ----------
const accessState = ref<'checking' | 'allowed' | 'denied' | 'error'>('checking')
const accessMessage = ref('')
const perms = ref<Permissions>({ view: false, create: false, update: false, delete: false })

async function checkAccess() {
  accessState.value = 'checking'
  try {
    const res = await api<ApiResponse<{ permissions: Permissions }>>(`/access-rights/${user.value!.id}`, {
      query: { module: 'sla' },
    })
    perms.value = res.data.permissions
    accessState.value = 'allowed'
  }
  catch (err) {
    const e = toApiError(err)
    accessState.value = e.status === 403 ? 'denied' : 'error'
    accessMessage.value = e.status === 403 ? 'Anda tidak memiliki hak akses ke Manajemen SLA.' : e.message
  }
}

// ---------- Data master ----------
const categories = ref<Option[]>([])
const priorities = ref<Option[]>([])

async function loadOptions() {
  const res = await api<ApiResponse<{ categories: Option[], priorities: Option[] }>>('/lookups/sla-options')
  categories.value = res.data.categories
  priorities.value = res.data.priorities
}

// ---------- Daftar SLA ----------
const ALL = 'all'
const filters = reactive({ keyword: '', categoryId: ALL, priorityId: ALL, page: 1, limit: 10 })
const items = ref<Sla[]>([])
const meta = ref({ page: 1, limit: 10, total: 0, totalPages: 1 })
const loading = ref(false)

const hasFilter = computed(() => !!filters.keyword || filters.categoryId !== ALL || filters.priorityId !== ALL)

async function loadSlas() {
  loading.value = true
  try {
    const res = await api<ApiResponse<Sla[]>>('/slas', {
      query: {
        keyword: filters.keyword || undefined,
        categoryId: filters.categoryId === ALL ? undefined : filters.categoryId,
        priorityId: filters.priorityId === ALL ? undefined : filters.priorityId,
        page: filters.page,
        limit: filters.limit,
      },
    })
    items.value = res.data
    if (res.meta) meta.value = res.meta
  }
  catch (err) {
    toast.error('Gagal memuat daftar SLA.', { description: toApiError(err).message })
  }
  finally {
    loading.value = false
  }
}

watchDebounced(() => filters.keyword, () => { filters.page = 1; loadSlas() }, { debounce: 350 })
watch(() => [filters.categoryId, filters.priorityId], () => { filters.page = 1; loadSlas() })

function resetFilters() {
  Object.assign(filters, { keyword: '', categoryId: ALL, priorityId: ALL, page: 1 })
}

function goToPage(page: number) {
  filters.page = page
  loadSlas()
}

// ---------- Aksi: Tambah ----------
const formOpen = ref(false)
const formMode = ref<'add' | 'edit'>('add')
const generatedCode = ref('')
const generating = ref(false)
const selected = ref<Sla | null>(null)

/** FR-26.1: generate kode unik, ulangi bila sudah digunakan (maks. 3x). */
async function startAdd() {
  generating.value = true
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const gen = await api<ApiResponse<{ code: string }>>('/codes', { method: 'POST', body: { entity: 'SLA' } })
      const check = await api<ApiResponse<{ exists: boolean }>>(`/slas/codes/${encodeURIComponent(gen.data.code)}`)
      if (!check.data.exists) {
        generatedCode.value = gen.data.code
        formMode.value = 'add'
        selected.value = null
        formOpen.value = true
        return
      }
    }
    toast.error('Generate kode SLA gagal.', { description: 'Kode yang dihasilkan selalu sudah digunakan.' })
  }
  catch (err) {
    toast.error('Generate kode SLA gagal.', { description: toApiError(err).message })
  }
  finally {
    generating.value = false
  }
}

// ---------- Aksi: Lihat / Ubah ----------
const detailOpen = ref(false)
const detailLoading = ref(false)

async function fetchDetail(id: number) {
  const res = await api<ApiResponse<Sla>>(`/slas/${id}`)
  return res.data
}

async function openDetail(sla: Sla) {
  selected.value = sla
  detailOpen.value = true
  detailLoading.value = true
  try {
    selected.value = await fetchDetail(sla.id)
  }
  catch (err) {
    detailOpen.value = false
    toast.error('Gagal memuat detail SLA.', { description: toApiError(err).message })
  }
  finally {
    detailLoading.value = false
  }
}

async function openEdit(sla: Sla) {
  try {
    selected.value = await fetchDetail(sla.id)
    formMode.value = 'edit'
    formOpen.value = true
  }
  catch (err) {
    toast.error('Gagal memuat data SLA.', { description: toApiError(err).message })
  }
}

// ---------- Aksi: Hapus ----------
const deleteOpen = ref(false)
function openDelete(sla: Sla) {
  selected.value = sla
  deleteOpen.value = true
}

function onDeleted() {
  if (items.value.length === 1 && filters.page > 1) filters.page -= 1
  loadSlas()
  loadTotal()
}

function onSaved() {
  loadSlas()
  loadTotal()
}

// ---------- Total keseluruhan (tidak terpengaruh pencarian/filter) ----------
const totalAll = ref<number | null>(null)

async function loadTotal() {
  try {
    const res = await api<ApiResponse<Sla[]>>('/slas', { query: { page: 1, limit: 1 } })
    totalAll.value = res.meta?.total ?? null
  }
  catch {
    // kartu ringkasan tetap menampilkan nilai terakhir
  }
}

// ---------- Init ----------
onMounted(async () => {
  await checkAccess()
  if (accessState.value !== 'allowed') return
  await Promise.all([loadOptions().catch(() => toast.error('Gagal memuat data master.')), loadSlas(), loadTotal()])
})
</script>

<template>
  <div class="space-y-6">
    <!-- Memeriksa hak akses -->
    <div v-if="accessState === 'checking'" class="space-y-4">
      <Skeleton class="h-8 w-56" />
      <div class="grid gap-4 sm:grid-cols-3">
        <Skeleton v-for="i in 3" :key="i" class="h-24" />
      </div>
      <Skeleton class="h-80" />
    </div>

    <!-- Akses ditolak -->
    <Card v-else-if="accessState !== 'allowed'" class="max-w-lg mx-auto mt-10 text-center">
      <CardHeader class="items-center">
        <div class="mx-auto size-12 rounded-full bg-destructive/10 text-destructive grid place-items-center">
          <ShieldAlertIcon class="size-6" />
        </div>
        <CardTitle class="mt-2">
          {{ accessState === 'denied' ? 'Akses ditolak' : 'Terjadi kesalahan' }}
        </CardTitle>
        <CardDescription>{{ accessMessage }}</CardDescription>
      </CardHeader>
      <CardContent v-if="accessState === 'error'">
        <Button variant="outline" @click="checkAccess">
          Coba lagi
        </Button>
      </CardContent>
    </Card>

    <template v-else>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">
            Manajemen SLA
          </h1>
          <p class="text-sm text-muted-foreground">
            Kelola kebijakan target respons dan penyelesaian perbaikan aset.
          </p>
        </div>
        <Button v-if="perms.create" :disabled="generating" @click="startAdd">
          <Loader2Icon v-if="generating" class="animate-spin" />
          <PlusIcon v-else />
          Tambah SLA
        </Button>
      </div>

      <!-- Ringkasan -->
      <div class="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription class="flex items-center gap-2">
              <FileClockIcon class="size-4" /> Total kebijakan SLA
            </CardDescription>
            <CardTitle class="text-3xl">
              {{ totalAll ?? '–' }}
            </CardTitle>
            <p v-if="hasFilter" class="text-xs text-muted-foreground">
              {{ meta.total }} cocok dengan pencarian
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription class="flex items-center gap-2">
              <LayersIcon class="size-4" /> Kategori aset
            </CardDescription>
            <CardTitle class="text-3xl">
              {{ categories.length }}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription class="flex items-center gap-2">
              <ShieldAlertIcon class="size-4" /> Tingkat prioritas
            </CardDescription>
            <CardTitle class="text-3xl">
              {{ priorities.length }}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar SLA</CardTitle>
          <CardDescription>Satu SLA berlaku untuk satu kombinasi kategori dan prioritas.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <!-- Filter -->
          <div class="flex flex-col gap-2 md:flex-row">
            <div class="relative flex-1">
              <SearchIcon class="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input v-model="filters.keyword" placeholder="Cari kode, kategori, keterangan…" class="pl-8" />
            </div>
            <Select v-model="filters.categoryId">
              <SelectTrigger class="w-full md:w-44">
                <SelectValue placeholder="Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="ALL">
                  Semua kategori
                </SelectItem>
                <SelectItem v-for="c in categories" :key="c.id" :value="String(c.id)">
                  {{ c.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <Select v-model="filters.priorityId">
              <SelectTrigger class="w-full md:w-40">
                <SelectValue placeholder="Prioritas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="ALL">
                  Semua prioritas
                </SelectItem>
                <SelectItem v-for="p in priorities" :key="p.id" :value="String(p.id)">
                  {{ p.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <Button v-if="hasFilter" variant="ghost" @click="resetFilters">
              <XIcon /> Reset
            </Button>
          </div>

          <!-- Tabel -->
          <div class="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Prioritas</TableHead>
                  <TableHead>Target respons</TableHead>
                  <TableHead>Target penyelesaian</TableHead>
                  <TableHead class="hidden lg:table-cell">
                    Keterangan
                  </TableHead>
                  <TableHead class="text-right">
                    Laporan
                  </TableHead>
                  <TableHead class="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <template v-if="loading && !items.length">
                  <TableRow v-for="i in 4" :key="i">
                    <TableCell v-for="j in 8" :key="j">
                      <Skeleton class="h-4 w-full" />
                    </TableCell>
                  </TableRow>
                </template>
                <TableRow v-else-if="!items.length">
                  <TableCell colspan="8" class="h-28 text-center text-muted-foreground">
                    {{ hasFilter ? 'Tidak ada SLA yang cocok dengan pencarian.' : 'Belum ada data SLA.' }}
                  </TableCell>
                </TableRow>
                <TableRow
                  v-for="sla in items" v-else :key="sla.id"
                  class="cursor-pointer" :class="{ 'opacity-60': loading }"
                  @click="openDetail(sla)"
                >
                  <TableCell class="font-mono font-medium">
                    {{ sla.code }}
                  </TableCell>
                  <TableCell>{{ sla.categoryName }}</TableCell>
                  <TableCell>
                    <Badge :variant="priorityVariant(sla.priorityLevel)">
                      {{ sla.priorityName }}
                    </Badge>
                  </TableCell>
                  <TableCell>{{ formatHours(sla.responseTargetHours) }}</TableCell>
                  <TableCell>{{ formatHours(sla.resolutionTargetHours) }}</TableCell>
                  <TableCell class="hidden lg:table-cell max-w-64 truncate text-muted-foreground">
                    {{ sla.description || '-' }}
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ sla.reportCount }}
                  </TableCell>
                  <TableCell @click.stop>
                    <DropdownMenu>
                      <DropdownMenuTrigger as-child>
                        <Button variant="ghost" size="icon-sm" aria-label="Aksi">
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem @click="openDetail(sla)">
                          <EyeIcon /> Lihat
                        </DropdownMenuItem>
                        <DropdownMenuItem v-if="perms.update" @click="openEdit(sla)">
                          <PencilIcon /> Ubah
                        </DropdownMenuItem>
                        <template v-if="perms.delete">
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" @click="openDelete(sla)">
                            <Trash2Icon /> Hapus
                          </DropdownMenuItem>
                        </template>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <!-- Paginasi -->
          <div class="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {{ meta.total }} data · halaman {{ meta.page }} dari {{ meta.totalPages }}
            </span>
            <div class="flex gap-2">
              <Button variant="outline" size="sm" :disabled="meta.page <= 1 || loading" @click="goToPage(meta.page - 1)">
                <ChevronLeftIcon /> Sebelumnya
              </Button>
              <Button variant="outline" size="sm" :disabled="meta.page >= meta.totalPages || loading" @click="goToPage(meta.page + 1)">
                Berikutnya <ChevronRightIcon />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </template>

    <SlaFormDialog
      v-model:open="formOpen"
      :mode="formMode"
      :code="generatedCode"
      :sla="selected"
      :categories="categories"
      :priorities="priorities"
      @saved="onSaved"
    />
    <SlaDetailDialog v-model:open="detailOpen" :sla="selected" :loading="detailLoading" />
    <SlaDeleteDialog v-model:open="deleteOpen" :sla="selected" @deleted="onDeleted" />
  </div>
</template>
