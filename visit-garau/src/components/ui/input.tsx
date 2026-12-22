import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const field =
  "h-12 w-full rounded-2xl border border-transparent bg-field px-4 text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand/40 focus:bg-white focus:ring-4 focus:ring-brand/10 aria-invalid:border-danger/50 aria-invalid:ring-danger/10 disabled:opacity-60";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(field, className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(field, "appearance-none pr-10", className)} {...props} />;
}
