import { useEffect, useRef } from "react";
import { LockKeyhole } from "lucide-react";
import { IconBrandWhatsapp } from "@tabler/icons-react";

const SUPPORT_WHATSAPP_URL = `https://wa.me/573334014400?text=${encodeURIComponent("Hola, equipo de PetalOps. El acceso de mi empresa está suspendido. Quisiera recibir información y ayuda para reactivarlo.")}`;

export function CompanySuspendedDialog({ onReturnToLogin }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="company-suspended-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="company-suspended-title"
      aria-describedby="company-suspended-message"
      onCancel={event => {
        event.preventDefault();
        onReturnToLogin();
      }}
    >
      <div className="company-suspended-icon" aria-hidden="true"><LockKeyhole size={28} /></div>
      <h2 id="company-suspended-title">El acceso de tu empresa está suspendido</h2>
      <p id="company-suspended-message">Tus datos se conservan. Contacta al equipo de PetalOps de Join Data Solutions para conocer el motivo y recibir ayuda para reactivar el acceso.</p>
      <div className="company-suspended-actions">
        <a className="company-suspended-whatsapp" href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" autoFocus>
          <IconBrandWhatsapp size={22} aria-hidden="true" />
          Contactar por WhatsApp
        </a>
        <button type="button" className="btn-primary" onClick={onReturnToLogin}>
          Volver al inicio de sesión
        </button>
      </div>
    </dialog>
  );
}
