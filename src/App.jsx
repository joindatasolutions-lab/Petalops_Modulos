import { Suspense, lazy, useEffect, useMemo, useState } from "react";

import { LoginPage } from "./domain/auth/LoginPage.jsx";
import { CompanySuspendedDialog } from "./domain/auth/CompanySuspendedDialog.jsx";
import { tenantConfig } from "./config/tenantConfig.js";
import { AUTH_EXPIRED_EVENT, COMPANY_SUSPENDED_EVENT, isCompanySuspendedError, createApiClient } from "./infrastructure/apiClient.js";

const TOKEN_KEY = "petalops_access_token";
const VIEW_KEY = "petalops_active_view";
const DEFAULT_VIEW = "pipeline";

const AccountingPage = lazy(() => import("./domain/accounting/AccountingPage.jsx").then(module => ({ default: module.AccountingPage })));
const ClientsPage = lazy(() => import("./domain/clients/ClientsPage.jsx").then(module => ({ default: module.ClientsPage })));
const DeliveryPage = lazy(() => import("./domain/delivery/DeliveryPage.jsx").then(module => ({ default: module.DeliveryPage })));
const NeighborhoodsPage = lazy(() => import("./domain/neighborhoods/NeighborhoodsPage.jsx").then(module => ({ default: module.NeighborhoodsPage })));
const InventoryPage = lazy(() => import("./domain/inventory/InventoryPage.jsx").then(module => ({ default: module.InventoryPage })));
const OrdersAdminPage = lazy(() => import("./domain/orders-admin/OrdersAdminPage.jsx").then(module => ({ default: module.OrdersAdminPage })));
const PipelineOperativo = lazy(() => import("./domain/pipeline/PipelineOperativo.jsx").then(module => ({ default: module.PipelineOperativo })));
const ProductionPage = lazy(() => import("./domain/production/ProductionPage.jsx").then(module => ({ default: module.ProductionPage })));
const TenantMonitoringPage = lazy(() => import("./domain/tenant-monitoring/TenantMonitoringPage.jsx").then(module => ({ default: module.TenantMonitoringPage })));
const UsersManagementPage = lazy(() => import("./domain/users/UsersManagementPage.jsx").then(module => ({ default: module.UsersManagementPage })));

export function hasModuleAccess(session, modulo) {
  const name = String(modulo || "").toLowerCase();
  if (!session) return false;
  if (Boolean(session?.esGlobalJoin)) return true;
  const modulosPlan = new Set((session.modulosActivosPlan || []).map(item => String(item || "").toLowerCase()));
  if (!modulosPlan.has(name)) return false;

  const permiso = (session.permisos || []).find(item => String(item.modulo || "").toLowerCase() === name);
  return Boolean(permiso?.puedeVer);
}

function isEmpresaAdminRole(session) {
  const role = String(session?.rol || "").trim().toLowerCase().replace(/\s+/g, "_");
  return role === "admin" || role === "empresa_admin";
}

export function isJoinAdminSession(session) {
  if (!session?.esGlobalJoin) return false;
  const identities = [
    session?.login,
    session?.usuario,
    session?.username,
    String(session?.email || "").split("@")[0],
  ].map(value => String(value || "").trim().toLowerCase());
  return identities.includes("joinadmin");
}

export function canAccessPipeline(session) {
  return Boolean(hasModuleAccess(session, "pipeline") || isEmpresaAdminRole(session));
}

function canAccessView(session, view) {
  if (!session) return false;
  if (view === "pipeline") return canAccessPipeline(session);
  if (view === "pedidos") return hasModuleAccess(session, "pedidos");
  if (view === "produccion") return hasModuleAccess(session, "produccion");
  if (view === "domicilios") return hasModuleAccess(session, "domicilios");
  if (view === "barrios") return hasModuleAccess(session, "barrios") || hasModuleAccess(session, "domicilios");
  if (view === "inventario") return hasModuleAccess(session, "inventario");
  if (view === "contabilidad") return hasModuleAccess(session, "contabilidad");
  if (view === "clientes") return hasModuleAccess(session, "clientes");
  if (view === "usuarios") return Boolean(session?.esGlobalJoin || isEmpresaAdminRole(session));
  if (view === "seguimiento") return isJoinAdminSession(session);
  return false;
}

function resolveDefaultView(session) {
  if (!session) return "pipeline";
  if (canAccessPipeline(session)) return "pipeline";
  if (hasModuleAccess(session, "pedidos")) return "pedidos";
  if (hasModuleAccess(session, "produccion")) return "produccion";
  if (hasModuleAccess(session, "domicilios")) return "domicilios";
  if (hasModuleAccess(session, "barrios") || hasModuleAccess(session, "domicilios")) return "barrios";
  if (hasModuleAccess(session, "inventario")) return "inventario";
  if (hasModuleAccess(session, "contabilidad")) return "contabilidad";
  if (hasModuleAccess(session, "clientes")) return "clientes";
  if (session?.esGlobalJoin || isEmpresaAdminRole(session)) return "usuarios";
  return "pedidos";
}

