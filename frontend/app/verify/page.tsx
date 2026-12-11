import { redirect } from "next/navigation";

/** Stat checks happen inside each finished game now. */
export default function Page() {
  redirect("/matches");
}
