'use client';

import type { DecisionResult } from '@/lib/types';
import { TAXONOMY } from '@/lib/taxonomy';
import { ItemCard } from '@/components/ItemCard';

interface DecisionLanesProps {
  decisions: DecisionResult[];
  activeDecision: string | null;
  cardRefs: React.MutableRefObject<Record<string, HTMLElement | null>>;
  onPin: (id: string | null) => void;
}

export function DecisionLanes({ decisions, activeDecision, cardRefs, onPin }: DecisionLanesProps) {
  const groups = [
    { status: 'Confirmed', className: 'confirmed', icon: '✓' },
    { status: 'Unclear', className: 'unclear', icon: '!' },
    { status: 'Missing', className: 'missing', icon: '○' },
  ] as const;

  return (
    <div className="decision-lanes">
      {groups.map((group) => {
        const items = decisions.filter((decision) => decision.status === group.status);
        return (
          <section
            className={`lane lane-${group.className}`}
            key={group.status}
            aria-labelledby={`lane-${group.className}`}
          >
            <header className="lane-heading">
              <span className="lane-icon" aria-hidden="true">
                {group.icon}
              </span>
              <h3 id={`lane-${group.className}`}>{group.status}</h3>
              <span className="lane-count">{items.length}</span>
            </header>
            {items.length === 0 ? (
              <p className="empty-lane">No {group.status.toLocaleLowerCase()} decisions.</p>
            ) : (
              <div className="lane-cards">
                {items.map((decision) => (
                  <ItemCard
                    key={decision.id}
                    id={decision.id}
                    title={decision.label}
                    status={decision.status}
                    active={activeDecision === decision.id}
                    cardRef={(element) => {
                      cardRefs.current[decision.id] = element;
                    }}
                    onPin={onPin}
                  >
                    <div className="decision-topline">
                      <span className="priority-pill">{decision.priority}</span>
                      <span className={`status-label status-${group.className}`}>
                        {decision.status}
                      </span>
                    </div>
                    <h4>{decision.label}</h4>
                    {decision.status === 'Missing' ? (
                      <>
                        <p className="why-missing">{decision.whyItMatters}</p>
                        <p className="missing-text">Nobody said anything about this.</p>
                      </>
                    ) : (
                      <>
                        {decision.evidence.map((evidence) => (
                          <blockquote key={`${evidence.startOffset}-${evidence.endOffset}`}>
                            <span aria-hidden="true">“</span>
                            {evidence.quote}
                            <span aria-hidden="true">”</span>
                            <span
                              className="evidence-offset"
                              aria-label={`Character offsets ${evidence.startOffset} through ${evidence.endOffset}, end exclusive`}
                              title="Zero-based character offsets; end is exclusive"
                            >
                              chars {evidence.startOffset}–{evidence.endOffset}
                            </span>
                          </blockquote>
                        ))}
                        {decision.status === 'Unclear' && decision.risk ? (
                          <p className="risk-copy">
                            {decision.conflict && <span className="conflict-pill">Conflict</span>}
                            {decision.risk}
                          </p>
                        ) : null}
                      </>
                    )}
                  </ItemCard>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <p className="taxonomy-footnote">
        All {TAXONOMY.length} required website decisions are shown.
      </p>
    </div>
  );
}
