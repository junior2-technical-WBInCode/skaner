import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Barcode, Camera, X, Crosshair } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { Html5Qrcode } from 'html5-qrcode'

interface BarcodeScannerProps {
  onScan: (barcode: string) => void
  disabled?: boolean
  forceStopCamera?: boolean
}

export function BarcodeScanner({ onScan, disabled, forceStopCamera }: BarcodeScannerProps) {
  const [barcode, setBarcode] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string>('')
  const [detectedCode, setDetectedCode] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scannerDivRef = useRef<HTMLDivElement>(null)
  const isStoppingRef = useRef(false)
  const pausedRef = useRef(false)

  // Force stop camera when dialog opens
  useEffect(() => {
    if (forceStopCamera && isCameraActive) {
      stopCamera()
    }
  }, [forceStopCamera])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      stopCamera()
    }
  }, [])

  const stopCamera = async () => {
    if (isStoppingRef.current) return
    isStoppingRef.current = true
    
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop()
        scannerRef.current.clear()
      } catch (err) {
        console.error('Error stopping camera:', err)
      }
      scannerRef.current = null
    }
    setIsCameraActive(false)
    setCameraError('')
    setDetectedCode(null)
    pausedRef.current = false
    isStoppingRef.current = false
  }

  const startCamera = async () => {
    setCameraError('')
    setIsCameraActive(true)
    setDetectedCode(null)
    pausedRef.current = false
    
    await new Promise(resolve => setTimeout(resolve, 100))
    
    try {
      const readerElement = document.getElementById('barcode-reader')
      if (!readerElement) {
        throw new Error('Element skanera nie istnieje')
      }

      if (scannerRef.current) {
        try {
          await scannerRef.current.stop()
          scannerRef.current.clear()
        } catch (e) {
          console.log('Czyszczenie starego skanera')
        }
      }

      const scanner = new Html5Qrcode('barcode-reader')
      scannerRef.current = scanner

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        formatsToSupport: [
          0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16
        ]
      }

      // Kamera działa w trybie podglądu - wykryte kody są zapamiętywane
      // ale NIE wysyłane automatycznie. Użytkownik musi kliknąć przycisk.
      await scanner.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          // Tylko zapamiętaj wykryty kod, nie wysyłaj
          if (!pausedRef.current) {
            setDetectedCode(decodedText)
          }
        },
        undefined
      )

    } catch (err: any) {
      console.error('Camera error:', err)
      const errorMessage = err?.message || ''
      
      if (errorMessage.includes('Permission') || errorMessage.includes('NotAllowedError')) {
        setCameraError('Brak dostępu do kamery. Zezwól na dostęp w ustawieniach przeglądarki.')
      } else if (errorMessage.includes('NotFoundError') || errorMessage.includes('NotReadableError')) {
        setCameraError('Nie znaleziono kamery lub jest używana przez inną aplikację.')
      } else {
        setCameraError('Nie można uruchomić kamery. Sprawdź uprawnienia i spróbuj ponownie.')
      }
      
      setIsCameraActive(false)
      scannerRef.current = null
    }
  }

  // Przycisk "Skanuj" - zatwierdza wykryty kod
  const handleCapture = async () => {
    if (detectedCode) {
      setIsCapturing(true)
      pausedRef.current = true
      const code = detectedCode
      await stopCamera()
      onScan(code)
      setIsCapturing(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setBarcode(value)
    setIsScanning(true)

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = setTimeout(() => {
      setIsScanning(false)
    }, 300)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && barcode.trim()) {
      e.preventDefault()
      setIsScanning(true)
      
      setTimeout(() => {
        onScan(barcode.trim())
        setBarcode('')
        setIsScanning(false)
      }, 200)
    }
  }

  return (
    <div className="relative">
      <Label htmlFor="barcode-input" className="text-base font-medium">
        Skanuj Kod Kreskowy
      </Label>
      
      <div className="space-y-3 mt-2">
        <Button
          onClick={isCameraActive ? stopCamera : startCamera}
          disabled={disabled}
          variant={isCameraActive ? "destructive" : "default"}
          className="w-full h-12"
        >
          {isCameraActive ? (
            <>
              <X className="w-5 h-5 mr-2" />
              Zamknij Kamerę
            </>
          ) : (
            <>
              <Camera className="w-5 h-5 mr-2" />
              Skanuj Aparatem
            </>
          )}
        </Button>

        <AnimatePresence>
          {isCameraActive && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div 
                id="barcode-reader" 
                ref={scannerDivRef}
                className="rounded-lg overflow-hidden border-2 border-accent"
              />
              
              {/* Info o wykrytym kodzie + przycisk skanowania */}
              <div className="mt-3 space-y-2">
                {detectedCode ? (
                  <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <p className="text-sm text-center">
                      Wykryty kod: <span className="font-mono font-bold">{detectedCode}</span>
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-center text-muted-foreground">
                      Skieruj kamerę na kod kreskowy...
                    </p>
                  </div>
                )}
                
                <Button
                  onClick={handleCapture}
                  disabled={!detectedCode || isCapturing}
                  className="w-full h-14 text-lg gap-2"
                  variant={detectedCode ? "default" : "secondary"}
                >
                  {isCapturing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border border-white border-t-transparent" />
                      Przetwarzam...
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-6 h-6" weight="bold" />
                      {detectedCode ? 'Zatwierdź skan' : 'Czekam na kod...'}
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {cameraError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg"
          >
            <p className="text-sm text-destructive font-medium mb-1">
              Problem z kamerą
            </p>
            <p className="text-xs text-destructive/80">
              {cameraError}
            </p>
          </motion.div>
        )}

        <div className="relative">
          <span className="text-sm text-muted-foreground block text-center mb-2">
            lub wpisz ręcznie
          </span>
          <motion.div
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10"
            animate={isScanning ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.3 }}
          >
            <Barcode className={`w-5 h-5 ${isScanning ? 'text-accent' : 'text-muted-foreground'}`} />
          </motion.div>
          <Input
            ref={inputRef}
            id="barcode-input"
            type="text"
            value={barcode}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={disabled || isCameraActive}
            placeholder="Wpisz kod i naciśnij Enter..."
            className="pl-11 h-12 text-base"
            autoComplete="off"
          />
        </div>
      </div>
    </div>
  )
}
