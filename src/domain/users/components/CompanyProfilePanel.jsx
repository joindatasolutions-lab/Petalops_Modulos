import { Building2 } from "lucide-react";

export function CompanyProfilePanel({
  empresaID,
  empresaSeleccionadaNombre,
  empresas,
  setEmpresaID,
  loading,
  profileForm,
  setProfileForm,
  profileSaving,
  onSaveProfile,
  statusSaving,
  onChangeStatus,
}) {
  const updateProfile = (field, value) => setProfileForm(current => ({ ...current, [field]: value }));

  return (
    <article className="order-block users-create-block users-top-panel users-company-profile-panel">
      <div className="users-panel-heading">
        <span className="users-panel-icon" aria-hidden="true"><Building2 size={18} strokeWidth={2} /></span>
        <div>
          <h4>Perfil de la empresa</h4>
          <p className="orders-admin-subtitle">Empresa objetivo: <strong>{empresaSeleccionadaNombre}</strong> (ID {empresaID}).</p>
        </div>
      </div>

      <div className="users-create-form users-company-profile-toolbar">
        <div className="users-company-profile-selector">
          <label className="users-modulo-company-label" htmlFor="empresa-perfil-target">Empresa a editar</label>
          <select
            disabled={statusSaving}
            id="empresa-perfil-target"
            value={empresaID}
            onChange={event => setEmpresaID(Number(event.target.value))}
          >
            {empresas.map(item => <option key={item.empresaID} value={item.empresaID}>{item.nombre}</option>)}
          </select>
        </div>
        <div className="users-company-profile-status">
          <span className={`users-company-status-badge ${profileForm.estado === "Activo" ? "is-active" : "is-inactive"}`}>
            {loading ? "Verificando estado..." : profileForm.estado || "Sin verificar"}
          </span>
          <button type="button" className="btn-outline" disabled={statusSaving || profileSaving || loading || !profileForm.estado} onClick={() => onChangeStatus()}>
            {statusSaving ? "Actualizando..." : profileForm.estado === "Inactivo" ? "Reactivar empresa" : "Inactivar empresa"}
          </button>
        </div>
      </div>

      {loading ? <p className="orders-message">Cargando datos de la empresa...</p> : null}

      <form className="users-create-form users-tenant-form users-company-profile-form" onSubmit={onSaveProfile}>
        <label>
          <span>Nombre comercial</span>
          <input value={profileForm.nombreComercial} onChange={event => updateProfile("nombreComercial", event.target.value)} minLength={3} required />
        </label>
        <label>
          <span>NIT</span>
          <input value={profileForm.nit} onChange={event => updateProfile("nit", event.target.value)} />
        </label>
        <label>
          <span>Celular catalogo</span>
          <input value={profileForm.celular} onChange={event => updateProfile("celular", event.target.value)} />
        </label>
        <label>
          <span>Ciudad</span>
          <input value={profileForm.ciudad} onChange={event => updateProfile("ciudad", event.target.value)} />
        </label>
        <label className="users-company-profile-address">
          <span>Direccion</span>
          <input value={profileForm.direccion} onChange={event => updateProfile("direccion", event.target.value)} />
        </label>

        <p className="users-tenant-section-title">Contacto / administrador responsable</p>

        <label>
          <span>Nombre del administrador</span>
          <input value={profileForm.nombreResponsable} onChange={event => updateProfile("nombreResponsable", event.target.value)} />
        </label>
        <label>
          <span>Contacto (cargo)</span>
          <input value={profileForm.cargoResponsable} onChange={event => updateProfile("cargoResponsable", event.target.value)} />
        </label>
        <label>
          <span>Celular</span>
          <input value={profileForm.celularResponsable} onChange={event => updateProfile("celularResponsable", event.target.value)} />
        </label>
        <label>
          <span>Email de contacto</span>
          <input type="email" value={profileForm.correoResponsable} onChange={event => updateProfile("correoResponsable", event.target.value)} />
        </label>

        <div className="users-company-profile-actions">
          <button type="submit" className="btn-primary users-tenant-submit" disabled={profileSaving || statusSaving || loading}>
            {profileSaving ? "Guardando..." : `Guardar datos de ${empresaSeleccionadaNombre}`}
          </button>
        </div>
      </form>
    </article>
  );
}
