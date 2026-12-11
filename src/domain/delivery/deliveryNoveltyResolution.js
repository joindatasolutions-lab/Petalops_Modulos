export function noveltyDeliveryId(row) {
  return row?.item?.idEntrega || row?.item?.id_entrega || row?.raw?.idEntrega || row?.raw?.id_entrega;
}

export function buildNoveltyResolution(row, form, usuarioCambio) {
  const entregaId = noveltyDeliveryId(row);
  if (!entregaId) throw new Error("No fue posible identificar la entrega para resolver la novedad.");
  if (!["cerrar", "entregar", "nuevo_intento", "devolver_disponibles"].includes(form.accion)) throw new Error("Esta acción todavía no está disponible. No se guardaron cambios.");
  const idNovedad = row?.raw?.idNovedad || row?.item?.idNovedad;
  if (form.accion === "cerrar" && !idNovedad) throw new Error("No fue posible identificar la novedad que deseas cerrar.");
  const observaciones = String(form.observacion || "").trim();
  if (!observaciones) throw new Error("Debes diligenciar la observación para resolver la novedad.");
  const reprogramarPara = ["nuevo_intento", "devolver_disponibles"].includes(form.accion) && form.reprogramarPara
    ? `${form.reprogramarPara}:00-05:00` : undefined;
  if (reprogramarPara && !Number.isFinite(Date.parse(reprogramarPara))) throw new Error("La fecha de reprogramación no es válida.");
  return {
    entregaId,
    accion: form.accion,
    ...(form.accion === "cerrar" ? { idNovedad } : {}),
    ...(reprogramarPara ? { reprogramarPara } : {}),
    usuarioCambio,
    observaciones,
    ...(form.accion === "entregar" ? {
      firmaNombre: String(form.recibidoNombre || "").trim(),
      firmaDocumento: String(form.recibidoDocumento || "").trim(),
    } : {}),
  };
}
