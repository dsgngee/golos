import type { Page } from '@playwright/test';

export interface ScreenCheck {
  name: string;
  reach(page: Page): Promise<void>;
}

export const screensToCheck: ScreenCheck[] = [];
