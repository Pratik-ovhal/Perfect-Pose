import { useState } from 'react';
import type { CoachingResult } from '../types/coaching';

interface CoachingDetailsSheetProps {
  open: boolean;
  coaching: CoachingResult;
  onClose: () => void;
}

type CardKey = 'lighting' | 'composition' | 'pose_tip' | 'camera_move';

/**
 * Full bottom sheet showing confidence badge and 4 collapsible coaching cards.
 * Matches design/coaching_details/code.html.
 */
export function CoachingDetailsSheet({ open, coaching, onClose }: CoachingDetailsSheetProps) {
  const [expanded, setExpanded] = useState<Record<CardKey, boolean>>({
    lighting: true,
    composition: true,
    pose_tip: true,
    camera_move: true,
  });

  if (!open) return null;

  const toggle = (key: CardKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const confidencePct = Math.round((coaching.confidence || 0) * 100);

  const cards: Array<{
    key: CardKey;
    title: string;
    icon: string;
    iconBg: string;
    text: string;
  }> = [
    {
      key: 'lighting',
      title: 'Lighting',
      icon: 'wb_sunny',
      iconBg: 'bg-secondary-container text-secondary',
      text: coaching.lighting,
    },
    {
      key: 'composition',
      title: 'Composition',
      icon: 'grid_on',
      iconBg: 'bg-success-container text-success',
      text: coaching.composition,
    },
    {
      key: 'pose_tip',
      title: 'Pose tip',
      icon: 'accessibility_new',
      iconBg: 'bg-primary-container text-primary',
      text: coaching.pose_tip,
    },
    {
      key: 'camera_move',
      title: 'Camera position',
      icon: 'photo_camera',
      iconBg: 'bg-primary-container text-primary',
      text: coaching.camera_move,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-background/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="coaching-details-title"
        className="w-full max-w-md rounded-t-xl bg-surface border-t border-outline px-gutter-lg pt-gutter-sm pb-gutter-xl flex flex-col gap-gutter-md shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        {/* Grabber Handle */}
        <div className="w-10 h-1 rounded-full bg-on-surface-variant/40 mx-auto my-1" aria-hidden="true" />

        {/* Sheet Title & Confidence Indicator */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 id="coaching-details-title" className="font-headline text-headline-md text-on-surface">
            Coaching details
          </h2>

          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-variant text-on-surface border border-outline font-label text-label-sm tabular-nums shrink-0"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
            <span>{confidencePct}% confidence</span>
          </span>
        </div>

        {/* Four Collapsible Cards */}
        <div className="flex flex-col gap-gutter-sm">
          {cards.map((card) => {
            const isOpen = expanded[card.key];
            return (
              <div
                key={card.key}
                className="rounded-lg bg-surface-variant border border-outline overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(card.key)}
                  className="w-full px-gutter-md py-3 flex items-center justify-between gap-gutter-sm text-left transition-colors duration-state-change ease-state-change hover:bg-background/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="inline-flex items-center gap-gutter-sm">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${card.iconBg}`}
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[18px]">{card.icon}</span>
                    </span>
                    <span className="font-headline text-title-md text-on-surface">{card.title}</span>
                  </span>
                  <span
                    className={`material-symbols-outlined text-on-surface-variant text-[20px] transition-transform duration-state-change ease-state-change ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </button>
                {isOpen && (
                  <div className="px-gutter-md pb-3 pt-0.5 pl-[56px]">
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {card.text}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Got it Primary Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full inline-flex items-center justify-center min-h-[56px] px-gutter-xl py-3.5 rounded-full bg-primary text-on-primary font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span>Got it</span>
        </button>
      </section>
    </div>
  );
}
