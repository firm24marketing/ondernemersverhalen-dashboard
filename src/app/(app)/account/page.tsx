import { requireUser } from "@/lib/supabase/server";
import { AccountForm } from "./AccountForm";

export default async function AccountPage() {
  const { profile } = await requireUser();
  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-xl font-semibold">Mijn account</h1>
      <AccountForm name={profile?.name ?? ""} email={profile?.email ?? ""} />
    </div>
  );
}
