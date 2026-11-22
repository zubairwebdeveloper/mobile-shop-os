"use client";

import { Badge } from "@/components/ui/badge";
import { CrudManager } from "@/components/admin/crud-manager";
import { CATEGORY_ICONS, CATEGORY_SHAPES } from "@/lib/catalog/taxonomy";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/content-actions";

const ICON_LABELS = { smartphone: "Phone", tablet: "Tablet", watch: "Watch", headphones: "Headphones", zap: "Charger", battery: "Power bank", package: "Box", laptop: "Laptop", camera: "Camera", gamepad: "Gaming" };
const SHAPE_LABELS = { phone: "Phone", tablet: "Tablet", watch: "Watch", earbuds: "Earbuds", charger: "Charger", powerbank: "Power bank" };

export function CategoriesClient({ items, editable }) {
  return (
    <CrudManager
      singular="category"
      items={items}
      editable={editable}
      empty="No categories yet. Add your first one."
      columns={[
        { key: "name", label: "Name", render: (c) => <span className="font-semibold">{c.name}</span> },
        { key: "slug", label: "Link", render: (c) => <span className="font-mono text-xs">/categories/{c.slug}</span> },
        { key: "count", label: "Products", render: (c) => c.count },
        { key: "active", label: "Status", render: (c) => <Badge variant={c.active ? "default" : "secondary"}>{c.active ? "Visible" : "Hidden"}</Badge> },
      ]}
      blank={{ name: "", text: "", icon: "smartphone", shape: "phone", order: 10, active: true }}
      toForm={(c) => ({ slug: c.slug, name: c.name, text: c.text ?? "", icon: c.icon || "smartphone", shape: c.shape || "phone", order: c.order ?? 0, active: c.active !== false })}
      fields={[
        { name: "name", label: "Category name", type: "text", placeholder: "Gaming Phones", hint: "The link is made from the name and cannot change later." },
        { name: "text", label: "Short description", type: "text", placeholder: "High-refresh phones built for games" },
        { name: "icon", label: "Icon on home page", type: "select", options: CATEGORY_ICONS.map((i) => [i, ICON_LABELS[i] ?? i]) },
        { name: "shape", label: "Placeholder picture (when a product has no photo)", type: "select", options: CATEGORY_SHAPES.map((s) => [s, SHAPE_LABELS[s] ?? s]) },
        { name: "order", label: "Sort order", type: "number", hint: "Smaller number shows first." },
        { name: "active", label: "Visible in store", type: "switch" },
      ]}
      saveAction={saveCategoryAction}
      deleteAction={deleteCategoryAction}
    />
  );
}
