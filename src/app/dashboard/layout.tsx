import { redirect } from "next/navigation";
import { TeacherShell } from "@/components/dashboard/teacher-shell";
import { getTeacher } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { sb, user } = await getTeacher();
  if (!user) redirect("/login?next=/dashboard");
  const { data: profile } = await sb.from("profiles").select("display_name, role").eq("id", user.id).single();
  return (
    <TeacherShell name={profile?.display_name ?? user.email} isAdmin={profile?.role === "admin"}>
      {children}
    </TeacherShell>
  );
}
