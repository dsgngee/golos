import type { ComponentType } from 'react';
import { ChatScreen } from '../features/chat/ChatScreen';
import { CourseHome } from '../features/course/CourseHome';
import { LessonsScreen } from '../features/course/LessonsScreen';
import { MaterialScreen } from '../features/course/MaterialScreen';
import { ScenarioScreen } from '../features/course/ScenarioScreen';
import { GoalScreen } from '../features/profile/GoalScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { VoicePrivacyScreen } from '../features/profile/VoicePrivacyScreen';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { TodayScreen } from '../features/today/TodayScreen';
import type { ScreenName } from './navigation';

export type ScreenProps = { params?: Record<string, string> };

/** Leerer Platzhalter für Screens, die spätere Aufgaben liefern. */
function Placeholder() {
  return <div data-testid="screen-placeholder" />;
}

const implemented: Partial<Record<ScreenName, ComponentType<ScreenProps>>> = {
  'today.home': TodayScreen,
  'course.home': CourseHome,
  'course.lessons': LessonsScreen,
  'course.scenario': ScenarioScreen,
  'course.material': MaterialScreen,
  'chat.home': ChatScreen,
  'progress.home': ProgressScreen,
  'profile.home': ProfileScreen,
  'profile.voice': VoicePrivacyScreen,
  'profile.goal': GoalScreen,
};

export const screenFor = (name: ScreenName): ComponentType<ScreenProps> => implemented[name] ?? Placeholder;
