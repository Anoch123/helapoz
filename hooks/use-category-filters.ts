import { useState } from "react";

import type { CategoryStatusFilter } from "@/lib/types/helper.type";

export function useCategoryFilters() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CategoryStatusFilter>("ALL");

  function clearFilters() {
    setSearch("");
    setStatus("ALL");
  }

  return {
    search,
    setSearch,
    status,
    setStatus,
    isFiltered: search.trim() !== "" || status !== "ALL",
    clearFilters,
  };
}