"use client";

import { Badge } from "@/components/ui/badge";
import { CrudManager } from "@/components/admin/crud-manager";
import { deleteCouponAction, deleteFaqAction, deletePostAction, saveCouponAction, saveFaqAction, savePostAction } from "@/app/admin/content-actions";

const money = (n) => `Rs. ${Number(n).toLocaleString("en-PK")}`;

export function CouponsClient({ items, editable }) {
  return (
    <CrudManager
      singular="coupon"
      items={items.map((c) => ({ ...c, id: c.code }))}
      editable={editable}
      empty="No coupons yet. Add one and customers can use it in the cart."
      columns={[
        { key: "code", label: "Code", render: (c) => <span className="font-mono font-semibold">{c.code}</span> },
        { key: "value", label: "Discount", render: (c) => (c.type === "percent" ? `${c.value}%${c.maxDiscount ? ` (max ${money(c.maxDiscount)})` : ""}` : c.type === "fixed" ? money(c.value) : "Free shipping") },
        { key: "minSubtotal", label: "Min order", render: (c) => money(c.minSubtotal) },
        { key: "active", label: "Status", render: (c) => <Badge variant={c.active === false ? "secondary" : "default"}>{c.active === false ? "Off" : "Active"}</Badge> },
      ]}
      blank={{ code: "", type: "percent", value: "", maxDiscount: "", minSubtotal: 0, description: "", active: true }}
      toForm={(c) => ({ code: c.code, type: c.type, value: c.value, maxDiscount: c.maxDiscount ?? "", minSubtotal: c.minSubtotal ?? 0, description: c.description ?? "", active: c.active !== false })}
      fields={[
        { name: "code", label: "Code", type: "text", placeholder: "EID10", readOnlyOnEdit: true },
        { name: "type", label: "Type", type: "select", options: [["percent", "Percent off"], ["fixed", "Fixed amount off"], ["freeship", "Free shipping"]] },
        { name: "value", label: "Value", type: "number", hint: "Percent (1-90) or Rs. amount. Use 0 for free shipping." },
        { name: "maxDiscount", label: "Max discount (Rs., optional)", type: "number", nullable: true },
        { name: "minSubtotal", label: "Minimum order (Rs.)", type: "number" },
        { name: "description", label: "Description shown to customer", type: "text" },
        { name: "active", label: "Active", type: "switch" },
      ]}
      saveAction={saveCouponAction}
      deleteAction={deleteCouponAction}
    />
  );
}

export function FaqsClient({ items, editable }) {
  return (
    <CrudManager
      singular="FAQ"
      items={items}
      editable={editable}
      empty="No FAQs yet. They appear on the FAQ page and help the AI support assistant."
      columns={[{ key: "q", label: "Question" }, { key: "a", label: "Answer" }]}
      blank={{ q: "", a: "" }}
      toForm={(f) => ({ id: f.id, q: f.q, a: f.a })}
      fields={[{ name: "q", label: "Question", type: "text" }, { name: "a", label: "Answer", type: "textarea", rows: 5 }]}
      saveAction={saveFaqAction}
      deleteAction={deleteFaqAction}
    />
  );
}

const today = () => new Date().toISOString().slice(0, 10);

export function PostsClient({ items, editable }) {
  return (
    <CrudManager
      singular="article"
      items={items}
      editable={editable}
      empty="No articles yet. Published articles appear on the Blog page and the home page."
      columns={[{ key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "date", label: "Date" }]}
      blank={{ title: "", category: "Buying guide", excerpt: "", body: "", readTime: 3, date: today() }}
      toForm={(p) => ({ slug: p.slug, title: p.title, category: p.category, excerpt: p.excerpt ?? "", body: (p.body ?? []).join("\n\n"), readTime: p.readTime ?? 3, date: p.date })}
      fields={[
        { name: "title", label: "Title", type: "text" },
        { name: "category", label: "Category", type: "text" },
        { name: "excerpt", label: "Short excerpt", type: "text" },
        { name: "body", label: "Article text", type: "textarea", rows: 10, hint: "Leave a blank line between paragraphs." },
        { name: "readTime", label: "Read time (minutes)", type: "number" },
        { name: "date", label: "Date", type: "date" },
      ]}
      saveAction={savePostAction}
      deleteAction={deletePostAction}
    />
  );
}
