import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { hasWorkspace } from "@/lib/auth-context";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!hasWorkspace()) redirect("/setup");
  const session = await auth();
  redirect(session?.user ? "/projects" : "/sign-in");
}
