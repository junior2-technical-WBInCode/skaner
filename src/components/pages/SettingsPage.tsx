import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Gear, 
  Database, 
  Info,
  CloudCheck,
  Warehouse,
} from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import type { BLInventory, BLWarehouse } from '@/lib/baselinker'

interface SettingsPageProps {
  inventories: BLInventory[]
  selectedInventoryId: number | null
  onSelectInventory: (id: number) => void
  warehouses: BLWarehouse[]
  productCount: number
}

export function SettingsPage({
  inventories,
  selectedInventoryId,
  onSelectInventory,
  warehouses,
  productCount,
}: SettingsPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
          <Gear className="w-8 h-8" />
          Ustawienia
        </h1>
        <p className="text-muted-foreground mt-1">
          Konfiguracja połączenia z BaseLinker
        </p>
      </div>

      <div className="grid gap-6">
        {/* Wybór katalogu */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Katalog BaseLinker
            </CardTitle>
            <CardDescription>
              Wybierz katalog z którego będą pobierane produkty
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select
              value={selectedInventoryId ? String(selectedInventoryId) : ''}
              onValueChange={(val) => onSelectInventory(parseInt(val))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Wybierz katalog" />
              </SelectTrigger>
              <SelectContent>
                {inventories.map((inv) => (
                  <SelectItem key={inv.inventory_id} value={String(inv.inventory_id)}>
                    {inv.name} {inv.is_default ? '(domyślny)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedInventoryId && (
              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                {inventories
                  .filter((i) => i.inventory_id === selectedInventoryId)
                  .map((inv) => (
                    <div key={inv.inventory_id}>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">ID katalogu</span>
                        <span className="font-mono">{inv.inventory_id}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-muted-foreground">Domyślny magazyn</span>
                        <span className="font-mono">{inv.default_warehouse}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-muted-foreground">Język</span>
                        <span>{inv.default_language}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-muted-foreground">Magazyny</span>
                        <span>{inv.warehouses.length}</span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Informacje o magazynach */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Warehouse className="w-5 h-5" />
              Magazyny
            </CardTitle>
            <CardDescription>
              Lista magazynów dostępnych w BaseLinker
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {warehouses.map((wh) => (
                <div
                  key={wh.warehouse_id}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-sm">{wh.name}</p>
                    {wh.description && (
                      <p className="text-xs text-muted-foreground">{wh.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {wh.is_default && <Badge variant="default">Domyślny</Badge>}
                    <Badge variant="outline" className="font-mono text-xs">
                      bl_{wh.warehouse_id}
                    </Badge>
                  </div>
                </div>
              ))}
              {warehouses.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Brak magazynów
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudCheck className="w-5 h-5" />
              Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-3xl font-bold text-primary">{productCount}</p>
                <p className="text-sm text-muted-foreground">Produktów w katalogu</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-3xl font-bold text-green-600">BaseLinker</p>
                <p className="text-sm text-muted-foreground">Źródło danych</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* O Aplikacji */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              O Aplikacji
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Wersja</span>
              <span className="font-medium">2.0.0 - BaseLinker</span>
            </div>
            <Separator />
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Framework</span>
              <span className="font-medium">React + Vite</span>
            </div>
            <Separator />
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">API</span>
              <span className="font-medium">BaseLinker REST API</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}
