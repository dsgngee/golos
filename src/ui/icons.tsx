import type { ReactNode } from 'react';
import styles from './icons.module.css';

export type IconName =
  | 'today'
  | 'course'
  | 'progress'
  | 'hint'
  | 'replay'
  | 'plus'
  | 'mic'
  | 'user'
  | 'search'
  | 'more'
  | 'back'
  | 'arrow'
  | 'chevronDown'
  | 'chevronRight'
  | 'moon'
  | 'timer'
  | 'chapters'
  | 'text'
  | 'check'
  | 'close'
  | 'folder'
  | 'tag'
  | 'play'
  | 'pause'
  | 'skipBack'
  | 'skipForward'
  | 'speed'
  | 'file'
  | 'link'
  | 'paste'
  | 'upload'
  | 'sort'
  | 'headphones'
  | 'target'
  | 'wave'
  | 'chat'
  | 'settings';

const filled = { fill: 'currentColor', stroke: 'none' } as const;

const paths: Record<IconName, ReactNode> = {
  chat: <path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" />,
  settings: (
    <>
      <path d="M18.89 9.91L20.99 10.03L20.99 13.97L18.89 14.09L18.35 15.39L19.75 16.96L16.96 19.75L15.39 18.35L14.09 18.89L13.97 20.99L10.03 20.99L9.91 18.89L8.61 18.35L7.04 19.75L4.25 16.96L5.65 15.39L5.11 14.09L3.01 13.97L3.01 10.03L5.11 9.91L5.65 8.61L4.25 7.04L7.04 4.25L8.61 5.65L9.91 5.11L10.03 3.01L13.97 3.01L14.09 5.11L15.39 5.65L16.96 4.25L19.75 7.04L18.35 8.61z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  today: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </>
  ),
  course: <path d="M4 5.5h6a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4zM20 5.5h-6a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h6z" />,
  progress: <path d="M4 19V11M10 19V6M16 19v-6M21 19H3" />,
  hint: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </>
  ),
  replay: (
    <>
      <path d="M4 12a8 8 0 1 0 2.5-5.8" />
      <path d="M4 4v4.5h4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.4" {...filled} />
      <circle cx="12" cy="12" r="1.4" {...filled} />
      <circle cx="18.5" cy="12" r="1.4" {...filled} />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
    </>
  ),
  chapters: <path d="M4 6h16M4 12h16M4 18h10" />,
  text: <path d="M5 6h14M5 10h14M5 14h14M5 18h8" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  tag: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3-8.7 8.7z" />
      <circle cx="8" cy="8" r="1.4" />
    </>
  ),
  play: <path d="M7 4v16l13-8z" {...filled} />,
  pause: (
    <>
      <rect x="6" y="4.5" width="4" height="15" rx="1" {...filled} />
      <rect x="14" y="4.5" width="4" height="15" rx="1" {...filled} />
    </>
  ),
  skipBack: (
    <>
      <path d="M6 5.5v13" />
      <path d="M18.5 5.5v13L8.5 12z" {...filled} />
    </>
  ),
  skipForward: (
    <>
      <path d="M18 5.5v13" />
      <path d="M5.5 5.5v13l10-6.5z" {...filled} />
    </>
  ),
  speed: (
    <>
      <path d="M4.5 17a8.5 8.5 0 1 1 15 0" />
      <path d="M12 13l4-5" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  paste: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v1M9 10h6M9 14h6" />
    </>
  ),
  upload: <path d="M12 15V4M7 9l5-5 5 5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4" />,
  headphones: <path d="M4 17v-4a8 8 0 0 1 16 0v4M4 15.5h2.5a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM20 15.5h-2.5a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1H19a1 1 0 0 0 1-1z" />,
  sort: <path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.9" {...filled} />
    </>
  ),
  wave: <path d="M4 11v2M8 8v8M12 5v14M16 9v6M20 11v2" />,
};

export const ICON_NAMES = Object.keys(paths) as IconName[];

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" className={styles.icon}>
      {paths[name]}
    </svg>
  );
}
