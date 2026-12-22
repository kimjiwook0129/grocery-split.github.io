import type { Dispatch } from 'react';
import type { Bill } from '@/lib/split';
import type { Action, State } from '@/lib/state';

/** What both layouts, table and cards, need to show and edit the split. */
export interface SplitViewProps {
  state: State;
  bill: Bill;
  dispatch: Dispatch<Action>;
}
