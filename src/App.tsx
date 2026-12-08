import { useState } from 'react';
import { GoalPickerScreen } from './screens/GoalPickerScreen';
import { WelcomeConsentScreen } from './screens/WelcomeConsentScreen';
import type { Goal, Screen, SkillLevel } from './types/coaching';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [goal, setGoal] = useState<Goal>('portrait');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');

  if (screen === 'welcome') {
    return <WelcomeConsentScreen onAccept={() => setScreen('goal')} />;
  }

  if (screen === 'goal') {
    return (
      <GoalPickerScreen
        goal={goal}
        skillLevel={skillLevel}
        onSelectGoal={setGoal}
        onSelectSkillLevel={setSkillLevel}
        onBack={() => setScreen('welcome')}
        onOpenCamera={() => setScreen('camera')}
      />
    );
  }

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center px-page-margin py-gutter-xl bg-background text-on-background">
      <div className="w-full max-w-md rounded-lg bg-surface border border-outline p-gutter-lg flex flex-col gap-gutter-md text-center">
        <h1 className="font-headline text-headline-md text-on-surface">Camera Viewfinder Next</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Selected goal: <strong className="text-primary">{goal}</strong> ({skillLevel})
        </p>
        <button
          type="button"
          onClick={() => setScreen('goal')}
          className="inline-flex items-center justify-center min-h-[48px] px-gutter-lg py-2.5 rounded-full bg-surface-variant text-on-surface border border-outline font-label text-label-lg"
        >
          Back to goal picker
        </button>
      </div>
    </main>
  );
}
