import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "s-press inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-extrabold tracking-[0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ground disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "s-btn-volt text-volt-ink hover:brightness-105",
        outline: "border border-line-strong bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02))] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.08]",
        ghost: "text-volt hover:bg-volt/10"},
      size: {
        sm: "h-10 px-4 text-[13px] [&_svg]:size-4",
        default: "h-12 px-6",
        lg: "h-14 px-8 text-base",
        icon: "size-12"}},
    defaultVariants: {
      variant: "default",
      size: "default"}},
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
