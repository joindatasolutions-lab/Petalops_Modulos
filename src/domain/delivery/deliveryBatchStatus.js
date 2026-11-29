export const BATCH_STATUS_OPTIONS = [
  { value: "en-ruta", label: "En ruta", from: ["asignado"] },
  { value: "entregado", label: "Entregado", from: ["en-camino", "no-entregado"] },
  { value: "no-entregado", label: "No entregado", from: ["en-camino"] },
];

export function commonBatchStatuses(rows) {
  return BATCH_STATUS_OPTIONS.filter(option => rows.length > 0 && rows.every(row => option.from.includes(row.statusKey)));
}
