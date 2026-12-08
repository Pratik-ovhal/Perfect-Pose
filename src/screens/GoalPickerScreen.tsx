import type { Goal, SkillLevel } from '../types/coaching';

interface GoalPickerScreenProps {
  goal: Goal;
  skillLevel: SkillLevel;
  onSelectGoal: (goal: Goal) => void;
  onSelectSkillLevel: (skill: SkillLevel) => void;
  onBack: () => void;
  onOpenCamera: () => void;
}

const GOAL_CARDS: Array<{
  id: Goal;
  title: string;
  subtitle: string;
  icon: string;
}> = [
  {
    id: 'portrait',
    title: 'Portrait',
    subtitle: 'Flattering light and head angles',
    icon: 'person',
  },
  {
    id: 'travel',
    title: 'Travel',
    subtitle: 'Level horizons and scenic depth',
    icon: 'landscape',
  },
  {
    id: 'product',
    title: 'Product',
    subtitle: 'Crisp focus and clean framing',
    icon: 'category',
  },
  {
    id: 'couple_group',
    title: 'Couple / Group',
    subtitle: 'Balanced poses for everyone',
    icon: 'group',
  },
];

const SKILL_OPTIONS: Array<{ id: SkillLevel; label: string }> = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
];

/**
 * Goal and skill level selector screen.
 * Matches design/what_are_you_shooting_today/code.html.
 */
export function GoalPickerScreen({
  goal,
  skillLevel,
  onSelectGoal,
  onSelectSkillLevel,
  onBack,
  onOpenCamera,
}: GoalPickerScreenProps) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center">
      <div className="w-full max-w-md flex-1 flex flex-col justify-between px-page-margin pt-gutter-lg">
        {/* Top Navigation */}
        <header className="flex items-center justify-between pb-gutter-md">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-on-surface border border-outline transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        </header>

        {/* Main Selection Content */}
        <main className="flex-1 flex flex-col gap-gutter-lg pb-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-background text-balance">
              What are you shooting today?
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Pick a focus so your coach tailors live tips.
            </p>
          </div>

          {/* 2x2 Selectable Grid */}
          <div
            role="radiogroup"
            aria-label="Photography subject"
            className="grid grid-cols-2 gap-gutter-md items-stretch"
          >
            {GOAL_CARDS.map((card) => {
              const selected = goal === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectGoal(card.id)}
                  className={`h-full rounded-lg bg-surface text-on-surface p-gutter-md flex flex-col justify-between gap-gutter-md text-left transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    selected
                      ? 'border-2 border-primary'
                      : 'border border-outline hover:bg-surface-variant'
                  }`}
                >
                  <div className="w-full flex items-start justify-between gap-gutter-sm">
                    <span
                      className={`inline-flex items-center justify-center w-11 h-11 rounded shrink-0 ${
                        selected
                          ? 'bg-primary-container text-primary'
                          : 'bg-surface-variant text-on-surface'
                      }`}
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[24px]">{card.icon}</span>
                    </span>
                    {selected && (
                      <span
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-on-primary shrink-0"
                        aria-hidden="true"
                      >
                        <span className="material-symbols-outlined text-[16px]">check</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-headline text-title-md text-on-surface">
                      {card.title}
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant text-pretty">
                      {card.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Optional Skill Level Chips */}
          <section aria-labelledby="skill-level-label" className="flex flex-col gap-gutter-sm pt-gutter-xs">
            <span id="skill-level-label" className="font-label text-label-md text-on-surface-variant">
              Skill level (optional)
            </span>
            <div
              role="radiogroup"
              aria-labelledby="skill-level-label"
              className="flex flex-wrap items-center gap-gutter-sm"
            >
              {SKILL_OPTIONS.map((option) => {
                const selected = skillLevel === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectSkillLevel(option.id)}
                    className={`inline-flex items-center justify-center min-h-[48px] px-gutter-lg py-2.5 rounded-full border font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? 'bg-primary-container text-on-primary-container border-primary'
                        : 'bg-surface text-on-surface-variant border-outline hover:bg-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </main>

        {/* Sticky Bottom Primary Action */}
        <footer className="sticky bottom-0 z-20 w-full bg-background pt-gutter-sm pb-gutter-xl">
          <button
            type="button"
            onClick={onOpenCamera}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-xl py-3.5 rounded-full bg-primary text-on-primary font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              photo_camera
            </span>
            <span>Open camera</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
