interface SourceBannerProps {
  source: 'ai' | 'fallback';
  rejectedCount: number;
}

export function SourceBanner({ source, rejectedCount }: SourceBannerProps) {
  const label = source === 'ai' ? 'Reviewed by AI' : 'Offline fallback mode';
  return (
    <div className={`source-banner source-banner-${source}`} role="status" aria-live="polite">
      <span className="source-banner-mark" aria-hidden="true">
        {source === 'ai' ? '✳' : '⌁'}
      </span>
      <span>{label}</span>
      <span className="rejected-badge">
        {rejectedCount} invented {rejectedCount === 1 ? 'quote' : 'quotes'} blocked
      </span>
    </div>
  );
}
