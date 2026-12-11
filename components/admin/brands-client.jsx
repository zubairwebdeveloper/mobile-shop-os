"use client";

import { Badge } from "@/components/ui/badge";
import { CrudManager } from "@/components/admin/crud-manager";
import { deleteBrandAction, saveBrandAction } from "@/app/admin/content-actions";

export function BrandsClient({ items, editable }) {
  return (
    <CrudManager
      singular="brand"
      items={items}
      editable={editable}
      empty="No brands yet. They appear here once you add products with a brand."
      columns={[
        { key: "name", label: "Name", render: (b) => <span className="font-semibold">{b.name}</span> },
        { key: "slug", label: "Link", render: (b) => <span className="font-mono text-xs">/brands/{b.slug}</span> },
        { key: "count", label: "Products", render: (b) => b.count },
        { key: "active", label: "Status", render: (b) => <Badge variant={b.active ? "default" : "secondary"}>{b.active ? "Visible" : "Hidden"}</Badge> },
      ]}
      blank={{ name: "", tagline: "", logo: "", order: 10, active: true }}
      toForm={(b) => ({ slug: b.slug, name: b.name, tagline: b.tagline ?? "", logo: b.logo ?? "", order: b.order ?? 0, active: b.active !== false })}
      fields={[
        { name: "name", label: "Brand name", type: "text", placeholder: "Samsung", hint: "Use the same spelling as in your products so they match." },
        { name: "tagline", label: "Tagline (optional)", type: "text", placeholder: "Galaxy phones and tablets" },
        { name: "logo", label: "Logo link (optional, https)", type: "text", placeholder: "https://..." },
        { name: "order", label: "Sort order", type: "number", hint: "Smaller number shows first." },
        { name: "active", label: "Visible in store", type: "switch" },
      ]}
      saveAction={saveBrandAction}
      deleteAction={deleteBrandAction}
    />
  );
}
