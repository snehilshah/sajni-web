import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge the kit's own theme names (index.css @theme), so a
// caller's `rounded-xl` replaces the kit's `rounded-rest` instead of both
// landing in the class list.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['rest', 'pressed', 'selected'],
      ease: ['spatial', 'fast', 'effects', 'glide'],
      font: ['heading', 'display', 'text', 'code'],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
