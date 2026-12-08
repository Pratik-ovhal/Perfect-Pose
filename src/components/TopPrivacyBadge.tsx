interface TopPrivacyBadgeProps {
  compact?: boolean;
}

/**
 * Persistent "Processed, not saved" trust badge matching the design system.
 */
export function TopPrivacyBadge({ compact = false }: TopPrivacyBadgeProps) {
  return (
    <span
      role="status"
      className={
        compact
          ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface text-on-surface-variant border border-outline font-label text-label-sm shrink-0'
          : 'inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-surface text-on-surface-variant border border-outline font-label text-label-md'
      }
    >
      <span
        className={`material-symbols-outlined text-success ${compact ? 'text-[15px]' : 'text-[16px]'}`}
        aria-hidden="true"
      >
        verified_user
      </span>
      <span>Processed, not saved</span>
    </span>
  );
}
