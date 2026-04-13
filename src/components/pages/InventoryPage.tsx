import { useState } from 'react'
import { BLProduct, InventorySession, InventoryCountItem } from '@/lib/types'
import { BarcodeScanner } from '@/components/BarcodeScanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  ClipboardText,
  Play,
  Stop,
  Barcode,
  ArrowUp,
  ArrowDown,
  Minus,
  Check,
  Warning,
  CloudArrowUp,
  Trash,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { updateProductsStock, getProductsList } from '@/lib/baselinker'
import { toBLProduct } from '@/lib/types'

interface InventoryPageProps {
  inventoryId: number
  defaultWarehouse: string
  session: InventorySession | null
  onStartSession: () => void
  onAddToSession: (product: BLProduct, quantity?: number) => void
  onEndSession: () => void
  products: BLProduct[]
  onRefreshProducts: () => void
}

export function InventoryPage({
  inventoryId,
  defaultWarehouse,
  session,
  onStartSession,
  onAddToSession,
  onEndSession,
  products,
  onRefreshProducts,
}: InventoryPageProps) {
  const [saving, setSaving] = useState(false)

  const handleScan = async (barcode: string) => {
    // Szukamy produkt w lokalnej liście lub BL
    const local = products.find((p) => p.ean === barcode || p.sku === barcode)

    if (local) {
      onAddToSession(local, 1)
      toast.success(`+1 ${local.name}`, {
        description: `Policzono: ${(session?.items.find((i) => i.product.id === local.id)?.countedQuantity || 0) + 1} szt.`,
      })
      return
    }

    // Szukaj w BL
    try {
      const result = await getProductsList(inventoryId, { filter_ean: barcode })
      const entries = Object.values(result)
      if (entries.length > 0) {
        const found = toBLProduct(entries[0], '', defaultWarehouse)
        onAddToSession(found, 1)
        toast.success(`+1 ${found.name}`)
      } else {
        toast.warning('Produkt nie znaleziony w katalogu', {
          description: `EAN: ${barcode}`,
        })
      }
    } catch (err: any) {
      toast.error('Błąd wyszukiwania', { description: err.message })
    }
  }

  const handleSaveToBaseLinker = async () => {
    if (!session || session.items.length === 0) return

    setSaving(true)
    try {
      const stockUpdates: Record<string, Record<string, number>> = {}

      for (const item of session.items) {
        stockUpdates[String(item.product.id)] = {
          [defaultWarehouse]: item.countedQuantity,
        }
      }

      const result = await updateProductsStock(inventoryId, stockUpdates)

      toast.success(`Zaktualizowano stany ${result.counter} produktów w BaseLinker`)

      if (result.warnings) {
        console.warn('Stock update warnings:', result.warnings)
      }

      onEndSession()
      onRefreshProducts()
    } catch (err: any) {
      console.error('Error saving inventory:', err)
      toast.error('Błąd zapisu stanów', { description: err.message })
    } finally {
      setSaving(false)
    }
  }

  const totalItems = session?.items.length || 0
  const totalDifferences = session?.items.filter((i) => i.difference !== 0).length || 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Inwentaryzacja</h1>
          <p className="text-muted-foreground mt-1">
            Skanuj produkty aby porównać stan rzeczywisty z systemem
          </p>
        </div>

        {!session && (
          <Button onClick={onStartSession} className="gap-2 h-12">
            <Play className="w-5 h-5" />
            Rozpocznij inwentaryzację
          </Button>
        )}

        {session?.status === 'in-progress' && (
          <div className="flex gap-2">
            <Button
              onClick={handleSaveToBaseLinker}
              variant="default"
              className="gap-2"
              disabled={saving || totalItems === 0}
            >
              <CloudArrowUp className="w-5 h-5" />
              {saving ? 'Zapisuję...' : 'Zapisz stany do BL'}
            </Button>
            <Button onClick={onEndSession} variant="outline" className="gap-2">
              <Stop className="w-5 h-5" />
              Zakończ
            </Button>
          </div>
        )}
      </div>

      {/* Status sesji */}
      {session && (
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-primary">{totalItems}</p>
              <p className="text-sm text-muted-foreground">Produktów policzono</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-amber-600">{totalDifferences}</p>
              <p className="text-sm text-muted-foreground">Rozbieżności</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">
                {session.status === 'in-progress' ? (
                  <Badge variant="destructive">Aktywna</Badge>
                ) : (
                  <Badge variant="secondary">Zakończona</Badge>
                )}
              </p>
              <p className="text-sm text-muted-foreground mt-1">Status</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Skaner - tylko gdy sesja aktywna */}
      {session?.status === 'in-progress' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Barcode className="w-5 h-5" />
              Skanuj produkty
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarcodeScanner onScan={handleScan} />
          </CardContent>
        </Card>
      )}

      {/* Lista policzonych produktów */}
      {session && session.items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardText className="w-5 h-5" />
              Policzone produkty ({session.items.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground px-3 py-2 bg-muted/50 rounded-lg">
                <div className="col-span-4">Produkt</div>
                <div className="col-span-2 text-center">EAN</div>
                <div className="col-span-2 text-center">W systemie</div>
                <div className="col-span-2 text-center">Policzono</div>
                <div className="col-span-2 text-center">Różnica</div>
              </div>

              {session.items.map((item) => (
                <InventoryItemRow
                  key={item.product.id}
                  item={item}
                  session={session}
                  onAddToSession={onAddToSession}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Brak sesji */}
      {!session && (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardText className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-20" />
            <h3 className="text-lg font-medium mb-2">Brak aktywnej inwentaryzacji</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Rozpocznij inwentaryzację, aby skanować produkty i porównywać stany magazynowe z danymi w BaseLinker.
            </p>
            <Button onClick={onStartSession} className="gap-2">
              <Play className="w-5 h-5" />
              Rozpocznij inwentaryzację
            </Button>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

function InventoryItemRow({
  item,
  session,
  onAddToSession,
}: {
  item: InventoryCountItem
  session: InventorySession
  onAddToSession: (product: BLProduct, quantity?: number) => void
}) {
  return (
    <div
      className={`grid grid-cols-12 gap-2 items-center px-3 py-2 rounded-lg border ${
        item.difference === 0
          ? 'border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/10'
          : item.difference > 0
            ? 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/10'
            : 'border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/10'
      }`}
    >
      <div className="col-span-4">
        <p className="font-medium text-sm truncate">{item.product.name}</p>
      </div>
      <div className="col-span-2 text-center">
        <span className="text-xs font-mono text-muted-foreground">{item.product.ean}</span>
      </div>
      <div className="col-span-2 text-center">
        <span className="text-sm">{item.systemQuantity}</span>
      </div>
      <div className="col-span-2 text-center">
        <div className="flex items-center justify-center gap-1">
          {session.status === 'in-progress' && (
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={() => onAddToSession(item.product, -1)}
              disabled={item.countedQuantity <= 0}
            >
              <Minus className="w-3 h-3" />
            </Button>
          )}
          <span className="text-sm font-bold min-w-[2rem] text-center">
            {item.countedQuantity}
          </span>
          {session.status === 'in-progress' && (
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={() => onAddToSession(item.product, 1)}
            >
              <ArrowUp className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
      <div className="col-span-2 text-center">
        <Badge
          variant={
            item.difference === 0
              ? 'secondary'
              : item.difference > 0
                ? 'default'
                : 'destructive'
          }
        >
          {item.difference > 0 ? '+' : ''}
          {item.difference}
        </Badge>
      </div>
    </div>
  )
}
