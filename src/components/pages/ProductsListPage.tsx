import { useState, useMemo } from 'react'
import { BLProduct } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Package,
  MagnifyingGlass,
  ArrowsClockwise,
  ArrowDown,
  ArrowUp,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import type { BLCategory } from '@/lib/baselinker'

interface ProductsListPageProps {
  products: BLProduct[]
  categories: BLCategory[]
  onRefresh: () => void
}

type SortField = 'name' | 'stock' | 'price' | 'ean'
type SortDir = 'asc' | 'desc'

export function ProductsListPage({ products, categories, onRefresh }: ProductsListPageProps) {
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await onRefresh()
      toast.success('Lista odświeżona')
    } catch {
      toast.error('Błąd odświeżania')
    } finally {
      setRefreshing(false)
    }
  }

  const filtered = useMemo(() => {
    let result = [...products]

    // Filter by search
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.ean.includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
    }

    // Filter by category
    if (categoryFilter !== 'all') {
      result = result.filter((p) => String(p.category_id) === categoryFilter)
    }

    // Sort
    result.sort((a, b) => {
      let cmp = 0
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, 'pl')
          break
        case 'stock':
          cmp = a.stock - b.stock
          break
        case 'price':
          cmp = a.price - b.price
          break
        case 'ean':
          cmp = a.ean.localeCompare(b.ean)
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [products, search, sortField, sortDir, categoryFilter])

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3" />
    ) : (
      <ArrowDown className="w-3 h-3" />
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Produkty w Katalogu</h1>
          <p className="text-muted-foreground mt-1">
            {products.length} produktów w katalogu BaseLinker
          </p>
        </div>
        <Button
          onClick={handleRefresh}
          variant="outline"
          className="gap-2"
          disabled={refreshing}
        >
          <ArrowsClockwise className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          Odśwież
        </Button>
      </div>

      {/* Filtry */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Szukaj po nazwie, EAN, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Kategoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Wszystkie kategorie</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.category_id} value={String(cat.category_id)}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('name')}>
                      Nazwa <SortIcon field="name" />
                    </button>
                  </th>
                  <th className="text-left p-3 text-xs font-medium text-muted-foreground">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('ean')}>
                      EAN <SortIcon field="ean" />
                    </button>
                  </th>
                  <th className="text-left p-3 text-xs font-medium text-muted-foreground">SKU</th>
                  <th className="text-right p-3 text-xs font-medium text-muted-foreground">
                    <button className="flex items-center gap-1 ml-auto" onClick={() => toggleSort('price')}>
                      Cena <SortIcon field="price" />
                    </button>
                  </th>
                  <th className="text-right p-3 text-xs font-medium text-muted-foreground">
                    <button className="flex items-center gap-1 ml-auto" onClick={() => toggleSort('stock')}>
                      Stan <SortIcon field="stock" />
                    </button>
                  </th>
                  <th className="text-left p-3 text-xs font-medium text-muted-foreground">Kategoria</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                      <Package className="w-12 h-12 mx-auto mb-2 opacity-20" />
                      Brak produktów
                    </td>
                  </tr>
                )}
                {filtered.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-border hover:bg-muted/30 transition-colors"
                  >
                    <td className="p-3">
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground">ID: {product.id}</p>
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-xs">{product.ean || '-'}</span>
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-xs">{product.sku || '-'}</span>
                    </td>
                    <td className="p-3 text-right">
                      <span className="font-medium">{product.price.toFixed(2)} zł</span>
                    </td>
                    <td className="p-3 text-right">
                      <Badge
                        variant={
                          product.stock > 5
                            ? 'default'
                            : product.stock > 0
                              ? 'secondary'
                              : 'destructive'
                        }
                      >
                        {product.stock}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <span className="text-sm text-muted-foreground">
                        {product.categoryName || '-'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
