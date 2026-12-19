/** 48 -> "2 hari", 5 -> "5 jam", 30 -> "1 hari 6 jam" */
export function formatHours(hours: number) {
  if (!hours) return '-'
  const d = Math.floor(hours / 24)
  const h = hours % 24
  if (!d) return `${h} jam`
  return h ? `${d} hari ${h} jam` : `${d} hari`
}

export function formatDateTime(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Varian badge berdasarkan level prioritas (1 = rendah ... 4 = kritis). */
export function priorityVariant(level?: number) {
  switch (level) {
    case 4: return 'destructive'
    case 3: return 'default'
    case 2: return 'secondary'
    default: return 'outline'
  }
}
