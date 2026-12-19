<script setup lang="ts">
/**
 * FR-26.4 Hapus SLA
 * Konfirmasi -> sistem memvalidasi relasi -> hapus / tampilkan alasan gagal.
 */
import type { Sla } from '~/types'
import { Loader2Icon, Trash2Icon } from '@lucide/vue'
import { toast } from 'vue-sonner'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

const props = defineProps<{ sla: Sla | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ deleted: [id: number] }>()

const api = useApi()
const deleting = ref(false)

async function onDelete() {
  if (!props.sla) return
  deleting.value = true
  try {
    await api(`/sla-management-process/${props.sla.id}`, { method: 'DELETE' })
    toast.success(`Data SLA ${props.sla.code} berhasil dihapus.`)
    emit('deleted', props.sla.id)
    open.value = false
  }
  catch (err) {
    const e = toApiError(err)
    // 409 = masih memiliki relasi dengan data lain
    toast.error('Gagal menghapus SLA.', { description: e.message })
    open.value = false
  }
  finally {
    deleting.value = false
  }
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Hapus SLA {{ sla?.code }}?</AlertDialogTitle>
        <AlertDialogDescription>
          SLA {{ sla?.categoryName }} – {{ sla?.priorityName }} akan dihapus permanen.
          SLA yang masih dipakai oleh laporan kerusakan tidak dapat dihapus.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="deleting">
          Batal
        </AlertDialogCancel>
        <Button variant="destructive" :disabled="deleting" @click="onDelete">
          <Loader2Icon v-if="deleting" class="animate-spin" />
          <Trash2Icon v-else />
          Hapus
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
