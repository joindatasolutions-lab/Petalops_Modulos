import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { commonBatchStatuses } from "../domain/delivery/deliveryBatchStatus.js";
import { assignDeliveryBatch } from "../domain/delivery/deliveryBatchAssignment.js";
import { DeliveryDispatchBoard } from "../domain/delivery/DeliveryDispatchBoard.jsx";

describe("cambios de estado por lote", () => {
  it("ofrece únicamente destinos comunes y excluye entregas terminales", () => {
    const options = (...keys) => commonBatchStatuses(keys.map(statusKey => ({ statusKey }))).map(option => option.value);
    expect(options("asignado", "asignado")).toEqual(["en-ruta"]);
    expect(options("en-camino", "en-camino")).toEqual(["entregado", "no-entregado"]);
    expect(options("en-camino", "no-entregado")).toEqual(["entregado"]);
    expect(options("asignado", "en-camino")).toEqual([]);
    expect(options("entregado")).toEqual([]);
    expect(options()).toEqual([]);
  });
  it("permite seleccionar un pedido en ruta aunque no sea reasignable", () => {
    const html = renderToStaticMarkup(<DeliveryDispatchBoard rows={[{ id: 1, code: "100961", item: {}, statusEligible: true, statusKey: "en-camino" }]} couriers={[]} canAssign />);
    expect(html).toContain('aria-label="Filtrar pedidos por domiciliario"');
    const checkbox = html.match(/<input[^>]*aria-label="Seleccionar pedido 100961"[^>]*>/)[0];
    expect(checkbox).not.toContain("disabled");
  });
  it("reporta resultados parciales, omite cambios concurrentes y no repite pedidos", async () => {
    const items = [1, 2, 3, 4].map(idEntrega => ({ idEntrega, courier: 7, state: "en-camino" }));
    const freshItems = items.map(item => item.idEntrega === 2 ? { ...item, courier: 8 } : item);
    const change = vi.fn(async item => { if (item.idEntrega === 3) throw new Error("Transición rechazada"); });
    const results = await assignDeliveryBatch({ items: [...items, items[0]], freshItems,
      isEligible: item => item.state === "en-camino", isUnchanged: (a, b) => a.courier === b.courier && a.state === b.state,
      assign: change, successMessage: "Estado actualizado correctamente." });
    expect(change.mock.calls.map(([item]) => item.idEntrega)).toEqual([1, 3, 4]);
    expect(results.map(result => result.status)).toEqual(["success", "conflict", "error", "success"]);
    expect(results[0].message).toBe("Estado actualizado correctamente.");
  });
});
