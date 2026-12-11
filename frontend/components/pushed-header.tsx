"use client";

import { BackHeader } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";

/** BackHeader for server-rendered screens: back goes to the previous screen, or the fallback. */
export function PushedHeader({ title, subtitle, fallback, children }: { title: string; subtitle?: React.ReactNode; fallback: string; children?: React.ReactNode }) {
  const onBack = useBack(fallback);
  return (
    <BackHeader title={title} subtitle={subtitle} onBack={onBack}>
      {children}
    </BackHeader>
  );
}
