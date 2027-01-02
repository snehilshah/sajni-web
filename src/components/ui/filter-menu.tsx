import { useState } from 'react';

import { Filter } from '@/components/ui/icons';
import {
  PanelAction,
  PanelBack,
  PanelLabel,
  PanelLink,
  PanelOption,
  PanelSeparator,
  ToolPanel,
} from '@/components/ui/tool-panel';

export interface FilterSection {
  /** "Accounts" */
  label: string;
  /** The choice that means no filter: "All accounts". */
  all: string;
  groups: { label?: string; options: { value: string; label: string }[] }[];
  picked: string[];
  /** Several can be picked; otherwise picking one goes back. */
  several?: boolean;
  onChange: (picked: string[]) => void;
}

/**
 * Which things a page shows, when there are too many choices for a line of
 * `FilterTabs`. The twin of `ViewMenu`. Each row shows what is picked and opens
 * its list inside the same panel, which keeps one size throughout.
 */
export function FilterMenu({
  sections,
  actions = [],
  className,
}: {
  sections: FilterSection[];
  /** Other things about filters: "Manage categories". */
  actions?: { label: string; onClick: () => void }[];
  className?: string;
}) {
  const count = sections.filter((s) => s.picked.length > 0).length;
  return (
    <ToolPanel icon={Filter} label="Filter" count={count} className={className}>
      <FilterPages sections={sections} actions={actions} count={count} />
    </ToolPanel>
  );
}

function FilterPages({
  sections,
  actions,
  count,
}: {
  sections: FilterSection[];
  actions: { label: string; onClick: () => void }[];
  count: number;
}) {
  const [page, setPage] = useState<string | null>(null);
  const open = sections.find((s) => s.label === page);
  return (
    <div className="flex h-[19rem] flex-col max-md:h-[24rem]">
      {open ? (
        <>
          <PanelBack label={open.label} onClick={() => setPage(null)} />
          <PanelSeparator />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <PanelOption
              label={open.all}
              checked={open.picked.length === 0}
              onClick={() => {
                open.onChange([]);
                if (!open.several) setPage(null);
              }}
            />
            {open.groups.map((g, i) => (
              <div key={g.label ?? i} className="flex flex-col">
                {g.label && <PanelLabel>{g.label}</PanelLabel>}
                {g.options.map((o) => {
                  const on = open.picked.includes(o.value);
                  return (
                    <PanelOption
                      key={o.value}
                      label={o.label}
                      checked={on}
                      several={open.several}
                      onClick={() => {
                        if (open.several) {
                          open.onChange(on ? open.picked.filter((v) => v !== o.value) : [...open.picked, o.value]);
                        } else {
                          open.onChange([o.value]);
                          setPage(null);
                        }
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {sections.map((s) => (
            <PanelLink key={s.label} label={s.label} value={pickedName(s)} onClick={() => setPage(s.label)} />
          ))}
          <div className="mt-auto flex flex-col">
            <PanelSeparator />
            {actions.map((a) => (
              <PanelAction key={a.label} {...a} />
            ))}
            <PanelAction
              label="Clear filters"
              disabled={count === 0}
              onClick={() => {
                for (const s of sections) if (s.picked.length > 0) s.onChange([]);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

function pickedName(s: FilterSection) {
  if (s.picked.length === 0) return 'All';
  if (s.picked.length > 1) return `${s.picked.length} picked`;
  return s.groups.flatMap((g) => g.options).find((o) => o.value === s.picked[0])?.label ?? '1 picked';
}
