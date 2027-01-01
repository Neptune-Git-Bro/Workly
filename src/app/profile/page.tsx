import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function MyProfileRoute() {
  const { data: session } = await getAuth().getSession();

  if (!session?.user?.id) {
    redirect("/login");
  }

  redirect("/people/" + encodeURIComponent(session.user.id));
}
