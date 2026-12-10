'use client';

import { useEffect, useState } from 'react';

interface EvidenceThreadProps {
  decisionId: string | null;
}

interface ThreadPath {
  path: string;
  color: string;
}

export function EvidenceThread({ decisionId }: EvidenceThreadProps) {
  const [thread, setThread] = useState<ThreadPath | null>(null);

  useEffect(() => {
    if (!decisionId) {
      setThread(null);
      return;
    }

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const quote = document.getElementById(`evidence-${decisionId}`);
        const card = document.getElementById(`decision-${decisionId}`);
        if (!quote || !card || window.innerWidth < 981) {
          setThread(null);
          return;
        }
        const from = quote.getBoundingClientRect();
        const to = card.getBoundingClientRect();
        const x1 = from.right;
        const y1 = from.top + from.height / 2;
        const x2 = to.left;
        const y2 = to.top + Math.min(to.height / 2, 46);
        const bend = Math.max(28, (x2 - x1) * 0.48);
        const isUnclear = quote.classList.contains('unclear');
        setThread({
          path: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`,
          color: isUnclear ? 'var(--amber)' : 'var(--green)',
        });
      });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      observer.disconnect();
    };
  }, [decisionId]);

  if (!thread) return null;
  return (
    <svg className="evidence-thread" aria-hidden="true">
      <path d={thread.path} style={{ stroke: thread.color }} />
    </svg>
  );
}
