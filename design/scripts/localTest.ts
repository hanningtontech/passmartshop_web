/** Fills the emulators with the public products and a test admin. See localTest.md. */
const live = "https://firestore.googleapis.com/v1/projects/passmartshop/databases/(default)/documents";
const local = live.replace("https://firestore.googleapis.com", "http://127.0.0.1:8085");
const auth = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const owner = { Authorization: "Bearer owner", "Content-Type": "application/json" };

async function put(path: string, fields: unknown) {
  const res = await fetch(`${local}/${path}`, { method: "PATCH", headers: owner, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
}

for (const name of ["products", "categories"]) {
  let token = "";
  let count = 0;
  do {
    const page = (await (await fetch(`${live}/${name}?pageSize=100&pageToken=${token}`)).json()) as { documents?: { name: string; fields: unknown }[]; nextPageToken?: string };
    await Promise.all((page.documents ?? []).map((d) => put(`${name}/${d.name.split("/").pop()}`, d.fields)));
    count += page.documents?.length ?? 0;
    token = page.nextPageToken ?? "";
  } while (token);
  console.log(`${name}: ${count}`);
}

for (const [email, password, role] of [["admin@test.local", "test-admin-1", "admin"], ["customer@test.local", "test-customer-1", ""]]) {
  await fetch(`${auth}/accounts:signUp?key=x`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  const user = (await (await fetch(`${auth}/accounts:signInWithPassword?key=x`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) })).json()) as { localId: string };
  if (role) await fetch(`${auth}/projects/passmartshop/accounts:update`, { method: "POST", headers: owner, body: JSON.stringify({ localId: user.localId, customAttributes: JSON.stringify({ role }) }) });
  console.log(`user: ${email}`);
}

const s = (v: string) => ({ stringValue: v });
const order = (name: string, pay: string, paid: string, status: string, hours: number) => ({
  orderNumber: s(`PSM-TEST-${hours}`), customerName: s(name), customerPhone: s("0700000000"), shippingAddress: s("Test street 1"), shippingCity: s("Nairobi"), subtotal: { doubleValue: 4599 }, shippingCost: { integerValue: "0" }, total: { doubleValue: 4599 }, currency: s("KSh"), paymentMethod: s(pay), paymentStatus: s(paid), status: s(status), createdAt: { timestampValue: new Date(Date.now() - hours * 36e5).toISOString() },
  items: { arrayValue: { values: [{ mapValue: { fields: { productName: s("Test deep fryer"), quantity: { integerValue: "1" }, price: { doubleValue: 4599 } } } }] } },
});
await put("orders/test1", order("Test Customer One", "M-Pesa", "awaiting_verification", "pending", 2));
await put("orders/test2", order("Test Customer Two", "Cash on Delivery", "pending", "processing", 30));
await put("orders/test3", order("Test Customer Three", "Cash on Delivery", "completed", "delivered", 200));
console.log("orders: 3");
export {};
