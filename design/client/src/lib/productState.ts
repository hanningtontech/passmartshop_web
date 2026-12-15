const KEY_PREFIX = "product-detail:";

export type ProductUiState = {
  selectedImageIndex?: number;
  activeTab?: "description" | "specifications" | "reviews";
  selectedVariantId?: string;
  quantity?: number;
};

export function loadProductUiState(productId: string): ProductUiState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY_PREFIX + productId);
    if (!raw) return null;
    return JSON.parse(raw) as ProductUiState;
  } catch {
    return null;
  }
}

export function saveProductUiState(productId: string, state: ProductUiState) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY_PREFIX + productId, JSON.stringify(state));
  } catch {
    // ignore quota / privacy errors
  }
}
