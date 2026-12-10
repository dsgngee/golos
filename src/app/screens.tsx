import type { ComponentType } from 'react';
import { CourseHome } from '../features/course/CourseHome';
import { ProfileScreen } from '../features/profile/ProfileScreen';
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
  'progress.home': ProgressScreen,
  'profile.home': ProfileScreen,
};

export const screenFor = (name: ScreenName): ComponentType<ScreenProps> => implemented[name] ?? Placeholder;
