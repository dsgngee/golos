import type { ScreenName, TabId } from '../app/navigation';
import { useNav } from '../app/navigation';

export function top(tab: TabId): ScreenName {
  const stack = useNav.getState().stacks[tab];
  return stack[stack.length - 1].name;
}
