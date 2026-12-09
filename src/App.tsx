import { useState } from 'react';
import type { CameraErrorReason } from './lib/camera';
import { BeforeAfterScreen } from './screens/BeforeAfterScreen';
import { CameraAccessNeededScreen } from './screens/CameraAccessNeededScreen';
import { GoalPickerScreen } from './screens/GoalPickerScreen';
import { LiveCameraScreen } from './screens/LiveCameraScreen';
import { WelcomeConsentScreen } from './screens/WelcomeConsentScreen';
import type { CapturedShot, Goal, Screen, SkillLevel } from './types/coaching';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [goal, setGoal] = useState<Goal>('portrait');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');
  const [cameraError, setCameraError] = useState<CameraErrorReason>('denied');
  const [shotPair, setShotPair] = useState<{
    first: CapturedShot;
    second: CapturedShot;
  } | null>(null);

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
        onOpenCamera={() => {
          setShotPair(null);
          setScreen('camera');
        }}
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

  if (screen === 'before-after' && shotPair) {
    return (
      <BeforeAfterScreen
        goal={goal}
        skillLevel={skillLevel}
        firstShot={shotPair.first}
        secondShot={shotPair.second}
        onBack={() => {
          setShotPair(null);
          setScreen('goal');
        }}
        onTryAnother={() => {
          setShotPair(null);
          setScreen('camera');
        }}
      />
    );
  }

  return (
    <LiveCameraScreen
      goal={goal}
      skillLevel={skillLevel}
      onStopAndExit={() => {
        setShotPair(null);
        setScreen('goal');
      }}
      onCameraError={(reason) => {
        setCameraError(reason);
        setScreen('camera-denied');
      }}
      onCompleteCapture={(first, second) => {
        setShotPair({ first, second });
        setScreen('before-after');
      }}
    />
  );
}
