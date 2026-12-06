import { useState, type ReactNode } from 'react';
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  type Placement,
} from '@floating-ui/react';

interface FloatingMenuProps {
  trigger: (props: { open: boolean }) => ReactNode;
  children: (helpers: { close: () => void }) => ReactNode;
  placement?: Placement;
  matchWidth?: boolean;
}

export function FloatingMenu({
  trigger,
  children,
  placement = 'bottom-start',
  matchWidth = false,
}: FloatingMenuProps) {
  const [open, setOpen] = useState(false);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
  });

  const click = useClick(context);
  const dismiss = useDismiss(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss]);

  const refEl = refs.reference.current as HTMLElement | null;
  const widthStyle =
    matchWidth && refEl ? { width: `${refEl.getBoundingClientRect().width}px` } : undefined;

  return (
    <>
      <div ref={refs.setReference} {...getReferenceProps()} className="inline-flex w-full">
        {trigger({ open })}
      </div>
      {open && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={{ ...floatingStyles, ...widthStyle, zIndex: 70 }}
            {...getFloatingProps()}
            className="min-w-[180px] rounded-md border border-[#27272A] bg-[#111113] p-1 text-zinc-100 shadow-lg"
          >
            {children({ close: () => setOpen(false) })}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}
