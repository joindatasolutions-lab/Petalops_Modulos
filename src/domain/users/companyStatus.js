export const COMPANY_INACTIVATE_CONFIRMATION = "¿Deseas inactivar esta empresa? Sus usuarios perderán acceso al sistema. Sus datos se conservarán";

export function normalizeCompanyStatus(value) {
  const status = String(value ?? "").trim().toLowerCase();
  if (["1", "activo"].includes(status)) return "Activo";
  if (["0", "inactivo"].includes(status)) return "Inactivo";
  return "";
}

export async function updateCompanyStatus(api, empresaId, estado) {
  const result = await api.actualizarEstadoEmpresa({ empresaId, estado });
  if (result?.status !== "ok") throw new Error("No fue posible actualizar el estado de la empresa.");
  let response;
  try {
    response = await api.obtenerEmpresaGestion({ empresaId });
  } catch {
    throw new Error("El cambio fue enviado, pero no se pudo consultar el estado actualizado. Actualiza la empresa para verificarlo.");
  }
  const company = response?.item || response;
  const confirmedStatus = normalizeCompanyStatus(company?.estado);
  if (!confirmedStatus) throw new Error("No fue posible verificar el estado de la empresa. Actualiza e intenta nuevamente.");
  return { ...company, estado: confirmedStatus };
}
