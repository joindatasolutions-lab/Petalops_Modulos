import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DeliveryPage } from "../domain/delivery/DeliveryPage.jsx";
import { hasModuleAccess } from "../App.jsx";

describe("gestion de domicilios por acceso al modulo", () => {
  it.each(["Pedidos", "Domiciliario", "Florista", "Admin"])("habilita regularizacion para %s con acceso", rol => {
    const session = { rol, empresaID: 3, sucursalID: 1, modulosActivosPlan: ["domicilios"], permisos: [{ modulo: "domicilios", puedeVer: true, puedeEditar: false }] };
    const html = renderToStaticMarkup(<DeliveryPage session={session} canViewDomicilios={hasModuleAccess(session, "domicilios")} />);
    expect(html).toContain("Regularizar entrega");
  });

  it.each([false, true])("oculta regularizacion sin permiso efectivo (plan activo: %s)", planActivo => {
    const session = { rol: "Pedidos", modulosActivosPlan: planActivo ? ["domicilios"] : [], permisos: [{ modulo: "domicilios", puedeVer: !planActivo }] };
    const html = renderToStaticMarkup(<DeliveryPage session={session} canViewDomicilios={hasModuleAccess(session, "domicilios")} />);
    expect(html).not.toContain("Regularizar entrega");
  });
});
