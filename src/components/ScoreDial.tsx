'use client';

import { useEffect, useState } from 'react';

interface ScoreDialProps {
  score: number;
  verdict: string;
}

export function ScoreDial({ score, verdict }: ScoreDialProps) {
  const [shownScore, setShownScore] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setShownScore(score);
      return;
    }

    setShownScore(0);
    const started = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - started) / 1200);
      setShownScore(Math.round(score * progress));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const circumference = 2 * Math.PI * 43;
  return (
    <div
      className="score-dial"
      role="img"
      aria-label={`Clarity score ${score} out of 100. ${verdict}.`}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="dial-track" cx="50" cy="50" r="43" />
        <circle
          className="dial-progress"
          cx="50"
          cy="50"
          r="43"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <span className="dial-number" aria-hidden="true">
        {shownScore}
      </span>
      <span className="dial-out-of" aria-hidden="true">
        / 100
      </span>
    </div>
  );
}
