"use client";

import { ChevronLeft } from "lucide-react";
import { useBack } from "@/lib/use-back";
import { cn } from "@/lib/utils";

interface ClientBackButtonProps {
  className?: string;
  iconSize?: number;
  fallbackRoute?: string;
}

export function ClientBackButton({ className, iconSize = 22, fallbackRoute = "/home" }: ClientBackButtonProps) {
  const onBack = useBack(fallbackRoute);
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className={cn("s-press grid size-11 place-items-center rounded-full text-ink hover:bg-white/[0.06]", className)}
    >
      <ChevronLeft size={iconSize} />
    </button>
  );
}
