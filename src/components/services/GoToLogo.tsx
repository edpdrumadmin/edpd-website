interface GoToLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
  className?: string;
}

export function GoToLogo({
  variant = 'light',
  size = 'sm',
  className = '',
}: GoToLogoProps) {
  const isDark = variant === 'dark';
  const ink = isDark ? '#FFFFFF' : '#0F172A';
  const svgClass = size === 'md' ? 'h-6 w-auto' : 'h-[19px] w-auto';
  const meetingSize = size === 'md' ? 'text-sm' : 'text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 select-none ${className}`}
      aria-label="GoTo Meeting"
    >
      {/* Official-inspired GoTo wordmark (G with integrated arrow + oTo + angled #FFE900 bar) */}
      <svg
        viewBox="0 0 78 31"
        fill="none"
        className={`${svgClass} shrink-0`}
        aria-hidden="true"
      >
        {/* Letter G with integrated right-pointing arrow */}
        <path
          d="M19.8 6.2A8.8 8.8 0 1 0 21.4 17.6"
          stroke={ink}
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path
          d="M11.8 12.6h9.6m-3.1-3.1 3.5 3.1-3.5 3.1"
          stroke={ink}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Lowercase o */}
        <circle
          cx="32.2"
          cy="15.3"
          r="5.6"
          stroke={ink}
          strokeWidth="3.2"
        />

        {/* Uppercase T */}
        <path
          d="M42.2 5.4h14.4M49.4 5.4v15.4"
          stroke={ink}
          strokeWidth="3.3"
          strokeLinecap="round"
        />

        {/* Lowercase o */}
        <circle
          cx="65.2"
          cy="15.3"
          r="5.6"
          stroke={ink}
          strokeWidth="3.2"
        />

        {/* Signature angled bright yellow GoTo underline */}
        <polygon points="3,27.6 74,23.2 74.3,27.0 3.3,30.6" fill="#FFE900" />
      </svg>

      <span
        className={`${meetingSize} font-semibold tracking-tight ${
          isDark ? 'text-slate-200' : 'text-slate-700'
        }`}
      >
        Meeting
      </span>
    </span>
  );
}
