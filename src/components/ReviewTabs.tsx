'use client';

import { motion, useReducedMotion } from 'framer-motion';

type ReviewTab = 'review' | 'brief' | 'questions';

interface ReviewTabsProps {
  selected: ReviewTab;
  questionCount: number;
  onSelect: (tab: ReviewTab) => void;
}

const TABS: Array<[ReviewTab, string]> = [
  ['review', 'Review'],
  ['brief', 'Brief & checklist'],
  ['questions', 'Questions'],
];

export function ReviewTabs({ selected, questionCount, onSelect }: ReviewTabsProps) {
  const reduceMotion = useReducedMotion();
  function moveTab(event: React.KeyboardEvent<HTMLButtonElement>, current: ReviewTab) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = TABS.findIndex(([id]) => id === current);
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const next = TABS[(index + step + TABS.length) % TABS.length];
    if (!next) return;
    onSelect(next[0]);
    document.getElementById(`tab-${next[0]}`)?.focus();
  }

  return (
    <div className="tab-list" role="tablist" aria-label="Analysis details">
      {TABS.map(([id, title]) => {
        const label = id === 'questions' && questionCount ? `${title} · ${questionCount}` : title;
        return (
          <button
            type="button"
            role="tab"
            aria-selected={selected === id}
            aria-controls={`panel-${id}`}
            id={`tab-${id}`}
            tabIndex={selected === id ? 0 : -1}
            className={selected === id ? 'tab-button active' : 'tab-button'}
            key={id}
            onClick={() => onSelect(id)}
            onKeyDown={(event) => moveTab(event, id)}
          >
            {label}
            {selected === id && (
              <motion.span
                className="tab-active-indicator"
                layoutId="review-tab-active"
                transition={
                  reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }
                }
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
