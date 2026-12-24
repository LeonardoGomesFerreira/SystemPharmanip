import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Junta classes do Tailwind sem conflito */
export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}
