import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createApiClient, COMPANY_SUSPENDED_EVENT, isCompanySuspendedError } from "../infrastructure/apiClient.js";
import { normalizeCompanyStatus, updateCompanyStatus } from "../domain/users/companyStatus.js";
import { CompanyModulesSummaryTable } from "../domain/users/components/CompanyModulesSummaryTable.jsx";

afterEach(() => vi.unstubAllGlobals());

describe("company suspension", () => {
  it.each([[0, "Inactivo"], ["0", "Inactivo"], [1, "Activo"], ["1", "Activo"], ["Activo", "Activo"], ["Inactivo", "Inactivo"], [null, ""]])("normalizes %s", (input, expected) => {
    expect(normalizeCompanyStatus(input)).toBe(expected);
  });
  it.each(["Activo", "Inactivo"])("sends only estado using existing bearer token: %s", async estado => {
    vi.stubGlobal("localStorage", { getItem: () => "existing-token" });
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok", empresaID: 123 })));
    vi.stubGlobal("fetch", fetch);
    await createApiClient({ apiBaseUrl: "https://api.test" }).actualizarEstadoEmpresa({ empresaId: 123, estado });
    expect(fetch).toHaveBeenCalledWith("https://api.test/auth/usuarios/empresas/123", expect.objectContaining({
      method: "PUT", body: JSON.stringify({ estado }), headers: { "Content-Type": "application/json", Authorization: "Bearer existing-token" },
    }));
  });
  it.each(["Empresa no activa", "Empresa suspendida o inactiva", "Sin permisos"])("handles only suspension details: %s", async detail => {
    const dispatch = vi.fn();
    vi.stubGlobal("dispatchEvent", dispatch);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail }), { status: 403 })));
    await expect(createApiClient({ apiBaseUrl: "" }).me()).rejects.toMatchObject({ status: 403, detail });
    expect(dispatch.mock.calls.map(([event]) => event.type)).toEqual(detail === "Sin permisos" ? [] : [COMPANY_SUSPENDED_EVENT]);
    expect(isCompanySuspendedError({ status: 401, detail })).toBe(false);
  });
  it("reads the company again and uses its confirmed state", async () => {
    const api = { actualizarEstadoEmpresa: vi.fn().mockResolvedValue({ status: "ok", empresaID: 123 }), obtenerEmpresaGestion: vi.fn().mockResolvedValue({ estado: 0 }) };
    expect(await updateCompanyStatus(api, 123, "Inactivo")).toEqual({ estado: "Inactivo" });
    expect(api.obtenerEmpresaGestion).toHaveBeenCalledWith({ empresaId: 123 });
    expect(api.actualizarEstadoEmpresa.mock.invocationCallOrder[0]).toBeLessThan(api.obtenerEmpresaGestion.mock.invocationCallOrder[0]);
  });
  it("does not fetch or produce a changed company when PUT fails", async () => {
    const api = { actualizarEstadoEmpresa: vi.fn().mockRejectedValue(new Error("Sin permisos")), obtenerEmpresaGestion: vi.fn() };
    await expect(updateCompanyStatus(api, 123, "Inactivo")).rejects.toThrow("Sin permisos");
    expect(api.obtenerEmpresaGestion).not.toHaveBeenCalled();
  });
  it("reports verification failure after a successful PUT", async () => {
    const api = { actualizarEstadoEmpresa: vi.fn().mockResolvedValue({ status: "ok" }), obtenerEmpresaGestion: vi.fn().mockRejectedValue(new Error("network")) };
    await expect(updateCompanyStatus(api, 123, "Inactivo")).rejects.toThrow("El cambio fue enviado");
  });
  it("renders state-specific actions and disables them during requests", () => {
    const html = renderToStaticMarkup(<CompanyModulesSummaryTable items={[{ empresaID: 1, estado: 0 }, { empresaID: 2, estado: 1 }]} onChangeStatus={() => {}} statusSaving={false} />);
    expect(html).toContain("Reactivar empresa");
    expect(html).toContain("Inactivar empresa");
    const busy = renderToStaticMarkup(<CompanyModulesSummaryTable items={[{ empresaID: 1, estado: 0 }]} onChangeStatus={() => {}} statusSaving />);
    expect(busy).toContain('disabled=""');
    expect(busy).toContain("Actualizando...");
  });
});
