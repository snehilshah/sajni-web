import * as React from 'react';
import { motion } from 'framer-motion';

import { SPATIAL } from '@/lib/motion';
import { cn } from '@/lib/utils';

/**
 * Kit composer (memo capture, quick add; the Claude app's message box): a
 * one-line pill at rest, text and send side by side. Focused or holding
 * text, it opens into a card: the text takes the whole top row and grows,
 * the tools and send drop to a row underneath, all on the spatial spring.
 */
export interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
  placeholder: string;
  /** A fuller hint while open. */
  focusPlaceholder?: string;
  /** Left of the send button when open (chips, attach). */
  tools?: React.ReactNode;
  /** The send button (a kit `Button size="icon-sm"`). */
  send: React.ReactNode;
  title?: string;
  className?: string;
  textareaRef?: React.Ref<HTMLTextAreaElement>;
}

export function Composer({
  value,
  onChange,
  onKeyDown,
  placeholder,
  focusPlaceholder,
  tools,
  send,
  title,
  className,
  textareaRef,
}: ComposerProps) {
  const [focused, setFocused] = React.useState(false);
  const open = focused || value.length > 0;
  return (
    <motion.div
      layout
      transition={SPATIAL}
      data-open={open || undefined}
      style={{ borderRadius: open ? 24 : 28 }}
      className={cn(
        'grid items-center gap-x-1 border border-border bg-surface-container-lowest p-1.5 pl-5 dark:bg-surface-container',
        'transition-colors duration-[var(--dur-effects)]',
        open
          ? 'grid-cols-[auto_1fr_auto] grid-rows-[auto_auto] gap-y-1 border-outline pt-3 [grid-template-areas:"text_text_text""tools_._send"]'
          : 'grid-cols-[1fr_auto] [grid-template-areas:"text_send"]',
        className,
      )}
    >
      <motion.textarea
        layout="position"
        transition={SPATIAL}
        ref={textareaRef}
        value={value}
        title={title}
        rows={1}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={open && focusPlaceholder ? focusPlaceholder : placeholder}
        className={cn(
          'field-sizing-content max-h-48 w-full resize-none bg-transparent py-2 text-[14.5px] leading-relaxed text-foreground outline-none [grid-area:text] placeholder:text-muted-foreground',
          open ? 'min-h-16' : 'min-h-9',
        )}
      />
      {open && tools ? (
        <motion.div
          layout
          transition={SPATIAL}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1.5 [grid-area:tools]"
        >
          {tools}
        </motion.div>
      ) : null}
      <motion.div layout="position" transition={SPATIAL} className="[grid-area:send]">
        {send}
      </motion.div>
    </motion.div>
  );
}
