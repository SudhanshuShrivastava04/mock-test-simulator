// Builds lib/papers/sql-dsa-3/tests.json for "SQL + DSA Assessment 3".
//   npx tsx --conditions=react-server tools/make-paper-3.mts
// DSA expected values come from JS reference solutions; SQL expected tables from reference queries
// run on the judge. tools/check-paper-3.mts then verifies other languages and SQL styles.
import fs from "node:fs";
for (const f of [".env.local", ".env.development.local"]) for (const l of fs.readFileSync(f, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
const { SIGS, TABLES } = await import("@/lib/papers/sql-dsa-3/schema");
const { encodeArgs, canon, showArgs, outputType } = await import("@/lib/authoring/codegen");
const { judgeSQL } = await import("@/lib/judge");
import type { TestCase } from "@/lib/types";

let seed = 20261201;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function dsaTests(id: string, cases: { args: unknown[]; sample?: boolean }[], ref: (...a: never[]) => unknown): TestCase[] {
  const sig = SIGS[id];
  return cases.map(({ args, sample }) => {
    const out = (ref as (...a: unknown[]) => unknown)(...structuredClone(args));
    return { input: encodeArgs(sig, args), expected: canon(outputType(sig), out), ...(sample ? { sample: true, show: showArgs(sig, args) } : {}) };
  });
}

// ── DSA: factor pairs ──
const factorPairs = (n: number) => { const out: number[][] = []; for (let a = 2; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]); return out; };
const factors = dsaTests("dsa_factors", [
  { args: [12], sample: true }, { args: [36], sample: true }, { args: [13], sample: true },
  { args: [1] }, { args: [4] }, { args: [2] },
  { args: [2147483647] },  // prime: a loop up to num is far too slow
  { args: [735134400] },   // 1,344 divisors
  { args: [2147395600] },  // 46340², a perfect square near the limit
  { args: [1073741824] },  // 2^30
], factorPairs);

// ── DSA: remove nth from end ──
const removeNth = (h: number[], n: number) => { const a = [...h]; a.splice(a.length - n, 1); return a; };
const list = (len: number) => Array.from({ length: len }, () => ri(0, 100));
const big = list(100000);
const remove = dsaTests("dsa_remove", [
  { args: [[1, 2, 3, 4, 5], 2], sample: true }, { args: [[1], 1], sample: true }, { args: [[1, 2], 1], sample: true },
  { args: [[1, 2], 2] },                 // remove the head
  { args: [[7, 7, 7, 7], 4] },
  { args: [[5, 6, 7, 8, 9], 5] },
  { args: [[5, 6, 7, 8, 9], 1] },        // remove the tail
  { args: [list(30), 15] },
  { args: [list(1000), 1] },
  { args: [big, 100000] },               // head of a long list
  { args: [big, 50000] },
  { args: [list(99999), 1] },
], removeNth);

// ── DSA: combinations (any order of combinations; each in increasing order) ──
function combine(n: number, k: number) {
  const out: number[][] = [], cur: number[] = [];
  const go = (s: number) => { if (cur.length === k) { out.push([...cur]); return; } for (let i = s; i <= n - (k - cur.length) + 1; i++) { cur.push(i); go(i + 1); cur.pop(); } };
  go(1);
  return out;
}
const combos = dsaTests("dsa_combine", [
  { args: [4, 2], sample: true }, { args: [1, 1], sample: true },
  { args: [5, 5] }, { args: [5, 1] }, { args: [3, 2] }, { args: [6, 3] },
  { args: [20, 1] }, { args: [20, 20] }, { args: [20, 19] },
  { args: [20, 3] }, { args: [15, 7] }, { args: [16, 8] },  // 12,870 combinations
], combine);

// ── SQL ──
const REF: Record<string, string> = {
  sql_mean: `SELECT ROUND(SUM(item_count * order_occurrences) * 1.0 / SUM(order_occurrences), 1) AS mean FROM items_per_order`,
  sql_swap: `WITH c AS (SELECT COUNT(*) AS n FROM orders)
SELECT CASE WHEN order_id % 2 = 1 AND order_id = c.n THEN order_id WHEN order_id % 2 = 1 THEN order_id + 1 ELSE order_id - 1 END AS corrected_order_id, item
FROM orders CROSS JOIN c ORDER BY corrected_order_id`,
  sql_status: `SELECT COALESCE(a.user_id, p.user_id) AS user_id,
  CASE WHEN p.user_id IS NULL THEN 'CHURN'
       WHEN a.user_id IS NULL THEN 'NEW'
       WHEN a.status = 'CHURN' THEN 'RESURRECT'
       ELSE 'EXISTING' END AS new_status
FROM advertiser a FULL OUTER JOIN daily_pay p ON a.user_id = p.user_id
ORDER BY 1`,
};

// mean: avoid datasets whose mean sits right on a rounding edge (x.x5), so every correct method agrees
function meanSet(rows: number): number[][] {
  for (;;) {
    const counts = shuffle(Array.from({ length: 12 }, (_, i) => i + 1)).slice(0, rows);
    const set = counts.map((c) => [c, ri(1, 5000)]);
    const tot = set.reduce((t, [c, o]) => t + c * o, 0), ord = set.reduce((t, [, o]) => t + o, 0);
    const x = (tot / ord) * 10;
    if (Math.abs(x - Math.floor(x) - 0.5) > 0.01) return set;
  }
}
const meanSets = [
  { sample: true, items_per_order: [[1, 500], [2, 1000], [3, 800], [4, 1000]] },
  { items_per_order: [[5, 1]] },
  { items_per_order: [[1, 1], [2, 1]] },       // 1.5 exactly: no rounding needed
  { items_per_order: [[1, 2], [2, 1]] },       // 1.333… → 1.3 (integer division gives 1)
  { items_per_order: [[3, 7], [1, 2], [10, 1]] }, // unsorted rows
  { items_per_order: meanSet(6) }, { items_per_order: meanSet(10) }, { items_per_order: meanSet(12) },
];

const FOOD = ["Chow Mein", "Pizza", "Pad Thai", "Butter Chicken", "Eggrolls", "Burger", "Tandoori Chicken", "Sushi", "Ramen", "Tacos", "Biryani", "Falafel", "Paneer Tikka", "Dosa", "Pho", "Gyoza", "Lasagna", "Momos", "Shawarma", "Kebab"];
const swapSet = (n: number) => shuffle(Array.from({ length: n }, (_, i) => [i + 1, `${FOOD[ri(0, FOOD.length - 1)]}${n > 20 ? ` #${i + 1}` : ""}`]));
const swapSets = [
  { sample: true, orders: [[1, "Chow Mein"], [2, "Pizza"], [3, "Pad Thai"], [4, "Butter Chicken"], [5, "Eggrolls"], [6, "Burger"], [7, "Tandoori Chicken"]] },
  { orders: [[1, "Dosa"]] },                   // one order: nothing to swap
  { orders: [[2, "Pho"], [1, "Ramen"]] },      // two orders, stored out of order
  { orders: swapSet(4) }, { orders: swapSet(5) }, { orders: swapSet(10) }, { orders: swapSet(11) },
  { orders: swapSet(100) }, { orders: swapSet(255) }, { orders: swapSet(600) },
];

const STATUSES = ["NEW", "EXISTING", "CHURN", "RESURRECT"];
function statusSet(nUsers: number, payRate: number, brandNew: number) {
  const ids = shuffle(Array.from({ length: nUsers + brandNew }, (_, i) => `adv_${String(i + 1).padStart(3, "0")}`));
  const known = ids.slice(0, nUsers), fresh = ids.slice(nUsers);
  const advertiser = known.map((u) => [u, STATUSES[ri(0, 3)]]);
  const daily_pay = [...known.filter(() => rnd() < payRate), ...fresh].map((u) => [u, (ri(100, 99999) / 100).toFixed(2)]);
  return { advertiser: shuffle(advertiser), daily_pay: shuffle(daily_pay) };
}
const statusSets = [
  { sample: true, advertiser: [["bing", "NEW"], ["yahoo", "NEW"], ["alibaba", "EXISTING"]], daily_pay: [["yahoo", "45.00"], ["alibaba", "100.00"], ["target", "13.00"]] },
  // every transition once
  { advertiser: [["a1", "NEW"], ["a2", "NEW"], ["a3", "EXISTING"], ["a4", "EXISTING"], ["a5", "CHURN"], ["a6", "CHURN"], ["a7", "RESURRECT"], ["a8", "RESURRECT"]], daily_pay: [["a1", "5.00"], ["a3", "9.99"], ["a5", "1.00"], ["a7", "20.00"]] },
  { advertiser: [["solo", "CHURN"]], daily_pay: [] },                 // nobody paid
  { advertiser: [], daily_pay: [["x", "1.00"], ["y", "2.00"]] },      // only brand-new advertisers
  { advertiser: [["meta", "CHURN"], ["google", "RESURRECT"]], daily_pay: [["meta", "10.00"], ["google", "10.00"]] },
  { advertiser: [["Zeta", "NEW"], ["alpha", "NEW"], ["Beta", "EXISTING"]], daily_pay: [["alpha", "3.00"]] }, // mixed-case ids sort as text
  statusSet(10, 0.5, 2), statusSet(25, 0.3, 4), statusSet(40, 0.7, 5), statusSet(80, 0.5, 10), statusSet(150, 0.4, 20), statusSet(300, 0.6, 25),
];

async function sqlTests(id: string, sets: Record<string, unknown>[]): Promise<TestCase[]> {
  const tables = TABLES[id];
  const tests: TestCase[] = sets.map((s) => ({ data: Object.fromEntries(tables.map((t) => [t.name, s[t.name] as unknown[][]])), expected: null, ...(s.sample ? { sample: true } : {}) }));
  const r = await judgeSQL(REF[id], { kind: "sql", ordered: true, tables, starter: "", tests: [] }, tests);
  if (r.compileError) throw new Error(`${id}: ${r.compileError}`);
  r.results.forEach((x, i) => { if (!x.got) throw new Error(`${id} dataset ${i + 1}: ${x.error}`); tests[i].expected = x.got; });
  return tests;
}

const [mean, swap, status] = await Promise.all([sqlTests("sql_mean", meanSets), sqlTests("sql_swap", swapSets), sqlTests("sql_status", statusSets)]);
const out = { sql_mean: mean, sql_swap: swap, sql_status: status, dsa_factors: factors, dsa_remove: remove, dsa_combine: combos };
fs.writeFileSync("lib/papers/sql-dsa-3/tests.json", JSON.stringify(out));
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(12), `${v.length} tests`, v.filter((t) => t.sample).length, "sample", JSON.stringify(v[0].expected).slice(0, 100));
console.log("size", (fs.statSync("lib/papers/sql-dsa-3/tests.json").size / 1024).toFixed(0), "KB");