function resolveSessionView(session, preferredView) {
  const fallbackView = resolveDefaultView(session);
  const normalizedPreferredView = String(preferredView || "").trim() || fallbackView;
  return canAccessView(session, normalizedPreferredView) ? normalizedPreferredView : fallbackView;
}

function readStoredView() {
  try {
    const requestedView = String(new URLSearchParams(globalThis.location?.search || "").get("view") || "").trim();
    if (requestedView) return requestedView;
    return String(globalThis.localStorage?.getItem(VIEW_KEY) || "").trim() || DEFAULT_VIEW;
  } catch {
    return DEFAULT_VIEW;
  }
}

function ModuleLoadingFallback() {
  return (
    <main className="auth-view">
      <section className="auth-card">
        <p className="orders-message">Cargando modulo...</p>
      </section>
    </main>
  );
}

function SessionExpiredDialog({ open, onReload, onLogout }) {
  if (!open) return null;

  return (
    <div className="session-expired-backdrop" role="presentation">
      <section className="session-expired-dialog" role="dialog" aria-modal="true" aria-labelledby="session-expired-title">
        <div className="session-expired-icon" aria-hidden="true">!</div>
        <div className="session-expired-copy">
          <span>Sesión vencida</span>
          <h2 id="session-expired-title">La sesión ha estado abierta por bastante tiempo</h2>
          <p>Para continuar trabajando sin errores, recarga la página e inicia nuevamente si el sistema lo solicita.</p>
        </div>
        <div className="session-expired-actions">
          <button type="button" className="btn-outline" onClick={onLogout}>Cerrar sesión</button>
          <button type="button" className="btn-primary" onClick={onReload} autoFocus>Recargar página</button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const api = useMemo(() => createApiClient(tenantConfig), []);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [view, setView] = useState(() => readStoredView());
  const [companySuspended, setCompanySuspended] = useState(false);
  const [sessionExpiredOpen, setSessionExpiredOpen] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const token = globalThis.localStorage?.getItem(TOKEN_KEY);
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const me = await api.me();
        setView(resolveSessionView(me, readStoredView()));
        setSession(me);
      } catch (error) {
        if (isCompanySuspendedError(error)) setCompanySuspended(true);
        else globalThis.localStorage?.removeItem(TOKEN_KEY);
      } finally {
        setAuthLoading(false);
      }
    };

    bootstrap();
  }, [api]);

  useEffect(() => {
    if (!session) return;
    try {
      globalThis.localStorage?.setItem(VIEW_KEY, view);
    } catch {
      // Ignorar storage no disponible.
    }
  }, [session, view]);

  useEffect(() => {
    const handleAuthExpired = () => {
      if (!session) return;
      setSessionExpiredOpen(true);
    };

    globalThis.addEventListener?.(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => globalThis.removeEventListener?.(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [session]);

  useEffect(() => {
    const handleSuspended = () => setCompanySuspended(true);
    globalThis.addEventListener?.(COMPANY_SUSPENDED_EVENT, handleSuspended);
    return () => globalThis.removeEventListener?.(COMPANY_SUSPENDED_EVENT, handleSuspended);
  }, []);

  const canPedidos = hasModuleAccess(session, "pedidos");
  const canCatalogo = hasModuleAccess(session, "catalogo");
  const canProduccion = hasModuleAccess(session, "produccion");
  const canDomicilios = hasModuleAccess(session, "domicilios");
  const canBarrios = hasModuleAccess(session, "barrios") || canDomicilios;
  const canInventario = hasModuleAccess(session, "inventario");
  const canContabilidad = hasModuleAccess(session, "contabilidad");
  const canClientes = hasModuleAccess(session, "clientes");
  const canPipeline = canAccessPipeline(session);
  const canUsuariosGlobal = Boolean(session?.esGlobalJoin);
  const canUsuariosPanel = Boolean(canUsuariosGlobal || isEmpresaAdminRole(session));
  const canTenantMonitoring = isJoinAdminSession(session);

  useEffect(() => {
    if (!session) return;
    const fallbackView = resolveDefaultView(session);
    const redirectTo = nextView => {
      setView(nextView || fallbackView);
    };

    if (view === "pipeline" && !canPipeline) return redirectTo(fallbackView);
    if (view === "pedidos" && !canPedidos) return redirectTo(fallbackView);
    if (view === "produccion" && !canProduccion) return redirectTo(fallbackView);
    if (view === "domicilios" && !canDomicilios) return redirectTo(fallbackView);
    if (view === "barrios" && !canBarrios) return redirectTo(fallbackView);
    if (view === "inventario" && !canInventario) return redirectTo(fallbackView);
    if (view === "contabilidad" && !canContabilidad) return redirectTo(fallbackView);
    if (view === "clientes" && !canClientes) return redirectTo(fallbackView);
    if (view === "usuarios" && !canUsuariosPanel) return redirectTo(fallbackView);
    if (view === "seguimiento" && !canTenantMonitoring) return redirectTo(fallbackView);
  }, [
    session,
    view,
    canPipeline,
    canPedidos,
    canProduccion,
    canDomicilios,
    canBarrios,
    canInventario,
    canContabilidad,
    canClientes,
    canUsuariosPanel,
    canTenantMonitoring,
  ]);

  const handleLogin = async ({ login, password }) => {
    setAuthError("");
    setCompanySuspended(false);
    setAuthLoading(true);
    try {
      const response = await api.login({ login, password });
      const nextSession = response.user;
      globalThis.localStorage?.setItem(TOKEN_KEY, response.accessToken);
      setView(resolveSessionView(nextSession, readStoredView()));
      setSession(nextSession);
    } catch (error) {
      if (isCompanySuspendedError(error)) {
        setCompanySuspended(true);
        return;
      }
      const message = error?.message;
      const isInvalidCredentials = Number(error?.status) === 401;
      setAuthError(
        isInvalidCredentials
          ? "Usuario o contraseña incorrectos. Verifica tus datos e intenta nuevamente."
          : typeof message === "string" && message.trim()
          ? message
          : "No fue posible iniciar sesión. Verifica usuario y contraseña."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    globalThis.localStorage?.removeItem(TOKEN_KEY);
    globalThis.localStorage?.removeItem(VIEW_KEY);
    setCompanySuspended(false);
    setSessionExpiredOpen(false);
    setSession(null);
    setView("pipeline");
  };

  const handleReloadSession = () => {
    globalThis.location?.reload();
  };

  if (companySuspended) {
    return (
      <>
        <div inert="" aria-hidden="true"><LoginPage onSubmit={handleLogin} loading={false} /></div>
        <CompanySuspendedDialog onReturnToLogin={handleLogout} />
      </>
    );
  }

  if (authLoading && !session) {
    return <LoginPage onSubmit={handleLogin} loading error={authError} />;
  }

  if (!session) {
    return <LoginPage onSubmit={handleLogin} loading={authLoading} error={authError} />;
  }

  if (!canPipeline && !canPedidos && !canProduccion && !canDomicilios && !canBarrios && !canInventario && !canContabilidad && !canClientes && !canUsuariosPanel && !canTenantMonitoring) {
    return (
      <main className="auth-view">
        <section className="auth-card">
          <h1>Sin acceso a módulos</h1>
          <p>Tu rol no tiene permisos activos para visualizar módulos en este plan.</p>
          <button type="button" className="btn-outline" onClick={handleLogout}>Cerrar sesión</button>
        </section>
      </main>
    );
  }

  const pageProps = {
    session,
    canViewPipeline: canPipeline,
    canViewPedidos: canPedidos,
    canViewCatalogo: canCatalogo,
    canViewProduccion: canProduccion,
    canViewDomicilios: canDomicilios,
    canViewBarrios: canBarrios,
    canViewInventario: canInventario,
    canViewContabilidad: canContabilidad,
    canViewClientesPanel: canClientes,
    canViewUsuariosPanel: canUsuariosPanel,
    canViewUsuariosGlobal: canUsuariosGlobal,
    canViewTenantMonitoring: canTenantMonitoring,
    onGoPipeline: () => canPipeline && setView("pipeline"),
    onGoPedidos: () => canPedidos && setView("pedidos"),
    onGoProduccion: () => canProduccion && setView("produccion"),
    onGoDomicilios: () => canDomicilios && setView("domicilios"),
    onGoBarrios: () => canBarrios && setView("barrios"),
    onGoInventario: () => canInventario && setView("inventario"),
    onGoContabilidad: () => canContabilidad && setView("contabilidad"),
    onGoClientes: () => canClientes && setView("clientes"),
    onGoUsuarios: () => canUsuariosPanel && setView("usuarios"),
    onGoTenantMonitoring: () => canTenantMonitoring && setView("seguimiento"),
    onLogout: handleLogout,
  };

  const activePage = (() => {
    if (view === "pipeline") return <PipelineOperativo {...pageProps} />;
    if (view === "pedidos") return <OrdersAdminPage {...pageProps} />;
    if (view === "produccion") return <ProductionPage {...pageProps} />;
    if (view === "domicilios") return <DeliveryPage {...pageProps} />;
    if (view === "barrios") return <NeighborhoodsPage {...pageProps} />;
    if (view === "inventario") return <InventoryPage {...pageProps} />;
    if (view === "contabilidad") return <AccountingPage {...pageProps} />;
    if (view === "clientes") return <ClientsPage {...pageProps} />;
    if (view === "seguimiento") return <TenantMonitoringPage {...pageProps} />;

    return (
      <UsersManagementPage
        {...pageProps}
        canViewUsuariosGlobal={canUsuariosGlobal}
      />
    );
  })();

  return (
    <Suspense fallback={<ModuleLoadingFallback />}>
      <div className="app-fullscreen-lock" role="alert" aria-live="assertive">
        <div className="app-fullscreen-lock-panel">
          <strong>Pantalla completa requerida</strong>
          <span>Amplia la ventana para operar PetalOps.</span>
        </div>
      </div>
      <SessionExpiredDialog
        open={sessionExpiredOpen}
        onReload={handleReloadSession}
        onLogout={handleLogout}
      />
      {activePage}
    </Suspense>
  );
}
