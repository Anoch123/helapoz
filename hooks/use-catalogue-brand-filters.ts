
"use client";

import { useCallback, useState } from "react";

import type { BrandStatusFilter } from "@/lib/types/helper.type";

export function useCatalogueBrandFilters() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BrandStatusFilter>("ALL");

  const clearFilters = useCallback(() => {
    setSearch("");
    setStatus("ALL");
  }, []);

  const isFiltered = search.trim().length > 0 || status !== "ALL";

  return {
    search,
    status,
    setSearch,
    setStatus,
    clearFilters,
    isFiltered,
  };
}
