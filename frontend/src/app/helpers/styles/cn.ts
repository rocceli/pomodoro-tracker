import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Joins class names and lets a later Tailwind utility win over an earlier conflicting one, so a
 * caller's `className` can override a component's defaults (`p-6` then `p-0` gives `p-0`, not
 * both, where plain concatenation would leave the winner to stylesheet order).
 */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
