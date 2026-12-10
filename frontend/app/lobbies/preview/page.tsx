import { redirect } from "next/navigation";

/** Lobby previews were a prototype; games live on Play now. */
export default function Page() {
  redirect("/matches");
}
