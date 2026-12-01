import type { Signature } from "@/lib/authoring/codegen";
import type { SqlTable } from "@/lib/types";

// ── DSA signatures (shared with the test generator) ──
export const SIGS: Record<string, Signature> = {
  dsa_factors: { method: "factorPairs", params: [{ name: "num", type: "int" }], returns: "int[][]" },
  dsa_remove: { method: "removeNthFromEnd", params: [{ name: "head", type: "ListNode" }, { name: "n", type: "int" }], returns: "ListNode" },
  dsa_combine: { method: "combine", params: [{ name: "n", type: "int" }, { name: "k", type: "int" }], returns: "int[][]" },
};

// ── SQL schemas (shared with the test generator) ──
export const TABLES: Record<string, SqlTable[]> = {
  sql_mean: [{ name: "items_per_order", columns: [{ name: "item_count", type: "INT" }, { name: "order_occurrences", type: "INT" }] }],
  sql_swap: [{ name: "orders", columns: [{ name: "order_id", type: "INT" }, { name: "item", type: "VARCHAR" }] }],
  sql_status: [
    { name: "advertiser", columns: [{ name: "user_id", type: "VARCHAR" }, { name: "status", type: "VARCHAR" }] },
    { name: "daily_pay", columns: [{ name: "user_id", type: "VARCHAR" }, { name: "paid", type: "DECIMAL(10,2)" }] },
  ],
};
