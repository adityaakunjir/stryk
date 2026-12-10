import { redirect } from "next/navigation";

/** Lobby drafts were a prototype; team picking lives in each game now. */
export default function Page() {
  redirect("/matches");
}
