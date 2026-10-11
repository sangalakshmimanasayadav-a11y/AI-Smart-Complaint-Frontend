export default function BrandLogo({ variant = 'full', tagline = false, className = '' }) {
  const compact = variant === 'icon';

  return (
    <span className={`brand-logo${compact ? ' brand-logo--icon' : ''}${tagline ? ' brand-logo--tagline' : ''}${className ? ` ${className}` : ''}`}>
      <svg
        className="brand-logo-symbol"
        viewBox="0 0 40 40"
        role={compact ? 'img' : undefined}
        aria-hidden={compact ? undefined : 'true'}
        aria-labelledby={compact ? 'brand-logo-title' : undefined}
        focusable="false"
      >
        {compact && <title id="brand-logo-title">ComplaintDesk</title>}
        <path
          className="brand-logo-shield"
          d="M20 3.5 34 8.4v10.1c0 8.2-5.6 14.2-14 18-8.4-3.8-14-9.8-14-18V8.4L20 3.5Z"
        />
        <path
          className="brand-logo-chat"
          d="M12.1 13.3h15.8a2.2 2.2 0 0 1 2.2 2.2v7.1a2.2 2.2 0 0 1-2.2 2.2h-6.1l-4.5 3.1v-3.1h-5.2a2.2 2.2 0 0 1-2.2-2.2v-7.1a2.2 2.2 0 0 1 2.2-2.2Z"
        />
        <path className="brand-logo-check" d="m14.5 19.8 3.1 3 7.8-7.3" />
      </svg>
      {!compact && (
        <span className="brand-logo-type">
          <strong className="brand-logo-wordmark">Complaint<span>Desk</span></strong>
          {tagline && <span className="brand-logo-tagline">Report. Track. Resolve.</span>}
        </span>
      )}
    </span>
  );
}
