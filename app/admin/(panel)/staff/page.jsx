import { StaffClient } from "@/components/admin/staff-client";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listStaff } from "@/services/server/staff-data";

export const metadata = { title: "Staff" };

export default async function Page() {
  const me = await requireAdminPage("staff.manage");
  const staff = await listStaff();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Staff</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Firebase Admin is not configured, so this section is empty and read-only.</p>
      )}
      <StaffClient staff={staff} meUid={me.uid} editable={isAdminConfigured} />
    </div>
  );
}
