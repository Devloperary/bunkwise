import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));