import { describe, it, expect, vi } from "vitest";
import { createClientsCache, normalizeClientQuery } from "../domain/clients/useClientsSearch.js";
describe("clients search cache", () => {
  it("normalizes whitespace and matches the API length limit", () => {
    expect(normalizeClientQuery("  Ana   Maria ")).toBe("Ana Maria");
    expect(normalizeClientQuery("x".repeat(100))).toHaveLength(64);
  });
  it("expires and evicts least recently used entries", () => {
    vi.useFakeTimers();
    const cache = createClientsCache(2, 1000);
    cache.set("a", 1); cache.set("b", 2);
    expect(cache.get("a")).toBe(1);
    cache.set("c", 3);
    expect(cache.get("b")).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(cache.get("a")).toBeNull();
    cache.set("d", 4); cache.clear();
    expect(cache.get("d")).toBeNull();
    vi.useRealTimers();
  });
});
