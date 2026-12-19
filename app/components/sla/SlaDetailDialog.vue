<script setup lang="ts">
/** FR-26.2 Lihat SLA */
import type { Sla } from '~/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

defineProps<{ sla: Sla | null, loading?: boolean }>()
const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Detail SLA</DialogTitle>
        <DialogDescription>Informasi kebijakan Service Level Agreement.</DialogDescription>
      </DialogHeader>

      <div v-if="loading || !sla" class="space-y-3">
        <Skeleton v-for="i in 5" :key="i" class="h-5 w-full" />
      </div>

      <div v-else class="space-y-4 text-sm">
        <div class="flex items-center justify-between">
          <span class="font-mono text-base font-semibold">{{ sla.code }}</span>
          <Badge :variant="priorityVariant(sla.priorityLevel)">
            {{ sla.priorityName }}
          </Badge>
        </div>
        <Separator />
        <dl class="grid grid-cols-[10rem_1fr] gap-y-2">
          <dt class="text-muted-foreground">Kategori</dt>
          <dd>{{ sla.categoryName }}</dd>
          <dt class="text-muted-foreground">Target respons</dt>
          <dd>{{ formatHours(sla.responseTargetHours) }} <span class="text-muted-foreground">({{ sla.responseTargetHours }} jam)</span></dd>
          <dt class="text-muted-foreground">Target penyelesaian</dt>
          <dd>{{ formatHours(sla.resolutionTargetHours) }} <span class="text-muted-foreground">({{ sla.resolutionTargetHours }} jam)</span></dd>
          <dt class="text-muted-foreground">Keterangan</dt>
          <dd class="whitespace-pre-line">{{ sla.description || '-' }}</dd>
          <dt class="text-muted-foreground">Dipakai laporan</dt>
          <dd>{{ sla.reportCount }} laporan</dd>
        </dl>
        <Separator />
        <dl class="grid grid-cols-[10rem_1fr] gap-y-2 text-xs">
          <dt class="text-muted-foreground">Dibuat</dt>
          <dd>{{ formatDateTime(sla.createdAt) }} · {{ sla.createdByName || '-' }}</dd>
          <dt class="text-muted-foreground">Terakhir diubah</dt>
          <dd>{{ formatDateTime(sla.updatedAt) }} · {{ sla.updatedByName || '-' }}</dd>
        </dl>
      </div>

      <DialogFooter>
        <DialogClose as-child>
          <Button variant="outline">
            Tutup
          </Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
