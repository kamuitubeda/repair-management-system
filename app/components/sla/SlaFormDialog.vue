<script setup lang="ts">
/**
 * Form Tambah / Ubah SLA (FR-26.1 & FR-26.3).
 * Alur: isi data -> Simpan -> validasi (POST /sla-validation) -> simpan
 *       (POST/PUT /sla-management-process) -> notifikasi.
 */
import type { ApiResponse, Option, Sla } from '~/types'
import { Loader2Icon } from '@lucide/vue'
import { toast } from 'vue-sonner'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const props = defineProps<{
  mode: 'add' | 'edit'
  code?: string
  sla?: Sla | null
  categories: Option[]
  priorities: Option[]
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [sla: Sla] }>()

const api = useApi()

interface FormState {
  categoryId?: string
  priorityId?: string
  responseTargetHours: string | number
  resolutionTargetHours: string | number
  description: string
}

const empty = (): FormState => ({
  categoryId: undefined,
  priorityId: undefined,
  responseTargetHours: '',
  resolutionTargetHours: '',
  description: '',
})

const form = reactive<FormState>(empty())
const initial = ref('')
const errors = ref<Record<string, string>>({})
const saving = ref(false)
const confirmCancel = ref(false)

const isAdd = computed(() => props.mode === 'add')
const isDirty = computed(() => JSON.stringify(form) !== initial.value)

// Isi ulang form setiap kali dialog dibuka
watch(open, (value) => {
  if (!value) return
  errors.value = {}
  Object.assign(form, empty())
  if (!isAdd.value && props.sla) {
    Object.assign(form, {
      categoryId: String(props.sla.categoryId),
      priorityId: String(props.sla.priorityId),
      responseTargetHours: props.sla.responseTargetHours,
      resolutionTargetHours: props.sla.resolutionTargetHours,
      description: props.sla.description ?? '',
    })
  }
  initial.value = JSON.stringify(form)
}, { immediate: true })

// Hapus pesan error sebuah field begitu nilainya diubah
for (const key of Object.keys(empty()) as (keyof FormState)[]) {
  watch(() => form[key], () => {
    if (errors.value[key]) {
      const { [key]: _removed, ...rest } = errors.value
      errors.value = rest
    }
  })
}

function payload() {
  return {
    ...(isAdd.value ? { code: props.code } : { slaId: props.sla?.id }),
    categoryId: form.categoryId,
    priorityId: form.priorityId,
    responseTargetHours: form.responseTargetHours,
    resolutionTargetHours: form.resolutionTargetHours,
    description: form.description,
  }
}

/** Tombol Batal: pada Tambah SLA, bila form sudah diisi tanyakan konfirmasi dulu. */
function onCancel() {
  if (isAdd.value && isDirty.value) {
    confirmCancel.value = true
    return
  }
  open.value = false
}

function discard() {
  confirmCancel.value = false
  open.value = false
}

