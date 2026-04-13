import { useState } from 'react'
import { BLProduct, InventorySession, toBLProduct } from '@/lib/types'
import { BarcodeScanner } from '@/components/BarcodeScanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Barcode, Info, Package, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { getProductsList } from '@/lib/baselinker'
import type { BLCategory } from '@/lib/baselinker'

interface ScanPageProps {
  inventoryId: number
  defaultWarehouse: string
  defaultPriceGroup: string
  products: BLProduct[]
  categories: BLCategory[]
  inventorySession: InventorySession | null
  onAddToSession: (product: BLProduct, quantity?: number) => void
}

export function ScanPage({
  inventoryId,
  defaultWarehouse,
  defaultPriceGroup,
  products,
  categories,
  inventorySession,
  onAddToSession,
}: ScanPageProps) {
  const [scannedProduct, setScannedProduct] = useState<BLProduct | null>(null)
  const [scanning, setScanning] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [lastScannedEan, setLastScannedEan] = useState('')

  const handleScan = async (barcode: string) => {
    setScanning(true)
    setNotFound(false)
    setLastScannedEan(barcode)

    try {
      // Najpierw szukamy lokalnie
      const local = products.find(
        (p) => p.ean === barcode || p.sku === barcode
      )

      if (local) {
        setScannedProduct(local)
        toast.success('Produkt znaleziony', {
          description: `${local.name} | Stan: ${local.stock} szt.`,
        })

        // Jeśli trwa inwentaryzacja, automatycznie dodaj
        if (inventorySession?.status === 'in-progress') {
          onAddToSession(local)
          toast.info('Dodano do inwentaryzacji (+1)')
        }

        setScanning(false)
        return
      }

      // Szukamy w BaseLinker przez API
      const result = await getProductsList(inventoryId, { filter_ean: barcode })
      const entries = Object.values(result)

      if (entries.length > 0) {
        const found = toBLProduct(entries[0], defaultPriceGroup, defaultWarehouse)
        const cat = categories.find((c) => c.category_id === found.category_id)
        if (cat) found.categoryName = cat.name
        setScannedProduct(found)
        toast.success('Produkt znaleziony w BaseLinker', {
          description: `${found.name} | Stan: ${found.stock} szt.`,
        })

        if (inventorySession?.status === 'in-progress') {
          onAddToSession(found)
          toast.info('Dodano do inwentaryzacji (+1)')
        }
      } else {
        setScannedProduct(null)
        setNotFound(true)
        toast.warning('Produkt nie znaleziony', {
          description: `EAN: ${barcode} - brak w katalogu BaseLinker`,
        })
      }
    } catch (err: any) {
      console.error('Scan search error:', err)
      toast.error('Błąd wyszukiwania', { description: err.message })
    } finally {
      setScanning(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Skanuj Produkt</h1>
        <p className="text-muted-foreground mt-1">
          Skanuj kod kreskowy aby sprawdzić produkt w BaseLinker
        </p>
        {inventorySession?.status === 'in-progress' && (
          <Badge variant="destructive" className="mt-2">
            Inwentaryzacja aktywna - skanowane produkty są automatycznie liczone
          </Badge>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Skaner */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Barcode className="w-5 h-5" />
              Skaner Kodów
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <BarcodeScanner onScan={handleScan} disabled={scanning} />

            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-1">Jak używać:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Kliknij "Skanuj Aparatem" lub wpisz kod ręcznie</li>
                    <li>Produkt zostanie wyszukany w BaseLinker</li>
                    <li>Zobaczysz aktualny stan magazynowy</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wynik skanowania */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MagnifyingGlass className="w-5 h-5" />
              Wynik Skanowania
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scanning && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border border-primary border-t-transparent"></div>
                <span className="ml-3 text-muted-foreground">Szukam w BaseLinker...</span>
              </div>
            )}

            {!scanning && scannedProduct && (
              <div className="space-y-4">
                <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <h3 className="font-semibold text-lg">{scannedProduct.name}</h3>
                  <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">EAN:</span>
                      <span className="ml-2 font-mono">{scannedProduct.ean}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">SKU:</span>
                      <span className="ml-2 font-mono">{scannedProduct.sku || '-'}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Cena:</span>
                      <span className="ml-2 font-bold">{scannedProduct.price.toFixed(2)} zł</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Stan:</span>
                      <Badge
                        variant={scannedProduct.stock > 0 ? 'default' : 'destructive'}
                        className="ml-2"
                      >
                        {scannedProduct.stock} szt.
                      </Badge>
                    </div>
                    {scannedProduct.categoryName && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Kategoria:</span>
                        <span className="ml-2">{scannedProduct.categoryName}</span>
                      </div>
                    )}
                    <div className="col-span-2">
                      <span className="text-muted-foreground">ID BaseLinker:</span>
                      <span className="ml-2 font-mono text-xs">{scannedProduct.id}</span>
                    </div>
                  </div>
                </div>

                {/* Stany per magazyn */}
                {Object.keys(scannedProduct.stockByWarehouse).length > 0 && (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm font-medium mb-2">Stany per magazyn:</p>
                    <div className="space-y-1">
                      {Object.entries(scannedProduct.stockByWarehouse).map(([whId, qty]) => (
                        <div key={whId} className="flex justify-between text-sm">
                          <span className="text-muted-foreground font-mono">{whId}</span>
                          <span className="font-medium">{qty} szt.</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {inventorySession?.status === 'in-progress' && (
                  <Button
                    onClick={() => onAddToSession(scannedProduct)}
                    className="w-full"
                    variant="outline"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Dodaj kolejną sztukę do inwentaryzacji
                  </Button>
                )}
              </div>
            )}

            {!scanning && notFound && (
              <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg text-center">
                <Package className="w-12 h-12 mx-auto text-amber-500 mb-3" />
                <h3 className="font-medium">Produkt nie znaleziony</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  EAN: <span className="font-mono">{lastScannedEan}</span>
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Przejdź do "Dodaj Produkt" aby go dodać do katalogu.
                </p>
              </div>
            )}

            {!scanning && !scannedProduct && !notFound && (
              <div className="text-center py-8 text-muted-foreground">
                <Barcode className="w-16 h-16 mx-auto mb-3 opacity-20" />
                <p>Zeskanuj kod kreskowy aby zobaczyć informacje o produkcie</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}
