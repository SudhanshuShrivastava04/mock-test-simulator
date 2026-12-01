// Verifies "SQL + DSA Assessment 3" on the real judge: correct solutions in Python / Java / C++
// (and several SQL styles) pass every test; typical mistakes lose marks.
//   npx tsx --conditions=react-server tools/check-paper-3.mts [question-id]
import fs from "node:fs";
for (const f of [".env.local", ".env.development.local"]) for (const l of fs.readFileSync(f, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
const { SET2 } = await import("@/lib/papers/sql-dsa-3/paper");
const { judgeDSA, judgeSQL } = await import("@/lib/judge");
const q = (id: string) => SET2.find((x) => x.id === id)!.coding!;

type Job = { id: string; name: string; lang: "python" | "java" | "cpp" | "sql"; code: string; expect: "all" | "some-fail" };
const J: Job[] = [];
const add = (id: string, name: string, lang: Job["lang"], code: string, expect: Job["expect"] = "all") => J.push({ id, name, lang, code, expect });

// ── factor pairs ──
add("dsa_factors", "py", "python", `class Solution:
    def factorPairs(self, num: int) -> List[List[int]]:
        out, a = [], 2
        while a * a <= num:
            if num % a == 0: out.append([a, num // a])
            a += 1
        return out
`);
add("dsa_factors", "java", "java", `class Solution { public int[][] factorPairs(int num) { java.util.List<int[]> out = new java.util.ArrayList<>(); for (long a = 2; a * a <= num; a++) if (num % a == 0) out.add(new int[]{(int) a, (int) (num / a)}); return out.toArray(new int[0][]); } }`);
add("dsa_factors", "cpp", "cpp", `class Solution { public: vector<vector<int>> factorPairs(int num) { vector<vector<int>> out; for (long long a = 2; a * a <= num; a++) if (num % a == 0) out.push_back({(int) a, (int) (num / a)}); return out; } };`);
add("dsa_factors", "py stops once a > num // a", "python", `class Solution:
    def factorPairs(self, num):
        out = []
        for a in range(2, num):
            b = num // a
            if a > b: break
            if a * b == num: out.append([a, b])
        return out
`);
add("dsa_factors", "java int overflow (a*a)", "java", `class Solution { public int[][] factorPairs(int num) { java.util.List<int[]> out = new java.util.ArrayList<>(); for (int a = 2; a * a <= num; a++) if (num % a == 0) out.add(new int[]{a, num / a}); return out.toArray(new int[0][]); } }`, "some-fail");
add("dsa_factors", "py includes [1, num]", "python", `class Solution:
    def factorPairs(self, num):
        out, a = [], 1
        while a * a <= num:
            if num % a == 0: out.append([a, num // a])
            a += 1
        return out
`, "some-fail");

// ── remove nth from end ──
add("dsa_remove", "py one pass", "python", `class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        dummy = ListNode(0, head); fast = slow = dummy
        for _ in range(n + 1): fast = fast.next
        while fast: fast, slow = fast.next, slow.next
        slow.next = slow.next.next
        return dummy.next
`);
add("dsa_remove", "java", "java", `class Solution { public ListNode removeNthFromEnd(ListNode head, int n) { ListNode d = new ListNode(0, head), f = d, s = d; for (int i = 0; i <= n; i++) f = f.next; while (f != null) { f = f.next; s = s.next; } s.next = s.next.next; return d.next; } }`);
add("dsa_remove", "cpp", "cpp", `class Solution { public: ListNode* removeNthFromEnd(ListNode* head, int n) { ListNode d(0, head); ListNode *f = &d, *s = &d; for (int i = 0; i <= n; i++) f = f->next; while (f) { f = f->next; s = s->next; } s->next = s->next->next; return d.next; } };`);
add("dsa_remove", "py breaks when removing the head", "python", `class Solution:
    def removeNthFromEnd(self, head, n):
        size, cur = 0, head
        while cur: size += 1; cur = cur.next
        prev = head
        for _ in range(size - n - 1): prev = prev.next
        prev.next = prev.next.next if prev.next else None
        return head
`, "some-fail");

// ── combinations ──
add("dsa_combine", "py backtracking", "python", `class Solution:
    def combine(self, n: int, k: int) -> List[List[int]]:
        out, cur = [], []
        def go(s):
            if len(cur) == k: out.append(cur[:]); return
            for i in range(s, n + 1):
                cur.append(i); go(i + 1); cur.pop()
        go(1)
        return out
`);
add("dsa_combine", "py itertools, reversed order", "python", `class Solution:
    def combine(self, n, k):
        return [list(c) for c in itertools.combinations(range(1, n + 1), k)][::-1]
`);
add("dsa_combine", "java", "java", `class Solution { java.util.List<int[]> out = new java.util.ArrayList<>(); public int[][] combine(int n, int k) { go(1, n, k, new int[k], 0); return out.toArray(new int[0][]); } void go(int s, int n, int k, int[] cur, int d) { if (d == k) { out.add(cur.clone()); return; } for (int i = s; i <= n - (k - d) + 1; i++) { cur[d] = i; go(i + 1, n, k, cur, d + 1); } } }`);
add("dsa_combine", "cpp", "cpp", `class Solution { public: vector<vector<int>> combine(int n, int k) { vector<vector<int>> out; vector<int> cur; function<void(int)> go = [&](int s) { if ((int)cur.size() == k) { out.push_back(cur); return; } for (int i = s; i <= n; i++) { cur.push_back(i); go(i + 1); cur.pop_back(); } }; go(1); return out; } };`);
add("dsa_combine", "py permutations instead", "python", `class Solution:
    def combine(self, n, k):
        return [list(c) for c in itertools.permutations(range(1, n + 1), k)] if n <= 8 else []
`, "some-fail");

// ── SQL: compressed mean ──
add("sql_mean", "cast decimal", "sql", `SELECT ROUND(CAST(SUM(item_count * order_occurrences) AS DECIMAL(18,4)) / SUM(order_occurrences), 1) AS mean FROM items_per_order;`);
add("sql_mean", "mysql style", "sql", "SELECT ROUND(SUM(item_count * order_occurrences) / SUM(order_occurrences), 1) AS `mean` FROM items_per_order");
add("sql_mean", "plain AVG (ignores weights)", "sql", `SELECT ROUND(AVG(item_count), 1) AS mean FROM items_per_order`, "some-fail");
add("sql_mean", "integer division", "sql", `SELECT ROUND(SUM(item_count * order_occurrences) // SUM(order_occurrences), 1) AS mean FROM items_per_order`, "some-fail");

// ── SQL: swapped order ids ──
add("sql_swap", "window count", "sql", `SELECT CASE WHEN order_id % 2 = 0 THEN order_id - 1
            WHEN order_id = (SELECT MAX(order_id) FROM orders) THEN order_id
            ELSE order_id + 1 END AS corrected_order_id, item
FROM orders ORDER BY corrected_order_id;`);
add("sql_swap", "lead/lag", "sql", `SELECT order_id AS corrected_order_id,
  CASE WHEN order_id % 2 = 1 THEN COALESCE(LEAD(item) OVER (ORDER BY order_id), item) ELSE LAG(item) OVER (ORDER BY order_id) END AS item
FROM orders ORDER BY corrected_order_id`);
add("sql_swap", "forgets the odd last row", "sql", `SELECT CASE WHEN order_id % 2 = 0 THEN order_id - 1 ELSE order_id + 1 END AS corrected_order_id, item FROM orders ORDER BY corrected_order_id`, "some-fail");

// ── SQL: advertiser status ──
add("sql_status", "union of ids + left joins", "sql", `WITH ids AS (SELECT user_id FROM advertiser UNION SELECT user_id FROM daily_pay)
SELECT i.user_id,
  CASE WHEN p.user_id IS NULL THEN 'CHURN' WHEN a.status IS NULL THEN 'NEW' WHEN a.status = 'CHURN' THEN 'RESURRECT' ELSE 'EXISTING' END AS new_status
FROM ids i LEFT JOIN advertiser a ON a.user_id = i.user_id LEFT JOIN daily_pay p ON p.user_id = i.user_id
ORDER BY i.user_id;`);
add("sql_status", "mysql IF", "sql", "SELECT COALESCE(a.user_id, p.user_id) AS user_id, IF(p.user_id IS NULL, 'CHURN', IF(a.user_id IS NULL, 'NEW', IF(a.status = 'CHURN', 'RESURRECT', 'EXISTING'))) AS new_status FROM advertiser a FULL JOIN daily_pay p USING (user_id) ORDER BY 1");
add("sql_status", "left join only (drops brand-new)", "sql", `SELECT a.user_id, CASE WHEN p.user_id IS NULL THEN 'CHURN' WHEN a.status = 'CHURN' THEN 'RESURRECT' ELSE 'EXISTING' END AS new_status FROM advertiser a LEFT JOIN daily_pay p ON a.user_id = p.user_id ORDER BY a.user_id`, "some-fail");
add("sql_status", "RESURRECT stays RESURRECT", "sql", `SELECT COALESCE(a.user_id, p.user_id) AS user_id, CASE WHEN p.user_id IS NULL THEN 'CHURN' WHEN a.user_id IS NULL THEN 'NEW' WHEN a.status IN ('CHURN','RESURRECT') THEN 'RESURRECT' ELSE 'EXISTING' END AS new_status FROM advertiser a FULL OUTER JOIN daily_pay p ON a.user_id = p.user_id ORDER BY 1`, "some-fail");

const ONLY = process.argv[2];
const limit = <T,>(n: number) => { let active = 0; const w: (() => void)[] = []; return async (f: () => Promise<T>) => { while (active >= n) await new Promise<void>((r) => w.push(r)); active++; try { return await f(); } finally { active--; w.shift()?.(); } }; };
const gate = limit<string>(4);
const results = await Promise.all(J.filter((j) => !ONLY || j.id === ONLY).map((j) => gate(async () => {
  const spec = q(j.id);
  try {
    const r = j.lang === "sql" ? await judgeSQL(j.code, spec, spec.tests) : await judgeDSA(j.lang, j.code, spec, spec.tests);
    const passed = r.compileError ? 0 : r.results.filter((x) => x.status === "pass").length;
    const ok = j.expect === "all" ? passed === spec.tests.length : passed < spec.tests.length;
    const bad = r.results.map((x, i) => (x.status === "pass" ? null : `${i + 1}:${x.status}${x.why ? `(${x.why})` : x.error ? `(${String(x.error).slice(0, 60)})` : ""}`)).filter(Boolean).slice(0, 4).join(" ");
    return `${ok ? "OK  " : "FAIL"} ${j.id.padEnd(12)} ${j.name.padEnd(36)} ${passed}/${spec.tests.length}${r.compileError ? " COMPILE: " + r.compileError.slice(0, 150) : ""} ${bad}`;
  } catch (e) {
    return `FAIL ${j.id.padEnd(12)} ${j.name.padEnd(36)} threw ${(e as Error).message}`;
  }
})));
console.log(results.join("\n"));
console.log(results.some((r) => r.startsWith("FAIL")) ? "\nSOME CHECKS FAILED" : "\nall checks passed");
