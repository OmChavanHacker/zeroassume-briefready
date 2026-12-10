'use client';

import type { ReactNode } from 'react';

interface RequestPaneProps {
  className: string;
  labelledBy: string;
  onChange: (nextValue: string) => void;
  children: (handlers: { onChange: (nextValue: string) => void }) => ReactNode;
}

export function RequestPane({ className, labelledBy, onChange, children }: RequestPaneProps) {
  return (
    <section className={className} aria-labelledby={labelledBy}>
      {children({ onChange })}
    </section>
  );
}
