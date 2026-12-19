export interface GittiLiveTimer {
  id: string;
  label: string;
  recipeTitle: string;
  totalSeconds: number;
  remainingSeconds: number;
  endsAt?: number;
  running: boolean;
  done: boolean;
  muted?: boolean;
}

export interface GittiShoppingSource {
  entryId: string;
  recipeId: string;
  servings: number;
  excludedIndices?: number[];
}

export interface GittiCustomItem {
  id: string;
  name: string;
  checked: boolean;
}
