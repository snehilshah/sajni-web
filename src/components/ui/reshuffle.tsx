import { Component, createRef, type ReactNode } from 'react';

const GLIDE_MS = 520;
const GLIDE: KeyframeAnimationOptions = { duration: GLIDE_MS, easing: 'cubic-bezier(0.4, 0, 0.1, 1)' };

interface Seen {
  node: HTMLElement;
  rect: DOMRect;
}
type Places = Map<string, Seen>;

const inView = (r: DOMRect) => r.bottom > -80 && r.top < window.innerHeight + 80;

/**
 * Things that change place glide there, like cards being shuffled, instead of
 * the page jumping to its new layout. Mark each thing with `data-shuffle`, a
 * key that stays its own. It moves only when `when` changes (the data), so
 * searching, filtering and sorting still answer at once.
 *
 * Whatever is new, gone, or a different shape in its new place fades. A class,
 * because only a class can measure the page right before React changes it.
 */
export class Reshuffle extends Component<{ when: unknown; className?: string; children: ReactNode }> {
  root = createRef<HTMLDivElement>();
  /** Holds what is fading away; React never touches what is inside. */
  leaving = createRef<HTMLDivElement>();
  running: Animation[] = [];

  places(): Places {
    const found: Places = new Map();
    for (const node of this.root.current?.querySelectorAll<HTMLElement>('[data-shuffle]') ?? []) {
      if (!this.leaving.current?.contains(node)) {
        found.set(node.dataset.shuffle!, { node, rect: node.getBoundingClientRect() });
      }
    }
    return found;
  }

  getSnapshotBeforeUpdate(before: { when: unknown }): Places | null {
    if (before.when === this.props.when) return null;
    if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    // Mid-glide these are where the things are seen right now, so a second
    // change carries on from there.
    return this.places();
  }

  componentDidUpdate(_props: unknown, _state: unknown, was: Places | null) {
    if (!was) return;
    this.stop();
    const now = this.places();
    // Another shelf altogether: nothing to follow.
    if (![...now.keys()].some((key) => was.has(key))) return;
    for (const [key, { node, rect }] of now) {
      const old = was.get(key);
      const sameShape = old && Math.abs(old.rect.width - rect.width) < 2;
      if (old && sameShape) {
        const x = old.rect.left - rect.left;
        const y = old.rect.top - rect.top;
        if ((x || y) && (inView(old.rect) || inView(rect))) {
          this.play(node, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], GLIDE);
        }
      } else if (inView(rect)) {
        this.play(node, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 180, fill: 'backwards' });
      }
      // A cover drawn again elsewhere is already loaded: show it in this frame.
      if (old && old.node !== node) {
        for (const img of node.querySelectorAll('img')) {
          img.loading = 'eager';
          img.decoding = 'sync';
        }
      }
      if (sameShape) was.delete(key);
    }
    const origin = this.leaving.current!.getBoundingClientRect();
    for (const { node, rect } of was.values()) {
      if (!inView(rect)) continue;
      const ghost = node.isConnected ? (node.cloneNode(true) as HTMLElement) : node;
      ghost.style.cssText = `position:absolute;margin:0;left:${rect.left - origin.left}px;top:${rect.top - origin.top}px;width:${rect.width}px;height:${rect.height}px`;
      this.leaving.current!.append(ghost);
      const fade = this.play(ghost, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      fade.onfinish = () => ghost.remove();
    }
  }

  componentWillUnmount() {
    this.stop();
  }

  play(node: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const animation = node.animate(frames, options);
    this.running.push(animation);
    return animation;
  }

  stop() {
    for (const animation of this.running) animation.cancel();
    this.running = [];
    this.leaving.current?.replaceChildren();
  }

  render() {
    return (
      // No scroll anchoring: the browser would shift the page under the glide.
      <div ref={this.root} className="relative [overflow-anchor:none]">
        <div className={this.props.className}>{this.props.children}</div>
        <div ref={this.leaving} aria-hidden="true" inert className="pointer-events-none absolute inset-0" />
      </div>
    );
  }
}
