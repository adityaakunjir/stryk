import { redirect } from "next/navigation";

/** Lobbies were a prototype; games live on Play now. */
export default function Page() {
  redirect("/matches");
}
