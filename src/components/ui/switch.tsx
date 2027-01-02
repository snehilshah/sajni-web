import { Switch as SwitchPrimitive } from '@base-ui/react/switch';

import { cn } from '@/lib/utils';

/**
 * A setting that stays on or off (a reminder, a permission). Choosing between
 * views, sorts or filters is never a switch: see DESIGN.md, "Choosing".
 *
 * A solid track, no outline. The knob is a circle while off and stretches into
 * a wide pill as it slides over, with 3px of track around it either way.
 */
function Switch({ className, size = 'default', ...props }: SwitchPrimitive.Root.Props & { size?: 'sm' | 'default' }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'group/switch peer relative inline-flex shrink-0 cursor-pointer rounded-full bg-[hsl(var(--on-surface)/0.28)] outline-none',
        'transition-colors duration-[440ms] ease-[cubic-bezier(0.5,0,0.15,1)] data-checked:bg-primary motion-reduce:transition-none',
        // The tap area is larger than the track.
        'after:absolute after:top-1/2 after:left-1/2 after:size-12 after:-translate-x-1/2 after:-translate-y-1/2',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:ring-2 aria-invalid:ring-destructive/30 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        size === 'sm' ? 'h-[22px] w-[40px]' : 'h-[26px] w-[48px]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none absolute top-[3px] left-[3px] rounded-full bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.06),0_1px_3px_rgb(0_0_0/0.25)]',
          'transition-[left,width] duration-[440ms] ease-[cubic-bezier(0.5,0,0.15,1)] motion-reduce:transition-none',
          size === 'sm'
            ? 'size-4 data-checked:left-[14px] data-checked:w-[23px]'
            : 'size-5 data-checked:left-[17px] data-checked:w-7',
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
