import { useCallback, useEffect, useRef, useState } from "react";
import { extractClientItems, extractPayloadTotalValue } from "./clientsDomain.js";

export const normalizeClientQuery = value => String(value || "").trim().replace(/\s+/g, " ").slice(0, 64);
export function createClientsCache(limit = 20, ttl = 45000) {
  const entries = new Map();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return null;
      entries.delete(key);
      if (Date.now() - entry.time >= ttl) return null;
      entries.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, { value, time: Date.now() });
      while (entries.size > limit) entries.delete(entries.keys().next().value);
    },
    clear() { entries.clear(); },
  };
}

export function useClientsSearch(api, empresaId, pageSize = 50) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ items: [], total: null, loading: true, loaded: false, error: "", warning: "" });
  const cache = useRef(createClientsCache());
  const requestId = useRef(0);
  const controller = useRef(null);
  const tenant = useRef(empresaId);
  const normalized = normalizeClientQuery(q);
  const commit = useCallback(() => {
    if (query !== normalized) {
      controller.current?.abort();
      requestId.current += 1;
      setPage(1);
      setQuery(normalized);
    }
  }, [normalized, query]);
  useEffect(() => {
    const timer = setTimeout(commit, 350);
    return () => clearTimeout(timer);
  }, [commit]);
  const refresh = useCallback(() => {
    cache.current.clear();
    controller.current?.abort();
    requestId.current += 1;
    setRevision(value => value + 1);
  }, []);
  useEffect(() => {
    const id = ++requestId.current;
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    if (tenant.current !== empresaId) {
      tenant.current = empresaId;
      cache.current.clear();
      setState({ items: [], total: null, loading: true, loaded: false, error: "", warning: "" });
      setPage(1);
      if (page !== 1) return () => abort.abort();
    }
    const key = JSON.stringify([empresaId, query, page, pageSize, false, false]);
    const cached = cache.current.get(key);
    if (cached) {
      setState(cached);
      return () => abort.abort();
    }
    setState(current => ({ ...current, loading: true, error: "" }));
    api.listarClientes({ empresaId, q: query, page, pageSize, soloActivos: false, includeMetrics: false, signal: abort.signal })
      .then(payload => {
        if (abort.signal.aborted || id !== requestId.current) return;
        const rows = extractClientItems(payload);
        const total = extractPayloadTotalValue(payload);
        const items = rows.slice(0, pageSize);
        const inconsistent = rows.length > pageSize || (total != null && rows.length < Math.min(pageSize, Math.max(0, total - (page - 1) * pageSize)));
        const warning = inconsistent
          ? `Resultados parciales: ${items.length} mostrados en esta pagina de ${total ?? "total desconocido"}. El servidor devolvio una pagina inconsistente.`
          : total == null ? `Resultados parciales: ${items.length} mostrados; el servidor no informa el total. Usa Siguiente para continuar.` : "";
        const next = { items, total, warning, loading: false, loaded: true, error: "" };
        cache.current.set(key, next);
        setState(next);
      }).catch(error => {
        if (abort.signal.aborted || id !== requestId.current) return;
        setState(current => ({ ...current, loading: false, error: error.message || "No fue posible cargar clientes." }));
      });
    return () => abort.abort();
  }, [api, empresaId, query, page, pageSize, revision]);
  return { ...state, q, setQ, page, setPage, commit, refresh };
}
