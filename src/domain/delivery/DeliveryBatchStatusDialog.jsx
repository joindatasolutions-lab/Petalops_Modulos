import { useRef, useState } from "react";
import { DeliveryDialog } from "./DeliveryActionMenu.jsx";
import { commonBatchStatuses } from "./deliveryBatchStatus.js";

export function DeliveryBatchStatusDialog({ rows, initialStatus, busy, offline, onClose, onSubmit, onComplete }) {
  const options = commonBatchStatuses(rows);
  const [form, setForm] = useState({ estado: options.find(option => option.value === initialStatus)?.value || options[0]?.value || "", motivo: "", observaciones: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const running = useRef(false);
  const locked = busy || saving;
  const valid = options.some(option => option.value === form.estado);
  const submit = async () => {
    if (running.current || locked || offline || !valid) return;
    if (form.estado === "no-entregado" && !form.motivo.trim()) { setError("Escribe el motivo de la no entrega."); return; }
    running.current = true;
    setSaving(true);
    setError("");
    try { onComplete(await onSubmit(rows.map(row => row.item), form)); }
    catch (nextError) { setError(nextError?.message || "No fue posible iniciar el cambio de estado."); }
    finally { running.current = false; setSaving(false); }
  };
  return <DeliveryDialog title="Cambiar estados en lote" locked={locked} onClose={onClose}>
    <div className="dispatch-batch-panel">
      <h2>Cambiar estados de {rows.length} pedidos</h2>
      <ul>{rows.map(row => <li key={row.id}>#{row.code} · {row.courier} · {row.status}</li>)}</ul>
      <label>Nuevo estado<select aria-label="Estado del lote" value={form.estado} disabled={locked} onChange={event => setForm(current => ({ ...current, estado: event.target.value }))}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      {!options.length && <p role="alert">Selecciona pedidos con estados compatibles para realizar el mismo cambio.</p>}
      {form.estado === "no-entregado" && <label>Motivo para todos los pedidos *<textarea disabled={locked} value={form.motivo} onChange={event => setForm(current => ({ ...current, motivo: event.target.value }))} /></label>}
      {form.estado !== "en-ruta" && <label>Observaciones para todos los pedidos<textarea disabled={locked} value={form.observaciones} onChange={event => setForm(current => ({ ...current, observaciones: event.target.value }))} /></label>}
      {form.estado === "entregado" && <p>Confirma que todos estos pedidos fueron entregados. Para adjuntar firmas o fotos específicas, utiliza el cambio individual.</p>}
      <p>Se conserva el domiciliario de cada pedido. Verás el resultado individual si alguno no puede actualizarse.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="dispatch-primary" disabled={locked || offline || !valid} onClick={submit}>{locked ? "Guardando…" : `Confirmar cambio (${rows.length})`}</button>
      <button type="button" disabled={locked} onClick={onClose}>Cancelar</button>
    </div>
  </DeliveryDialog>;
}
