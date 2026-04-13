import { useState, useEffect, useCallback } from 'react'
import { BLProduct, InventoryCountItem, InventorySession, toBLProduct } from '@/lib/types'
import { AdminLayout, PageType } from '@/components/AdminLayout'
import { ScanPage } from '@/components/pages/ScanPage'
import { AddProductPage } from '@/components/pages/AddProductPage'
import { InventoryPage } from '@/components/pages/InventoryPage'
import { ProductsListPage } from '@/components/pages/ProductsListPage'
import { SettingsPage } from '@/components/pages/SettingsPage'
import { toast, Toaster } from 'sonner'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  getInventories,
  getProductsList,
  getCategories,
  getWarehouses,
  getPriceGroups,
  type BLInventory,
  type BLCategory,
  type BLWarehouse,
  type BLPriceGroup,
} from '@/lib/baselinker'

function App() {
  // BaseLinker config state
  const [inventories, setInventories] = useState<BLInventory[]>([])
  const [selectedInventoryId, setSelectedInventoryId] = useState<number | null>(null)
  const [categories, setCategories] = useState<BLCategory[]>([])
  const [warehouses, setWarehouses] = useState<BLWarehouse[]>([])
  const [priceGroups, setPriceGroups] = useState<BLPriceGroup[]>([])
  const [defaultWarehouse, setDefaultWarehouse] = useState<string>('')
  const [defaultPriceGroup, setDefaultPriceGroup] = useState<string>('')

  // App state
  const [currentPage, setCurrentPage] = useState<PageType>('scan')
  const [products, setProducts] = useState<BLProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const isMobile = useIsMobile()

  // Inventory session
  const [inventorySession, setInventorySession] = useState<InventorySession | null>(null)

  // 1. Load inventories on start, auto-select "magazyn zwrotów"
  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true)
        const [invs, whs, pgs] = await Promise.all([
          getInventories(),
          getWarehouses(),
          getPriceGroups(),
        ])

        setInventories(invs)
        setWarehouses(whs)
        setPriceGroups(pgs)

        // Szukamy katalogu "magazyn zwrotów" (case-insensitive)
        const target = invs.find(
          (i) => i.name.toLowerCase().includes('zwrot') || i.name.toLowerCase().includes('magazyn zwrot')
        )
        const selectedInv = target || invs[0]

        if (selectedInv) {
          setSelectedInventoryId(selectedInv.inventory_id)
          setDefaultWarehouse(selectedInv.default_warehouse || '')
          setDefaultPriceGroup(String(selectedInv.default_price_group || ''))

          // Load categories for this inventory
          const cats = await getCategories(selectedInv.inventory_id)
          setCategories(cats)
        }

        setError(null)
      } catch (err: any) {
        console.error('Init error:', err)
        setError(err.message || 'Błąd połączenia z BaseLinker')
        toast.error('Nie udało się połączyć z BaseLinker', {
          description: err.message,
        })
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  // 2. Load products when inventory is selected
  const loadProducts = useCallback(async () => {
    if (!selectedInventoryId) return
    try {
      const allProducts: BLProduct[] = []
      let page = 1
      let hasMore = true

      while (hasMore) {
        const raw = await getProductsList(selectedInventoryId, { page })
        const entries = Object.values(raw)
        if (entries.length === 0) {
          hasMore = false
        } else {
          const converted = entries.map((item) =>
            toBLProduct(item, defaultPriceGroup, defaultWarehouse)
          )
          // Resolve category names
          converted.forEach((p) => {
            const cat = categories.find((c) => c.category_id === p.category_id)
            if (cat) p.categoryName = cat.name
          })
          allProducts.push(...converted)
          page++
          if (entries.length < 1000) hasMore = false
        }
      }

      setProducts(allProducts)
    } catch (err: any) {
      console.error('Error loading products:', err)
      toast.error('Błąd ładowania produktów', { description: err.message })
    }
  }, [selectedInventoryId, defaultPriceGroup, defaultWarehouse, categories])

  useEffect(() => {
    if (selectedInventoryId && categories.length >= 0) {
      loadProducts()
    }
  }, [selectedInventoryId, loadProducts])

  // Inventory session management
  const startInventorySession = () => {
    setInventorySession({
      id: Date.now().toString(),
      startedAt: new Date().toISOString(),
      items: [],
      status: 'in-progress',
      warehouseId: defaultWarehouse,
    })
    toast.success('Rozpoczęto inwentaryzację')
  }

  const addToInventorySession = (product: BLProduct, quantity: number = 1) => {
    if (!inventorySession) return

    setInventorySession((prev) => {
      if (!prev) return prev
      const existing = prev.items.find((i) => i.product.id === product.id)
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.product.id === product.id
              ? {
                  ...i,
                  countedQuantity: i.countedQuantity + quantity,
                  difference: i.countedQuantity + quantity - i.systemQuantity,
                }
              : i
          ),
        }
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            product,
            countedQuantity: quantity,
            systemQuantity: product.stock,
            difference: quantity - product.stock,
            confirmed: false,
          },
        ],
      }
    })
  }

  const endInventorySession = () => {
    if (inventorySession) {
      setInventorySession((prev) => (prev ? { ...prev, status: 'completed' } : null))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Łączenie z BaseLinker...</p>
        </div>
      </div>
    )
  }

  if (error && !selectedInventoryId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-secondary/20">
        <div className="text-center max-w-md p-6 bg-card border border-border rounded-lg">
          <p className="text-destructive font-medium mb-2">Błąd połączenia</p>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
          >
            Spróbuj ponownie
          </button>
        </div>
      </div>
    )
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'scan':
        return (
          <ScanPage
            inventoryId={selectedInventoryId!}
            defaultWarehouse={defaultWarehouse}
            defaultPriceGroup={defaultPriceGroup}
            products={products}
            categories={categories}
            inventorySession={inventorySession}
            onAddToSession={addToInventorySession}
          />
        )
      case 'add':
        return (
          <AddProductPage
            inventoryId={selectedInventoryId!}
            categories={categories}
            defaultWarehouse={defaultWarehouse}
            defaultPriceGroup={defaultPriceGroup}
            priceGroups={priceGroups}
            onProductAdded={loadProducts}
          />
        )
      case 'inventory':
        return (
          <InventoryPage
            inventoryId={selectedInventoryId!}
            defaultWarehouse={defaultWarehouse}
            session={inventorySession}
            onStartSession={startInventorySession}
            onAddToSession={addToInventorySession}
            onEndSession={endInventorySession}
            products={products}
            onRefreshProducts={loadProducts}
          />
        )
      case 'products':
        return (
          <ProductsListPage
            products={products}
            categories={categories}
            onRefresh={loadProducts}
          />
        )
      case 'settings':
        return (
          <SettingsPage
            inventories={inventories}
            selectedInventoryId={selectedInventoryId}
            onSelectInventory={async (id) => {
              setSelectedInventoryId(id)
              const cats = await getCategories(id)
              setCategories(cats)
              const inv = inventories.find((i) => i.inventory_id === id)
              if (inv) {
                setDefaultWarehouse(inv.default_warehouse || '')
                setDefaultPriceGroup(String(inv.default_price_group || ''))
              }
            }}
            warehouses={warehouses}
            productCount={products.length}
          />
        )
      default:
        return null
    }
  }

  return (
    <>
      <Toaster position={isMobile ? 'top-center' : 'top-right'} richColors />
      <AdminLayout
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        inventorySession={inventorySession}
      >
        {renderPage()}
      </AdminLayout>
    </>
  )
}

export default App