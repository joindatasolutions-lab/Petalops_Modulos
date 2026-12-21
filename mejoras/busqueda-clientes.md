# Busqueda de Clientes

## Inspeccion y contrato
Componente: src/domain/clients/ClientsPage.jsx; vista: ClientsTableView.jsx; estado nuevo: useClientsSearch.js; servicio: infrastructure/apiClient.js; extraccion de respuestas: clientsDomain.js. El modulo usa JavaScript/JSX, sin tipos TypeScript ni scripts lint/typecheck en package.json.

Verificado en el cliente API: GET /clientes envia empresaID; admite q (normalizado y limitado a 64 caracteres), celular, telefono, soloActivos=true opcional, includeMetrics=true opcional, page y pageSize. No hay evidencia local del contrato de sort, limit o filtro explicito de inactivos en este endpoint. AbortSignal ahora se propaga a fetch. No se encontro implementacion del endpoint Clientes ni se consulto produccion: paginacion real, campos buscables, indices, orden estable, semantica de activos y coste de q vacio requieren verificacion del backend. La empresa sigue resolviendose desde session.empresaID o tenantConfig.empresaId.

## Implementacion
Una peticion de 50 registros por pagina, sin includeMetrics. Entrada normalizada, debounce 350 ms, Enter inmediato, consultas normalizadas identicas no vuelven a dispararse. Cache por empresa, consulta, pagina, tamano y opciones: TTL 45 s, LRU 20 entradas. Crear/editar y actualizar invalidan toda la cache del hook; no existe flujo de eliminacion en este componente. AbortController y contador de peticiones evitan aplicar respuestas obsoletas. Se conservan datos durante revalidacion; cambio de empresa limpia cache y resultados. Error con reintento, vacio, carga inicial y banner de inconsistencias/total desconocido.

Antes: hasta 100 llamadas secuenciales por cambio del input y hasta 30.000 filas retenidas por busqueda. Ahora: una llamada por consulta confirmada/pagina sin cache; cero con cache vigente. Hasta 1.000 filas en cache mas estado visible de 50. El tiempo hasta mostrar resultados depende de una respuesta, no de la suma de todas las paginas. Estas cotas presuponen que el backend respeta pageSize: una respuesta sobredimensionada se recorta y se advierte, pero su transferencia/parseo ya habra ocurrido.

Cambio visible: Excel exporta solamente la pagina y el boton lo indica. Las metricas individuales omitidas se muestran como guion; no se fabrican ceros. El helper antiguo multi-pagina queda para compatibilidad, pero la lista ya no lo utiliza. No se agrega sort ni filtros no verificados. q vacio solicita solo una pagina: comprobar en staging que el servidor respete el limite antes de afirmar coste acotado.

## Backend recomendado
Verificar autorizacion por empresa, paginacion efectiva y total filtrado exacto; orden estable con ID como desempate. Considerar indice compuesto empresa/orden y empresa/estado/orden segun planes reales. Para busqueda textual, definir normalizacion y campos soportados antes de elegir indice (prefijos, texto completo o trigramas segun motor y necesidad). Medir EXPLAIN y latencia con cardinalidad real. Evitar agregaciones de compras en la consulta del directorio; usar endpoint separado. Para paginas profundas considerar cursores como cambio versionado del contrato.

## Verificacion manual pendiente
1. Con empresa 3, escribir rapido, pulsar Enter y comprobar una consulta con el texto normalizado; repetir texto con espacios no debe generar otra.
2. Cambiar paginas, regresar antes de 45 s y comprobar cache; refrescar debe consultar otra vez.
3. Simular red lenta y respuestas fuera de orden; verificar que gana la ultima consulta. Cambiar empresa y verificar limpieza.
4. Crear/editar y comprobar invalidacion; simular error y Reintentar.
5. Simular total ausente, pagina corta con total pendiente y respuesta mayor a 50: comprobar aviso explicito.
6. Verificar exportacion de pagina, vacios y columnas sin metricas. Confirmar paginacion/total con backend de staging antes de desplegar.
