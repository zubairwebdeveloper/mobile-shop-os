// Naye shop owner ke liye setup checklist (pure). Sab kuch maujooda data se nikalta hai, alag se kuch store nahi hota.
export function buildChecklist({ tenant, site, productCount, activeCount, orderCount }) {
  const b = tenant?.branding ?? {};
  const pay = site?.payments ?? {};
  const customPay = ["bank", "easypaisa", "jazzcash"].some((id) => pay[id]?.enabled);
  const items = [
    { id: "logo", label: "Add your shop logo", hint: "Shown in the header and footer.", href: "/admin/settings", done: !!b.logo },
    { id: "contact", label: "Add phone and WhatsApp number", hint: "Customers use these to reach you.", href: "/admin/settings", done: !!(b.contact?.phone && b.whatsapp) },
    { id: "product", label: "Add your first product", hint: "Photos, price, colors and specs.", href: "/admin/products", done: activeCount >= 1 },
    { id: "catalog", label: "List at least 5 products", hint: "A fuller catalog builds trust.", href: "/admin/products", done: activeCount >= 5 },
    { id: "payments", label: "Set up an online payment method", hint: "Easypaisa, JazzCash or bank transfer (COD is always on).", href: "/admin/settings", done: customPay },
    { id: "order", label: "Receive your first order", hint: "Share your shop link with customers.", href: "/admin/orders", done: orderCount >= 1 },
  ];
  const doneCount = items.filter((i) => i.done).length;
  return { items, doneCount, total: items.length, percent: Math.round((doneCount / items.length) * 100), complete: doneCount === items.length };
}
