/**
 * Klient BaseLinker API - komunikuje się przez lokalny proxy /api/baselinker
 * aby nie ujawniać tokena w przeglądarce.
 */

const API_URL = () => {
  const base = import.meta.env.VITE_API_URL || window.location.origin
  return `${base}/api/baselinker`
}

async function callBaseLinker(method: string, parameters: Record<string, any> = {}) {
  const response = await fetch(API_URL(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method, parameters }),
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }

  const data = await response.json()

  if (data.status === 'ERROR') {
    throw new Error(`BaseLinker: ${data.error_message} (${data.error_code})`)
  }

  return data
}

// ==================== KATALOGI ====================

export interface BLInventory {
  inventory_id: number
  name: string
  description: string
  languages: string[]
  default_language: string
  price_groups: number[]
  default_price_group: number
  warehouses: string[]
  default_warehouse: string
  is_default: boolean
}

export async function getInventories(): Promise<BLInventory[]> {
  const data = await callBaseLinker('getInventories')
  return data.inventories || []
}

// ==================== PRODUKTY ====================

export interface BLProductListItem {
  id: number
  parent_id: number
  ean: string
  sku: string
  name: string
  prices: Record<string, number>
  stock: Record<string, number>
}

export interface BLProductFull {
  id: number
  ean: string
  sku: string
  tax_rate: number
  weight: number
  height: number
  width: number
  length: number
  star: number
  manufacturer_id: number
  category_id: number
  prices: Record<string, number>
  stock: Record<string, number>
  locations: Record<string, string>
  text_fields: Record<string, string>
  images: Record<string, string>
  average_cost: number
  variants: any[]
}

export async function getProductsList(
  inventoryId: number,
  filters: {
    filter_id?: number
    filter_category_id?: number
    filter_ean?: string
    filter_sku?: string
    filter_name?: string
    filter_price_from?: number
    filter_price_to?: number
    filter_stock_from?: number
    filter_stock_to?: number
    page?: number
  } = {}
): Promise<Record<string, BLProductListItem>> {
  const data = await callBaseLinker('getInventoryProductsList', {
    inventory_id: inventoryId,
    ...filters,
  })
  return data.products || {}
}

export async function getProductsData(
  inventoryId: number,
  productIds: number[]
): Promise<Record<string, BLProductFull>> {
  const data = await callBaseLinker('getInventoryProductsData', {
    inventory_id: inventoryId,
    products: productIds,
  })
  return data.products || {}
}

export async function getProductsStock(
  inventoryId: number,
  page: number = 1
): Promise<Record<string, any>> {
  const data = await callBaseLinker('getInventoryProductsStock', {
    inventory_id: inventoryId,
    page,
  })
  return data.products || {}
}

export async function addProduct(
  inventoryId: number,
  product: {
    product_id?: string
    ean?: string
    sku?: string
    tax_rate?: number
    weight?: number
    height?: number
    width?: number
    length?: number
    manufacturer_id?: number
    category_id?: number
    prices?: Record<string, number>
    stock?: Record<string, number>
    text_fields?: Record<string, string>
    images?: Record<string, string>
  }
): Promise<{ product_id: string; warnings: any }> {
  const data = await callBaseLinker('addInventoryProduct', {
    inventory_id: String(inventoryId),
    ...product,
  })
  return { product_id: data.product_id, warnings: data.warnings }
}

export async function updateProductsStock(
  inventoryId: number,
  products: Record<string, Record<string, number>>
): Promise<{ counter: number; warnings: any }> {
  const data = await callBaseLinker('updateInventoryProductsStock', {
    inventory_id: String(inventoryId),
    products,
  })
  return { counter: data.counter, warnings: data.warnings }
}

// ==================== MAGAZYNY ====================

export interface BLWarehouse {
  warehouse_id: number
  name: string
  description: string
  stock_edition: boolean
  is_default: boolean
}

export async function getWarehouses(): Promise<BLWarehouse[]> {
  const data = await callBaseLinker('getInventoryWarehouses')
  return data.warehouses || []
}

// ==================== KATEGORIE ====================

export interface BLCategory {
  category_id: number
  name: string
  parent_id: number
}

export async function getCategories(inventoryId: number): Promise<BLCategory[]> {
  const data = await callBaseLinker('getInventoryCategories', {
    inventory_id: inventoryId,
  })
  return data.categories || []
}

// ==================== GRUPY CENOWE ====================

export interface BLPriceGroup {
  price_group_id: number
  name: string
  description: string
  currency: string
  is_default: boolean
}

export async function getPriceGroups(): Promise<BLPriceGroup[]> {
  const data = await callBaseLinker('getInventoryPriceGroups')
  return data.price_groups || []
}

// ==================== PRODUCENCI ====================

export interface BLManufacturer {
  manufacturer_id: number
  name: string
}

export async function getManufacturers(inventoryId: number): Promise<BLManufacturer[]> {
  const data = await callBaseLinker('getInventoryManufacturers', {
    inventory_id: inventoryId,
  })
  return data.manufacturers || []
}