async function onSave() {
  saving.value = true
  errors.value = {}
  try {
    // 1) Sistem memvalidasi data SLA
    try {
      await api('/sla-validation', { method: 'POST', body: payload() })
    }
    catch (err) {
      const e = toApiError(err)
      if (e.status === 422) {
        errors.value = e.errors
        toast.error('Data belum valid, periksa kembali isian Anda.')
        return // kembali ke "Pimpinan mengisi data SLA"
      }
      throw err
    }

    // 2) Sistem menyimpan data SLA
    const { slaId: _ignored, ...body } = payload() as Record<string, unknown>
    const res = isAdd.value
      ? await api<ApiResponse<{ sla: Sla }>>('/sla-management-process', { method: 'POST', body })
      : await api<ApiResponse<Sla>>(`/sla-management-process/${props.sla!.id}`, { method: 'PUT', body })

    const saved = isAdd.value ? (res.data as { sla: Sla }).sla : (res.data as Sla)
    toast.success(isAdd.value ? `Data SLA ${saved.code} berhasil disimpan.` : `Data SLA ${saved.code} berhasil diperbarui.`)
    emit('saved', saved)
    open.value = false
  }
  catch (err) {
    const e = toApiError(err)
    if (e.status === 422) errors.value = e.errors
    toast.error(isAdd.value ? 'Gagal, data tidak disimpan.' : 'Gagal, data tidak diubah.', { description: e.message })
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="sm:max-w-lg"
      :show-close-button="false"
      @interact-outside.prevent
      @escape-key-down.prevent="onCancel"
    >
      <DialogHeader>
        <DialogTitle>{{ isAdd ? 'Tambah SLA' : 'Ubah SLA' }}</DialogTitle>
        <DialogDescription>
          {{ isAdd ? 'Tentukan target respons dan penyelesaian untuk kombinasi kategori & prioritas.' : 'Perbarui kebijakan SLA. Kode SLA tidak dapat diubah.' }}
        </DialogDescription>
      </DialogHeader>

      <form id="sla-form" class="grid gap-4" novalidate @submit.prevent="onSave">
        <div class="grid gap-2">
          <Label for="sla-code">Kode SLA</Label>
          <Input id="sla-code" :model-value="isAdd ? code : sla?.code" readonly disabled class="font-mono" />
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div class="grid gap-2">
            <Label for="sla-category">Kategori</Label>
            <Select v-model="form.categoryId">
              <SelectTrigger id="sla-category" class="w-full" :aria-invalid="!!errors.categoryId">
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="c in categories" :key="c.id" :value="String(c.id)">
                  {{ c.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.categoryId" class="text-xs text-destructive">
              {{ errors.categoryId }}
            </p>
          </div>

          <div class="grid gap-2">
            <Label for="sla-priority">Prioritas</Label>
            <Select v-model="form.priorityId">
              <SelectTrigger id="sla-priority" class="w-full" :aria-invalid="!!errors.priorityId">
                <SelectValue placeholder="Pilih prioritas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="p in priorities" :key="p.id" :value="String(p.id)">
                  {{ p.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.priorityId" class="text-xs text-destructive">
              {{ errors.priorityId }}
            </p>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div class="grid gap-2">
            <Label for="sla-response">Target respons (jam)</Label>
            <Input
              id="sla-response" v-model="form.responseTargetHours" type="number" min="1"
              placeholder="mis. 4" :aria-invalid="!!errors.responseTargetHours"
            />
            <p v-if="errors.responseTargetHours" class="text-xs text-destructive">
              {{ errors.responseTargetHours }}
            </p>
          </div>
          <div class="grid gap-2">
            <Label for="sla-resolution">Target penyelesaian (jam)</Label>
            <Input
              id="sla-resolution" v-model="form.resolutionTargetHours" type="number" min="1"
              placeholder="mis. 48" :aria-invalid="!!errors.resolutionTargetHours"
            />
            <p v-if="errors.resolutionTargetHours" class="text-xs text-destructive">
              {{ errors.resolutionTargetHours }}
            </p>
          </div>
        </div>

        <div class="grid gap-2">
          <Label for="sla-desc">Keterangan</Label>
          <Textarea
            id="sla-desc" v-model="form.description" rows="3"
            placeholder="Keterangan tambahan (opsional)" :aria-invalid="!!errors.description"
          />
          <p v-if="errors.description" class="text-xs text-destructive">
            {{ errors.description }}
          </p>
        </div>
      </form>

      <DialogFooter>
        <Button variant="outline" :disabled="saving" @click="onCancel">
          Batal
        </Button>
        <Button type="submit" form="sla-form" :disabled="saving">
          <Loader2Icon v-if="saving" class="animate-spin" />
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <!-- Konfirmasi saat Batal padahal form sudah diisi (FR-26.1) -->
  <AlertDialog v-model:open="confirmCancel">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Lanjutkan pengisian?</AlertDialogTitle>
        <AlertDialogDescription>
          Data yang sudah Anda isi akan hilang jika pengisian dibatalkan.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" @click="discard">
          Tidak, batalkan
        </Button>
        <AlertDialogCancel variant="default">
          Ya, lanjutkan
        </AlertDialogCancel>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
