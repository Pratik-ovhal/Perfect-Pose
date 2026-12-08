import { useState } from 'react';
import type { CameraErrorReason } from './lib/camera';
import { CameraAccessNeededScreen } from './screens/CameraAccessNeededScreen';
import { GoalPickerScreen } from './screens/GoalPickerScreen';
import { LiveCameraScreen } from './screens/LiveCameraScreen';
import { WelcomeConsentScreen } from './screens/WelcomeConsentScreen';
import type { Goal, Screen, SkillLevel } from './types/coaching';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [goal, setGoal] = useState<Goal>('portrait');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');
  const [cameraError, setCameraError] = useState<CameraErrorReason>('denied');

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

  if (screen === 'camera-denied') {
    return (
      <CameraAccessNeededScreen
        reason={cameraError}
        onBack={() => setScreen('goal')}
        onTryAgain={() => setScreen('camera')}
      />
    );
  }

  return (
    <LiveCameraScreen
      goal={goal}
      skillLevel={skillLevel}
      onStopAndExit={() => setScreen('goal')}
      onCameraError={(reason) => {
        setCameraError(reason);
        setScreen('camera-denied');
      }}
    />
  );
}
