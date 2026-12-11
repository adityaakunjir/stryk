import { redirect } from "next/navigation";

/** The card now opens from Home. Old links land there. */
export default function Page() {
  redirect("/home");
}
