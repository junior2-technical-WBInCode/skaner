import { useState } from 'react'
import { BarcodeScanner } from '@/components/BarcodeScanner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Barcode, Plus, Check, Image, X, Ruler } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { addProduct, type BLCategory, type BLPriceGroup } from '@/lib/baselinker'
import { VAT_RATES } from '@/lib/types'

interface AddProductPageProps {
  inventoryId: number
  categories: BLCategory[]
  defaultWarehouse: string
  defaultPriceGroup: string
  priceGroups: BLPriceGroup[]
  onProductAdded: () => void
}

export function AddProductPage({
  inventoryId,
  categories,
  defaultWarehouse,
  defaultPriceGroup,
  priceGroups,
  onProductAdded,
}: AddProductPageProps) {
  const [ean, setEan] = useState('')
  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('1')
  const [taxRate, setTaxRate] = useState('23')
  const [categoryId, setCategoryId] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [width, setWidth] = useState('')
  const [length, setLength] = useState('')
  const [imageUrls, setImageUrls] = useState<string[]>([''])
  const [saving, setSaving] = useState(false)
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  const handleScan = (barcode: string) => {
    setEan(barcode)
    toast.info(`Zeskanowano: ${barcode}`)
  }

  const resetForm = () => {
    setEan('')
    setSku('')
    setName('')
    setPrice('')
    setStock('1')
    setTaxRate('23')
    setCategoryId('')
    setWeight('')
    setHeight('')
    setWidth('')
    setLength('')
    setImageUrls([''])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Podaj nazwę produktu')
      return
    }

    setSaving(true)

    try {
      const priceNum = parseFloat(price) || 0
      const stockNum = parseInt(stock) || 0
      const weightNum = parseFloat(weight) || 0
      const heightNum = parseFloat(height) || 0
      const widthNum = parseFloat(width) || 0
      const lengthNum = parseFloat(length) || 0

      // Buduj obiekt prices
      const prices: Record<string, number> = {}
      if (defaultPriceGroup) {
        prices[defaultPriceGroup] = priceNum
      }

      // Buduj obiekt stock
      const stockObj: Record<string, number> = {}
      if (defaultWarehouse) {
        stockObj[defaultWarehouse] = stockNum
      }

      // Buduj obiekt images z URL-i
      const images: Record<string, string> = {}
      imageUrls.forEach((url, idx) => {
        const trimmed = url.trim()
        if (trimmed) {
          images[String(idx)] = `url:${trimmed}`
        }
      })

      const result = await addProduct(inventoryId, {
        ean: ean.trim() || undefined,
        sku: sku.trim() || undefined,
        tax_rate: parseFloat(taxRate),
        weight: weightNum || undefined,
        height: heightNum || undefined,
        width: widthNum || undefined,
        length: lengthNum || undefined,
        category_id: categoryId ? parseInt(categoryId) : undefined,
        prices,
        stock: stockObj,
        text_fields: {
          name: name.trim(),
        },
        images: Object.keys(images).length > 0 ? images : undefined,
      })

      toast.success('Produkt dodany do BaseLinker', {
        description: `ID: ${result.product_id} | ${name}`,
      })

      if (result.warnings) {
        console.warn('Product warnings:', result.warnings)
      }

      setLastAdded(name)
      resetForm()
      onProductAdded()
    } catch (err: any) {
      console.error('Error adding product:', err)
      toast.error('Błąd dodawania produktu', { description: err.message })
    } finally {
      setSaving(false)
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
        <h1 className="text-2xl sm:text-3xl font-bold">Dodaj Produkt</h1>
        <p className="text-muted-foreground mt-1">
          Dodaj nowy produkt do katalogu BaseLinker
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Skaner EAN */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Barcode className="w-5 h-5" />
              Skanuj Kod EAN
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BarcodeScanner onScan={handleScan} />
            {ean && (
              <div className="mt-3 p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-sm">
                  Zeskanowany kod: <span className="font-mono font-bold">{ean}</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Formularz */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Dane Produktu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ean">EAN</Label>
                  <Input
                    id="ean"
                    value={ean}
                    onChange={(e) => setEan(e.target.value)}
                    placeholder="Kod kreskowy"
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Numer katalogowy"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name">Nazwa produktu *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nazwa produktu"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="price">Cena brutto (zł)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="stock">Ilość</Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="taxRate">Stawka VAT</Label>
                  <Select value={taxRate} onValueChange={setTaxRate}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VAT_RATES.map((rate) => (
                        <SelectItem key={rate.value} value={String(rate.value)}>
                          {rate.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="weight">Waga (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.01"
                    min="0"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Wymiary */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Ruler className="w-4 h-4" />
                  Wymiary
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        placeholder="0"
                        className="pr-8"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">cm</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 text-center">Wysokość</p>
                  </div>
                  <div>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={width}
                        onChange={(e) => setWidth(e.target.value)}
                        placeholder="0"
                        className="pr-8"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">cm</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 text-center">Szerokość</p>
                  </div>
                  <div>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={length}
                        onChange={(e) => setLength(e.target.value)}
                        placeholder="0"
                        className="pr-8"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">cm</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 text-center">Długość</p>
                  </div>
                </div>
              </div>

              {/* Zdjęcia */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Image className="w-4 h-4" />
                  Zdjęcia (linki URL)
                </Label>
                <div className="space-y-2">
                  {imageUrls.map((url, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        value={url}
                        onChange={(e) => {
                          const updated = [...imageUrls]
                          updated[idx] = e.target.value
                          setImageUrls(updated)
                        }}
                        placeholder="https://example.com/photo.jpg"
                        className="flex-1"
                      />
                      {imageUrls.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setImageUrls(imageUrls.filter((_, i) => i !== idx))}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  {imageUrls.length < 16 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setImageUrls([...imageUrls, ''])}
                      className="gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Dodaj zdjęcie
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category">Kategoria</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Wybierz kategorię" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.category_id} value={String(cat.category_id)}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full h-12" disabled={saving}>
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent mr-2" />
                    Zapisuję...
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 mr-2" />
                    Dodaj do BaseLinker
                  </>
                )}
              </Button>
            </form>

            {lastAdded && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-sm">
                  Ostatnio dodany: <strong>{lastAdded}</strong>
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}
