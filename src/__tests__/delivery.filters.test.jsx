import { describe, expect, it } from "vitest";

import {
  buildDeliveryAdminQueryPlan,
  deliveryMatchesSelectedDate,
  buildRegularizeDeliveryPayload,
  deliveryArrangementName,
  isDeliveryAllowedProductionStatus,
  deliveryMatchesSearch,
  deliveryMatchesOperationalView,
  deliveryOrderCodeLabel,
  isStorePickupDelivery,
  noveltyCourierName,
  resolveDetailArrangementName,
} from "../domain/delivery/DeliveryPage.jsx";

describe("filtros de domicilios", () => {
  const estefania = {
    numeroPedido: 101074,
    destinatario: "Estefanía Portela",
    cliente: "María Gómez",
    telefonoDestino: "300 123 4567",
    direccion: "Calle 80 # 12-34",
    barrio: "Chapinero",
    domiciliario: "José Pérez",
    estadoEntregaCodigo: "ENTREGADO",
    fechaEntregaProgramada: "2026-11-20T10:00:00-05:00",
  };

  it.each(["Estefanía Portela", "estefania portela", "PORTELA", "María", "3001234567", "Calle 80", "Chapinero", "José"])("busca %s en todas las fechas y estados", search => {
    const plan = buildDeliveryAdminQueryPlan({ fechaFiltro: "2026-11-29", statusFilter: "pendiente", deliverySearch: search });
    expect(plan.q).toBe(search);
    expect(plan.fecha).toBeNull();
    expect(plan.primaryFilter).toBe("todos");
    expect(plan.filtersToFetch).toEqual(["todos"]);
    expect(plan.useFallbackFilters).toBe(false);
    expect(deliveryMatchesSearch(estefania, search)).toBe(true);
    expect(deliveryMatchesSelectedDate(estefania, "2026-11-29", search)).toBe(true);
  });

  it("restaura los filtros al limpiar el buscador", () => {
    const plan = buildDeliveryAdminQueryPlan({ fechaFiltro: "2026-11-29", statusFilter: "pendiente", deliverySearch: "   " });
    expect(plan.q).toBe("");
    expect(plan.fecha).toBe("2026-11-29");
    expect(plan.primaryFilter).toBe("pendientes");
    expect(deliveryMatchesSelectedDate(estefania, "2026-11-29", "")).toBe(false);
    expect(deliveryMatchesSearch(estefania, "Otro destinatario")).toBe(false);
  });
  it("muestra el nombre del domiciliario de la novedad usando su ID historico", () => {
    const couriers = [{ idDomiciliario: 66, nombre: "Ana Perez" }, { idDomiciliario: 67, nombre: "Luis Gomez", activo: false }];
    expect(noveltyCourierName({ domiciliarioID: 66 }, couriers)).toBe("Ana Perez");
    expect(noveltyCourierName({ domiciliario_id: "67" }, couriers)).toBe("Luis Gomez");
    expect(noveltyCourierName({ domiciliarioID: 66, nombre_domiciliario: "Nombre historico" }, couriers)).toBe("Nombre historico");
    expect(noveltyCourierName({}, couriers)).toBe("Sin asignar");
    expect(noveltyCourierName({ domiciliarioID: 99 }, couriers)).toBe("Nombre no disponible");
  });
  it("organiza las vistas operativas con los estados existentes", () => {
    const delivered = { estadoEntregaCodigo: "ENTREGADO" };
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "ASIGNADO" }, "operativos")).toBe(true);
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "NOENTREGADO" }, "operativos")).toBe(false);
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "REPROGRAMADO" }, "operativos")).toBe(false);
    expect(deliveryMatchesOperationalView(delivered, "operativos")).toBe(false);
    expect(deliveryMatchesOperationalView(delivered, "finalizados")).toBe(true);
    expect(deliveryMatchesOperationalView(delivered, "todos")).toBe(true);
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "NOENTREGADO" }, "incidencias")).toBe(true);
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "REPROGRAMADO" }, "incidencias")).toBe(true);
    expect(deliveryMatchesOperationalView({ estadoEntregaCodigo: "ASIGNADO" }, "incidencias")).toBe(false);
  });
  it("encuentra pedidos entregados cuando el backend responde campos snake_case", () => {
    const deliveredOrder = {
      estado_entrega_codigo: "ENTREGADO",
      numero_pedido: 96456,
      codigo_pedido: "FL-96456",
      id_pedido: 123,
      id_entrega: 456,
      cliente_nombre: "Cliente prueba",
      telefono_destino: "3001234567",
      direccion_destino: "Calle 123",
      resumen_productos: "Ramo",
    };

    expect(deliveryMatchesSearch(deliveredOrder, "96456")).toBe(true);
    expect(deliveryMatchesSearch(deliveredOrder, "FL-96456")).toBe(true);
    expect(deliveryMatchesSearch(deliveredOrder, "Cliente prueba")).toBe(true);
  });

  it("incluye el nombre del arreglo en los valores de busqueda", () => {
    const order = {
      numeroPedido: 123,
      nombre_arreglo: "Ramo Primavera",
    };

    expect(deliveryArrangementName(order)).toBe("Ramo Primavera");
    expect(deliveryMatchesSearch(order, "primavera")).toBe(true);
  });

  it("muestra el numero de pedido sin prefijo FLR", () => {
    expect(deliveryOrderCodeLabel({ numeroPedido: "FLR-54678" })).toBe("54678");
    expect(deliveryOrderCodeLabel({ numero_pedido: "54679" })).toBe("54679");
  });

  it("resuelve el nombre del producto desde el detalle del pedido", () => {
    const detail = {
      data: {
        productos: [
          { nombreProducto: "Personalizado 0096" },
        ],
      },
    };

    expect(resolveDetailArrangementName(detail)).toBe("Personalizado 0096");
  });

  it("detecta entregas que son para tienda", () => {
    expect(isStorePickupDelivery({ tipo_entrega: "recogida_en_tienda" })).toBe(true);
    expect(isStorePickupDelivery({ tipoEntrega: "Entrega en tiendas" })).toBe(true);
    expect(isStorePickupDelivery({ direccion: "Recoger En Tienda" })).toBe(true);
    expect(isStorePickupDelivery({ tipoEntrega: "domicilio" })).toBe(false);
  });

  it("solo permite domicilios con produccion en ParaEntrega cuando el backend envia ese estado", () => {
    expect(isDeliveryAllowedProductionStatus({ estadoProduccion: "ParaEntrega" })).toBe(true);
    expect(isDeliveryAllowedProductionStatus({ estado_produccion: "PARA_ENTREGA" })).toBe(true);
    expect(isDeliveryAllowedProductionStatus({ estadoProduccion: "EnProduccion" })).toBe(false);
    expect(isDeliveryAllowedProductionStatus({ estadoProduccion: "Pendiente" })).toBe(false);
  });

  it("valida todas las producciones del pedido antes de mostrarlo en domicilios", () => {
    expect(isDeliveryAllowedProductionStatus({
      producciones: [
        { estado: "ParaEntrega" },
        { estadoProduccion: "PARA_ENTREGA" },
      ],
    })).toBe(true);

    expect(isDeliveryAllowedProductionStatus({
      producciones: [
        { estado: "ParaEntrega" },
        { estadoProduccion: "EnProduccion" },
      ],
    })).toBe(false);
  });

  it("arma el payload masivo para regularizar entregas", () => {
    expect(buildRegularizeDeliveryPayload({
      fechaEntrega: "2026-08-17",
      domiciliarioId: "123",
      motivo: "Pedido entregado fisicamente pero no asignado en el sistema",
      pedidosText: "98047 10:15\n98051,10:30",
    })).toEqual({
      fecha_entrega: "2026-08-17",
      domiciliario_id: 123,
      motivo: "Pedido entregado fisicamente pero no asignado en el sistema",
      pedidos: [
        { pedido_id: 98047, hora_entrega: "10:15" },
        { pedido_id: 98051, hora_entrega: "10:30" },
      ],
    });
  });

  it("valida motivo y hora al regularizar entregas", () => {
    expect(() => buildRegularizeDeliveryPayload({
      fechaEntrega: "2026-08-17",
      domiciliarioId: "123",
      motivo: "corto",
      pedidosText: "98047 10:15",
    })).toThrow(/minimo 10/);

    expect(() => buildRegularizeDeliveryPayload({
      fechaEntrega: "2026-08-17",
      domiciliarioId: "123",
      motivo: "Pedido entregado fisicamente",
      pedidosText: "98047 25:99",
    })).toThrow(/HH:MM/);
  });
});
