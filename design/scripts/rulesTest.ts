/** Who may read and write what, checked against the emulators. See localTest.md. */
const db = "http://127.0.0.1:8085/v1/projects/passmartshop/databases/(default)/documents";
const sign = async (email: string, password: string) => ((await (await fetch("http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) })).json()) as { idToken: string; localId: string });
const admin = await sign("admin@test.local", "test-admin-1");
const customer = await sign("customer@test.local", "test-customer-1");
const head = (token?: string) => ({ "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) });
const s = (v: string) => ({ stringValue: v });
const n = (v: number) => ({ integerValue: String(v) });
const get = (path: string, token?: string) => fetch(`${db}/${path}`, { headers: head(token) });
const patch = (path: string, fields: unknown, token?: string) => fetch(`${db}/${path}`, { method: "PATCH", headers: head(token), body: JSON.stringify({ fields }) });
const del = (path: string, token?: string) => fetch(`${db}/${path}`, { method: "DELETE", headers: head(token) });
const create = (path: string, fields: unknown, token?: string) => fetch(`${db}:commit`, { method: "POST", headers: head(token), body: JSON.stringify({ writes: [{ update: { name: `projects/passmartshop/databases/(default)/documents/${path}/${crypto.randomUUID()}`, fields }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }] }] }) });
const mine = (uid: string, token?: string) => fetch(`${db}:runQuery`, { method: "POST", headers: head(token), body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "orders" }], where: { fieldFilter: { field: { fieldPath: "userId" }, op: "EQUAL", value: s(uid) } } } }) });

const order = (extra: Record<string, unknown> = {}) => ({ customerName: s("A"), customerPhone: s("0712345678"), total: n(100), status: s("pending"), paymentStatus: s("pending"), userId: { nullValue: null }, items: { arrayValue: { values: [{ mapValue: { fields: { productName: s("x"), quantity: n(1) } } }] } }, ...extra });
const product = ((await (await get("products?pageSize=1")).json()) as { documents: { name: string }[] }).documents[0].name.split("/").pop()!;
const review = (extra: Record<string, unknown> = {}) => ({ productId: s(product), rating: n(5), comment: s("Good"), authorName: s("A"), userId: { nullValue: null }, ...extra });

const checks: [string, boolean, () => Promise<Response>][] = [
  ["visitor reads products", true, () => get("products?pageSize=1")],
  ["visitor changes a product", false, () => patch("products/new", { name: s("x") })],
  ["customer changes a product", false, () => patch("products/new", { name: s("x") }, customer.idToken)],
  ["admin changes a product", true, () => patch("products/rules-test", { name: s("x") }, admin.idToken)],
  ["admin deletes a product", true, () => del("products/rules-test", admin.idToken)],
  ["visitor changes a category", false, () => patch("categories/x", { name: s("x") })],
  ["visitor reads the shop settings", true, async () => { const r = await get("settings/shop"); return r.status === 404 ? new Response("") : r; }],
  ["visitor reads the previous settings", false, () => get("settings/previous")],
  ["visitor writes the shop settings", false, () => patch("settings/shop", { a: s("x") })],
  ["customer writes the ads", false, () => patch("settings/ads", { a: s("x") }, customer.idToken)],
  ["visitor lists orders", false, () => get("orders")],
  ["visitor opens an order", false, () => get("orders/test1")],
  ["customer opens someone's order", false, () => get("orders/test1", customer.idToken)],
  ["visitor changes an order", false, () => patch("orders/test1", { status: s("delivered") })],
  ["admin lists orders", true, () => get("orders", admin.idToken)],
  ["visitor places an order", true, () => create("orders", order())],
  ["customer places an order", true, () => create("orders", order({ userId: s(customer.localId) }), customer.idToken)],
  ["customer reads their own orders", true, () => mine(customer.localId, customer.idToken)],
  ["visitor reads them", false, () => mine(customer.localId)],
  ["visitor orders in someone's name", false, () => create("orders", order({ userId: s(customer.localId) }))],
  ["order that says it is paid", false, () => create("orders", order({ paymentStatus: s("completed") }))],
  ["order without products", false, () => create("orders", order({ items: { arrayValue: {} } }))],
  ["visitor lists order steps", false, () => get("tracking")],
  ["visitor writes an order step", false, () => patch("tracking/x", { status: s("x") })],
  ["admin writes an order step", true, () => patch("tracking/PSM-TEST-2", { status: s("shipped") }, admin.idToken)],
  ["visitor reads one order step", true, () => get("tracking/PSM-TEST-2")],
  ["visitor writes a review", true, () => create("reviews", review())],
  ["review with 9 stars", false, () => create("reviews", review({ rating: n(9) }))],
  ["review of a product that is not there", false, () => create("reviews", review({ productId: s("nothing") }))],
  ["visitor reads customers", false, () => get("users")],
  ["customer saves their own profile", true, () => patch(`users/${customer.localId}`, { username: s("x") }, customer.idToken)],
  ["customer opens another profile", false, () => get(`users/${admin.localId}`, customer.idToken)],
  ["visitor writes somewhere else", false, () => patch("other/x", { a: s("x") })],
];
let wrong = 0;
for (const [name, allowed, run] of checks) {
  const res = await run();
  const good = allowed ? res.ok : res.status === 403;
  if (!good) wrong++;
  console.log(`${good ? "ok   " : "WRONG"} ${name}: ${res.status}${good ? "" : ` ${(await res.text()).slice(0, 200)}`}`);
}
console.log(wrong ? `${wrong} of ${checks.length} wrong` : `all ${checks.length} right`);
process.exit(wrong ? 1 : 0);
export {};
