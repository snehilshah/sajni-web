import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import afternoon from '@/assets/window/afternoon.png';
import evening from '@/assets/window/evening.png';
import morning from '@/assets/window/morning.png';
import night from '@/assets/window/night.png';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** "Three tasks": words up to ten, figures after. */
const count = (n: number, one: string, start: boolean) => {
  const word = WORDS[n] ?? String(n);
  return `${start ? word : word.toLowerCase()} ${one}${n === 1 ? '' : 's'}`;
};

function hello(hour: number): string {
  if (hour < 5) return 'Still Up';
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Winding Down';
}

/** Outside the window: the sun is down by 7. */
function scene(hour: number): string {
  if (hour < 5 || hour >= 19) return night;
  if (hour < 12) return morning;
  return hour < 17 ? afternoon : evening;
}

export interface DaySoFar {
  /** Open tasks due today. */
  due: number;
  /** Older tasks still open. */
  missed: number;
  /** Habits not logged this period. */
  habits: number;
}

/** The day in a sentence or two, the way a person would put it. */
function DayLine({ hour, due, missed, habits }: DaySoFar & { hour: number }) {
  const tasks = (children: ReactNode) => <Strong to="/tasks">{children}</Strong>;
  const older = missed > 0 ? count(missed, 'older task', true) : null;

  // After midnight the new day has only just begun: nothing here is urgent.
  if (hour < 5) {
    if (due > 0) return <>{tasks(count(due, 'task', true))} for today. Nothing that can't wait until morning.</>;
    if (older) return <>Nothing is due today. {tasks(older)} can wait until morning.</>;
    return <>Nothing is due today. Sleep well.</>;
  }

  const late = hour >= 17;
  const first =
    due > 0 ? (
      <>
        {tasks(count(due, 'task', true))} {late ? 'still open today' : 'for today'}.
      </>
    ) : late ? (
      'Nothing left for today.'
    ) : (
      'Nothing is due today.'
    );

  let second: ReactNode = late ? 'The evening is yours.' : 'The day is yours.';
  if (habits > 0) {
    second = (
      <>
        <Strong to="/habits">{count(habits, 'habit', true)}</Strong> left to log
        {late && due === 0 ? ', then the evening is yours.' : '.'}
      </>
    );
  } else if (older) {
    second = (
      <>
        {tasks(older)} {missed === 1 ? 'is' : 'are'} waiting whenever you have a few minutes.
      </>
    );
  } else if (due > 0) {
    second = '';
  }
  return (
    <>
      {first} {second}
    </>
  );
}

function Strong({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="font-medium text-foreground underline decoration-border decoration-2 underline-offset-[6px] transition-colors hover:decoration-primary"
    >
      {children}
    </Link>
  );
}

/** Today's opening: the date, a hello, the day in words, and a window with the
 *  time of day outside it. `day` is null until it's known. */
export function Greeting({ hour, date, day }: { hour: number; date: string; day: DaySoFar | null }) {
  return (
    <div className="@container">
      <div className="flex flex-col-reverse gap-6 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-8">
        <div className="min-w-0">
          <div className="text-base text-muted-foreground">{date}</div>
          <h1 className="mt-2 text-[42px] leading-[1.05] font-medium tracking-[-0.02em] text-foreground @2xl:text-[56px]">
            {hello(hour)}.
          </h1>
          {/* Two lines tall from the start, so the words arriving move nothing. */}
          <p className="mt-3 min-h-[3em] max-w-[33em] [font-family:var(--font-text)] text-lg leading-normal text-muted-foreground @2xl:text-xl">
            {day && <DayLine hour={hour} {...day} />}
          </p>
        </div>
        {/* 144x100 pixel art, so whole multiples on a desktop: 2x, then 3x. */}
        <img
          src={scene(hour)}
          alt=""
          width={144}
          height={100}
          className="h-auto w-full shrink-0 [image-rendering:pixelated] @2xl:w-72 @4xl:w-[432px]"
        />
      </div>
    </div>
  );
}
