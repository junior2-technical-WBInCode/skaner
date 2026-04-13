/**
 * Typy i narzędzia dla aplikacji inwentaryzacji BaseLinker.
 */

export type VatRate = 23 | 8 | 5 | 0

/**
 * Produkt z katalogu BaseLinker - uproszczony widok lokalny.
 */
export interface BLProduct {
  /** ID produktu w BaseLinker */
  id: number
  ean: string
  sku: string
  name: string
  /** Cena brutto (z domyślnej grupy cenowej) */
  price: number
  /** Stan magazynowy (z domyślnego magazynu) */
  stock: number
  /** Surowe dane stanów per-warehouse */
  stockByWarehouse: Record<string, number>
  /** Surowe dane cen per-price-group */
  pricesByGroup: Record<string, number>
  /** ID kategorii */
  category_id: number
  /** Nazwa kategorii (rozwiązana lokalnie) */
  categoryName?: string
  /** Stawka VAT */
  tax_rate: number
  /** Waga */
  weight?: number
  /** Koszt średni */
  average_cost?: number
}

/**
 * Element inwentaryzacji - zeskanowany produkt z ilością policzoną.
 */
export interface InventoryCountItem {
  product: BLProduct
  /** Ilość policzona (fizycznie) */
  countedQuantity: number
  /** Ilość w systemie BaseLinker */
  systemQuantity: number
  /** Różnica (counted - system) */
  difference: number
  /** Czy ten element został już zatwierdzony */
  confirmed: boolean
}

/**
 * Sesja inwentaryzacji.
 */
export interface InventorySession {
  id: string
  startedAt: string
  items: InventoryCountItem[]
  status: 'in-progress' | 'completed'
  warehouseId: string
}

export const VAT_RATES: { value: VatRate; label: string }[] = [
  { value: 23, label: '23%' },
  { value: 8, label: '8%' },
  { value: 5, label: '5%' },
  { value: 0, label: '0% (zw.)' }
]

/**
 * Konwertuj surowy produkt z BaseLinker API na lokalny BLProduct
 */
export function toBLProduct(
  listItem: { id: number; ean: string; sku: string; name: string; prices: Record<string, number>; stock: Record<string, number> },
  defaultPriceGroup?: string,
  defaultWarehouse?: string
): BLProduct {
  const priceKey = defaultPriceGroup || Object.keys(listItem.prices)[0]
  const warehouseKey = defaultWarehouse || Object.keys(listItem.stock)[0]

  return {
    id: listItem.id,
    ean: listItem.ean || '',
    sku: listItem.sku || '',
    name: listItem.name || '',
    price: listItem.prices?.[priceKey] ?? 0,
    stock: listItem.stock?.[warehouseKey] ?? 0,
    stockByWarehouse: listItem.stock || {},
    pricesByGroup: listItem.prices || {},
    category_id: 0,
    tax_rate: 23,
  }
}
