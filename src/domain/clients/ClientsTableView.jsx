import { Download, Search } from "lucide-react";
import { formatearCOP } from "../../shared/utils.js";

export function ClientsTableView({ canManageClients, items, q, onEdit, onExport, onSearchChange, onSearchSubmit, loading = false, initialLoading = false, loadError = "" }) {
  return (
    <>
      <section className="clients-table-toolbar" aria-label="Busqueda de clientes">
        <div className="clients-table-toolbar-copy">
          <span className="clients-table-toolbar-label">Detalle de clientes</span>
          <strong>Directorio de clientes</strong>
        </div>
        <div className="clients-table-toolbar-actions">
          <div className="clients-search-control">
            <Search size={17} strokeWidth={2} aria-hidden="true" />
            <input
              type="text"
              placeholder="Buscar por nombre, documento o teléfono"
              aria-label="Buscar clientes"
              maxLength={64}
              onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); onSearchSubmit?.(); } }}
              value={q}
              onChange={event => onSearchChange(event.target.value)}
            />
          </div>
          <button type="button" className="btn-outline clients-download-btn" onClick={onExport} disabled={items.length === 0}>
            <Download size={17} strokeWidth={2} aria-hidden="true" />
            <span>Exportar página a Excel</span>
          </button>
        </div>
      </section>
      <section className="orders-table-wrap clients-table-wrap" tabIndex={0} aria-label="Listado de clientes">
        <table className="orders-table users-table clients-table" aria-busy={loading}>
          <caption className="clients-table-status">
            <span role="status" aria-live="polite">{loading ? "Cargando clientes..." : `${items.length} clientes en esta página`}</span>
          </caption>
          <thead>
            <tr>
              <th>Nombre</th><th>Documento</th><th>Contacto</th><th>Compras</th><th>Total comprado</th><th>Última compra</th><th>Fechas especiales</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {initialLoading && items.length === 0 ? Array.from({ length: 5 }, (_, row) => (
              <tr key={row} className="clients-skeleton-row" aria-hidden="true">
                {Array.from({ length: 9 }, (_, column) => (
                  <td key={column}><span className="clients-skeleton-bar" /></td>
                ))}
              </tr>
            )) : items.length === 0 && !loading && loadError ? (
              <tr><td className="clients-empty" colSpan={9}>No fue posible cargar clientes. Intenta actualizar.</td></tr>
            ) : items.length === 0 && !loading ? (
              <tr><td className="clients-empty" colSpan={9}>{q ? "No hay resultados para esta consulta. Prueba con otro nombre o documento." : "No hay clientes registrados."}</td></tr>
            ) : items.map(item => <ClientRow key={item.clienteID} item={item} canManageClients={canManageClients} onEdit={onEdit} />)}
          </tbody>
        </table>
      </section>
    </>
  );
}
function ClientRow({ canManageClients, item, onEdit }) {
  const metrics = item.metrics || {};
  return (
    <tr>
      <td data-label="Nombre"><div className="clients-cell-stack"><strong>{item.nombreCompleto || "Sin nombre"}</strong></div></td>
      <td data-label="Documento"><div className="clients-cell-stack"><span>{item.identificacion || "—"}</span><small>{item.tipoIdent || "Sin tipo de documento"}</small></div></td>
      <td data-label="Contacto"><div className="clients-cell-stack clients-contact"><span>{item.telefono || "Sin teléfono"}</span><small>{item.email || "Sin correo"}</small></div></td>
      <td data-label="Compras" className="clients-number">{metrics.purchase_count ?? metrics.purchaseCount ?? "—"}</td>
      <td data-label="Total comprado" className="clients-number">{metrics.total_spent != null ? `$${formatearCOP(metrics.total_spent)}` : "—"}</td>
      <td data-label="Ultima compra">{metrics.last_purchase_at || metrics.lastPurchaseAt || "-"}</td>
      <td data-label="Fechas especiales"><div className="clients-cell-stack"><span>Cumpleaños: {item.fechaCumpleanos || "—"}</span><small>Aniversario: {item.fechaAniversario || "—"}</small></div></td>
      <td data-label="Estado"><span className={`order-badge ${item.activo ? "is-entregado" : "is-cancelado"}`}>{item.activo ? "Activo" : "Inactivo"}</span></td>
      <td data-label="Acciones">
        <button type="button" className="btn-outline" onClick={() => onEdit(item)} disabled={!canManageClients} title={canManageClients ? "Editar cliente" : "Solo administradores pueden editar clientes"}>Editar</button>
      </td>
    </tr>
  );
}
