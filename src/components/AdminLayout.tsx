import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { 
  Package, 
  Barcode, 
  ListBullets, 
  Gear, 
  List,
  CaretLeft,
  CaretRight,
  MagnifyingGlass,
  Plus,
  ClipboardText,
} from '@phosphor-icons/react'
import { useIsMobile } from '@/hooks/use-mobile'
import { InventorySession } from '@/lib/types'
import { Badge } from '@/components/ui/badge'

export type PageType = 'scan' | 'add' | 'inventory' | 'products' | 'settings'

interface AdminLayoutProps {
  children: React.ReactNode
  currentPage: PageType
  onPageChange: (page: PageType) => void
  inventorySession?: InventorySession | null
}

interface NavItem {
  id: PageType
  label: string
  icon: React.ReactNode
  description: string
}

const navItems: NavItem[] = [
  { 
    id: 'scan', 
    label: 'Skanuj', 
    icon: <MagnifyingGlass className="w-5 h-5" />,
    description: 'Skanuj kod i sprawdź produkt'
  },
  { 
    id: 'add', 
    label: 'Dodaj Produkt', 
    icon: <Plus className="w-5 h-5" />,
    description: 'Dodaj produkt do katalogu BL'
  },
  { 
    id: 'inventory', 
    label: 'Inwentaryzacja', 
    icon: <ClipboardText className="w-5 h-5" />,
    description: 'Skanuj i licz produkty'
  },
  { 
    id: 'products', 
    label: 'Produkty', 
    icon: <Package className="w-5 h-5" />,
    description: 'Lista produktów z katalogu'
  },
  { 
    id: 'settings', 
    label: 'Ustawienia', 
    icon: <Gear className="w-5 h-5" />,
    description: 'Konfiguracja katalogu'
  },
]

function SidebarContent({ 
  currentPage, 
  onPageChange, 
  collapsed = false,
  onCollapse,
  inventorySession,
}: { 
  currentPage: PageType
  onPageChange: (page: PageType) => void
  collapsed?: boolean
  onCollapse?: () => void
  inventorySession?: InventorySession | null
}) {
  return (
    <div className="flex flex-col h-full">
      <div className={cn(
        "flex items-center gap-3 px-4 py-5 border-b border-border",
        collapsed && "justify-center px-2"
      )}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
          <Barcode className="w-5 h-5 text-white" weight="bold" />
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg truncate">Inwentaryzacja</h1>
            <p className="text-xs text-muted-foreground truncate">BaseLinker</p>
          </div>
        )}
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {navItems.map((item) => (
            <Button
              key={item.id}
              variant={currentPage === item.id ? 'secondary' : 'ghost'}
              className={cn(
                "w-full justify-start gap-3 h-12",
                currentPage === item.id && "bg-primary/10 text-primary hover:bg-primary/15",
                collapsed && "justify-center px-2"
              )}
              onClick={() => onPageChange(item.id)}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && (
                <div className="flex flex-col items-start flex-1">
                  <span className="font-medium">{item.label}</span>
                </div>
              )}
              {!collapsed && item.id === 'inventory' && inventorySession?.status === 'in-progress' && (
                <Badge variant="destructive" className="ml-auto text-xs">
                  {inventorySession.items.length}
                </Badge>
              )}
            </Button>
          ))}
        </nav>
      </ScrollArea>

      <div className="mt-auto border-t border-border p-3 space-y-2">
        {onCollapse && !collapsed && (
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 h-10 text-muted-foreground"
            onClick={onCollapse}
          >
            <CaretLeft className="w-5 h-5" />
            Zwiń menu
          </Button>
        )}
        {onCollapse && collapsed && (
          <Button
            variant="ghost"
            className="w-full justify-center px-2 h-10 text-muted-foreground"
            onClick={onCollapse}
            title="Rozwiń menu"
          >
            <CaretRight className="w-5 h-5" />
          </Button>
        )}
      </div>
    </div>
  )
}

export function AdminLayout({ children, currentPage, onPageChange, inventorySession }: AdminLayoutProps) {
  const isMobile = useIsMobile()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handlePageChange = (page: PageType) => {
    onPageChange(page)
    setMobileOpen(false)
  }

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex h-14 items-center px-4">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-2">
                  <List className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SidebarContent 
                  currentPage={currentPage} 
                  onPageChange={handlePageChange}
                  inventorySession={inventorySession}
                />
              </SheetContent>
            </Sheet>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Barcode className="w-4 h-4 text-white" weight="bold" />
              </div>
              <span className="font-semibold">Inwentaryzacja BL</span>
            </div>
          </div>
        </header>

        <main className="p-4">
          {children}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex">
      <aside className={cn(
        "sticky top-0 h-screen border-r border-border bg-card transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}>
        <SidebarContent 
          currentPage={currentPage} 
          onPageChange={onPageChange}
          collapsed={collapsed}
          onCollapse={() => setCollapsed(!collapsed)}
          inventorySession={inventorySession}
        />
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="container mx-auto px-6 py-6 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  )
}
