export interface GittiLiveTimer {
  id: string;
  label: string;
  recipeTitle: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  done: boolean;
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
