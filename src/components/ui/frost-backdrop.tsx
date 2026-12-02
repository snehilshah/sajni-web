// A frosted backdrop in the theme's own colours, kept faint so cards and
// rows stand clear of it (the phone's FrostBackdrop):
// the primary, tertiary and secondary containers as broad soft swells,
// settling toward the surface at the foot, under a fine grain. Still and
// fixed to the viewport, so scrolling over it costs nothing. Tasks and Media
// (not bookmarks) sit on it; put the page's content in `relative` boxes
// after it so it stays behind.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";

export function FrostBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_50%_at_12%_0%,hsl(var(--primary-container)/0.32),transparent_70%),radial-gradient(ellipse_55%_60%_at_88%_18%,hsl(var(--tertiary-container)/0.26),transparent_70%),radial-gradient(ellipse_70%_60%_at_40%_95%,hsl(var(--secondary-container)/0.2),transparent_70%)] in-data-[mode=dark]:opacity-70"
    >
      <div className="absolute inset-0 opacity-[0.12] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  );
}

// Media's backdrop (the phone's SkyBackdrop): a soft sky in the theme's own
// colours, after the blurred skies at skies.charmiekapoor.com, kept faint. A
// haze of the primary container at the top, one soft tertiary cloud up to
// the right, a thin lighter horizon band a little below the middle, the
// secondary container settling at the foot, under the same grain.
export function SkyBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_32%_22%_at_80%_16%,hsl(var(--tertiary-container)/0.32),transparent_75%),radial-gradient(ellipse_75%_7%_at_50%_58%,rgb(255_255_255/0.22),transparent_80%),linear-gradient(to_bottom,hsl(var(--primary-container)/0.4)_0%,hsl(var(--tertiary-container)/0.2)_56%,hsl(var(--secondary-container)/0.34)_62%,hsl(var(--secondary-container)/0.4)_100%)] in-data-[mode=dark]:bg-[radial-gradient(ellipse_32%_22%_at_80%_16%,hsl(var(--tertiary-container)/0.32),transparent_75%),radial-gradient(ellipse_75%_7%_at_50%_58%,hsl(var(--tertiary)/0.1),transparent_80%),linear-gradient(to_bottom,hsl(var(--primary-container)/0.4)_0%,hsl(var(--tertiary-container)/0.2)_56%,hsl(var(--secondary-container)/0.34)_62%,hsl(var(--secondary-container)/0.4)_100%)] in-data-[mode=dark]:opacity-70"
    >
      <div className="absolute inset-0 opacity-[0.12] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
    </div>
  );
}
