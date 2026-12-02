// Kit motion for framer-motion, matching the CSS curves in index.css
// (--ease-spatial, --ease-fast) and Android's MaterialTheme.motionScheme
// (expressive). Small things spring; big surfaces glide.

/** Default spatial spring: moves and morphs (indicators, fields, chips). */
export const SPATIAL = { type: 'spring', stiffness: 380, damping: 31, mass: 1 } as const;
/** Fast spatial spring: presses, toggles, small pops. */
export const FAST = { type: 'spring', stiffness: 800, damping: 34, mass: 1 } as const;
/** Effects: colour and opacity, no overshoot. */
export const EFFECTS = { duration: 0.2, ease: [0.3, 0, 0.1, 1] } as const;
/** Big surfaces (sheets, dialogs, pages): a glide, no bounce. */
export const GLIDE = { duration: 0.4, ease: [0.2, 0, 0, 1] } as const;
