'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { PropsWithChildren, Ref } from 'react';

interface ItemCardProps extends PropsWithChildren {
  id: string;
  title: string;
  status: string;
  active: boolean;
  cardRef: Ref<HTMLElement>;
  onPin: (id: string | null) => void;
}

export function ItemCard({ id, title, status, active, cardRef, onPin, children }: ItemCardProps) {
  const reduceMotion = useReducedMotion();
  const canPin = status !== 'Missing';
  return (
    <motion.article
      id={`decision-${id}`}
      data-decision-card={id}
      className={`decision-card ${active ? 'is-pinned' : ''}`}
      ref={cardRef}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={reduceMotion ? undefined : { y: -3, transition: { duration: 0.2 } }}
      onMouseEnter={() => {
        if (canPin) onPin(id);
      }}
      onMouseLeave={(event) => {
        if (canPin && !event.currentTarget.contains(document.activeElement)) onPin(null);
      }}
      onFocus={() => {
        if (canPin) onPin(id);
      }}
      onBlur={(event) => {
        if (canPin && !event.currentTarget.contains(event.relatedTarget)) onPin(null);
      }}
      tabIndex={0}
      aria-label={`${status}: ${title}`}
    >
      {children}
    </motion.article>
  );
}
