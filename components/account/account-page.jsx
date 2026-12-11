import { AccountNav } from "@/components/account/account-nav";
import { AuthGate } from "@/components/account/auth-gate";
import { PageHeader } from "@/components/shared/page-header";

// Har account page ka common frame: header + section nav + (zaroorat ho to) login gate.
export function AccountPage({ title, description, children, gate = true }) {
  const body = gate ? (
    <AuthGate>
      <AccountNav />
      {children}
    </AuthGate>
  ) : (
    children
  );
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        crumbs={[{ label: "Account", href: "/account" }, { label: title }]}
      />
      <div className="container-page py-10">{body}</div>
    </>
  );
}
