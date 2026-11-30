import { requireUser } from "@/lib/supabase/server";
import { AddUserForm } from "./AddUserForm";
import { removeUser } from "./actions";

export default async function UsersPage() {
  const { supabase, profile, user } = await requireUser();
  if (profile?.role !== "admin") return <p className="text-sm">Alleen voor beheerders.</p>;
  const { data: users } = await supabase.from("profiles").select("*").order("created_at");
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-semibold">Gebruikers</h1>
      <AddUserForm />
      <div className="card divide-y">
        {users?.map((u) => (
          <div key={u.id} className="flex items-center justify-between p-3 text-sm">
            <div><div className="font-medium">{u.name || u.email}</div><div className="text-gray-500">{u.email} · {u.role === "admin" ? "Beheerder" : "Lid"}</div></div>
            {u.id !== user.id && (
              <form action={removeUser}><input type="hidden" name="id" value={u.id} /><button className="text-xs text-rose-600 hover:underline">Toegang intrekken</button></form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
