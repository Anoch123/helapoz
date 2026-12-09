
import { useCallback, useMemo, useState } from "react";

import type { CatalogueProductsStatus } from "@/lib/types/helper.type";

export function useCatalogueProductsFilters() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CatalogueProductsStatus | "ALL">("ALL");

  const isFiltered = useMemo(
    () => search.trim().length > 0 || status !== "ALL",
    [search, status],
  );

  const clearFilters = useCallback(() => {
    setSearch("");
    setStatus("ALL");
  }, []);

  return {
    search,
    status,
    isFiltered,
    setSearch,
    setStatus,
    clearFilters,
  };
}
