import { redirect } from "next/navigation";

/** Stats come from confirmed games only, so this old self-entry screen goes to history. */
export default function Page() {
  redirect("/history");
}
