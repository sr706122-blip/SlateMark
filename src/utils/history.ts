export interface HistoryState<T> {
  entries: T[];
  index: number;
  maxSize: number;
}

export function createHistory<T>(initial?: T, maxSize = 50): HistoryState<T> {
  if (initial === undefined) {
    return { entries: [], index: -1, maxSize: Math.max(1, maxSize) };
  }
  return { entries: [initial], index: 0, maxSize: Math.max(1, maxSize) };
}

export function pushHistory<T>(state: HistoryState<T>, snapshot: T): HistoryState<T> {
  // Avoid duplicating identical consecutive snapshots
  if (state.index >= 0 && state.entries[state.index] === snapshot) {
    return state;
  }

  const truncated = state.entries.slice(0, state.index + 1);
  truncated.push(snapshot);

  if (truncated.length > state.maxSize) {
    const excess = truncated.length - state.maxSize;
    return {
      entries: truncated.slice(excess),
      index: truncated.length - excess - 1,
      maxSize: state.maxSize,
    };
  }

  return {
    entries: truncated,
    index: truncated.length - 1,
    maxSize: state.maxSize,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.index > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.index >= 0 && state.index < state.entries.length - 1;
}

export function stepUndo<T>(state: HistoryState<T>): { state: HistoryState<T>; snapshot: T | null } {
  if (!canUndo(state)) {
    return { state, snapshot: null };
  }
  const nextIndex = state.index - 1;
  return {
    state: { ...state, index: nextIndex },
    snapshot: state.entries[nextIndex],
  };
}

export function stepRedo<T>(state: HistoryState<T>): { state: HistoryState<T>; snapshot: T | null } {
  if (!canRedo(state)) {
    return { state, snapshot: null };
  }
  const nextIndex = state.index + 1;
  return {
    state: { ...state, index: nextIndex },
    snapshot: state.entries[nextIndex],
  };
}
