'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { TableSelector } from '@/components/dine-in/TableSelector'
import type { Table } from '@/components/dine-in/TableSelector'
import { MenuGrid } from '@/components/menu/MenuGrid'
import { Cart } from '@/components/cart/Cart'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ShoppingCart, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

export default function DineInPage() {
  const router = useRouter()
  const [tables, setTables] = useState<Table[]>([])
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [showCart, setShowCart] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  
  // Refs to prevent infinite loops
  const isMounted = useRef(true)
  const isUpdating = useRef(false)

  useEffect(() => {
    isMounted.current = true
    fetchTables()
    
    // Subscribe to real-time table updates
    const subscription = supabase
      .channel('dine-in-tables')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tables',
        },
        () => {
          // Only fetch if not currently updating
          if (!isUpdating.current && isMounted.current) {
            fetchTables()
          }
        }
      )
      .subscribe()
  
    // Load cart from session storage
    const savedCart = sessionStorage.getItem('cart')
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart))
      } catch (error) {
        console.error('Error loading cart:', error)
      }
    }

    // Handle scroll effect for transparent header
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
  
    return () => {
      isMounted.current = false
      subscription.unsubscribe()
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const fetchTables = async () => {
    // Prevent concurrent updates
    if (isUpdating.current) return
    
    try {
      isUpdating.current = true
      setRefreshing(true)
      
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .order('table_number', { ascending: true })

      if (error) throw error
      
      if (isMounted.current) {
        setTables(data || [])
      }
    } catch (error) {
      console.error('Error fetching tables:', error)
      toast.error('Failed to load tables')
    } finally {
      isUpdating.current = false
      if (isMounted.current) {
        setRefreshing(false)
        setLoading(false)
      }
    }
  }

  const handleTableSelect = async (table: Table) => {
    if (table.status !== 'available') {
      const statusMessages = {
        occupied: 'This table is currently occupied',
        reserved: 'This table is reserved',
        cleaning: 'This table is being cleaned'
      }
      toast.error(statusMessages[table.status as keyof typeof statusMessages] || 'Table is not available')
      return
    }

    setSelectedTable(table)
    toast.success(`Table ${table.table_number} selected!`)
  }

  const addToCart = (item: any) => {
    const existingItem = cartItems.find(i => i.id === item.id)
    let newCart
    if (existingItem) {
      newCart = cartItems.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      )
    } else {
      newCart = [...cartItems, { ...item, quantity: 1 }]
    }
    setCartItems(newCart)
    sessionStorage.setItem('cart', JSON.stringify(newCart))
    toast.success(`${item.name} added to cart`)
  }

  const removeFromCart = (itemId: string) => {
    const newCart = cartItems.filter(i => i.id !== itemId)
    setCartItems(newCart)
    sessionStorage.setItem('cart', JSON.stringify(newCart))
    toast.success('Item removed from cart')
  }

  const updateQuantity = (itemId: string, quantity: number) => {
    let newCart
    if (quantity === 0) {
      newCart = cartItems.filter(i => i.id !== itemId)
    } else {
      newCart = cartItems.map(i => 
        i.id === itemId ? { ...i, quantity } : i
      )
    }
    setCartItems(newCart)
    sessionStorage.setItem('cart', JSON.stringify(newCart))
  }

  const clearCart = () => {
    setCartItems([])
    sessionStorage.removeItem('cart')
    toast.success('Cart cleared')
  }

  const handleCheckout = () => {
    if (!selectedTable) {
      toast.error('Please select a table first')
      return
    }
    if (cartItems.length === 0) {
      toast.error('Your cart is empty')
      return
    }
    // Save selected table to session for checkout
    sessionStorage.setItem('selectedTable', JSON.stringify(selectedTable))
    router.push(`/checkout?type=dine_in&table=${selectedTable.id}`)
  }

  const handleRefresh = () => {
    if (!isUpdating.current) {
      fetchTables()
    }
  }

  const totalItems = cartItems.reduce((sum, i) => sum + i.quantity, 0)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading tables...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      {/* Transparent Header - Background only when scrolled */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md shadow-sm border-b border-gray-200/50 dark:border-gray-800/50'
            : 'bg-transparent'
        }`}
      >
        <div className="container mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => {
                if (cartItems.length > 0) {
                  if (confirm('You have items in your cart. Are you sure you want to leave?')) {
                    router.push('/')
                  }
                } else {
                  router.push('/')
                }
              }}
              className={`flex items-center gap-2 transition-colors ${
                isScrolled 
                  ? 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white' 
                  : 'text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            
            <div className="flex items-center gap-4">
              {selectedTable && (
                <span className={`text-sm font-medium transition-colors ${
                  isScrolled
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-green-700 dark:text-green-300'
                }`}>
                  Table {selectedTable.table_number}
                </span>
              )}
              
              {/* Cart Button */}
              <Button
                variant="outline"
                className={`relative transition-colors ${
                  isScrolled
                    ? 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    : 'border-white/30 text-white hover:bg-white/10 backdrop-blur-sm'
                }`}
                onClick={() => setShowCart(true)}
              >
                <ShoppingCart className="w-5 h-5" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Table Selection */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Select Your Table</h2>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Table Legend */}
          <div className="flex flex-wrap gap-4 mb-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span className="text-gray-700 dark:text-gray-300">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span className="text-gray-700 dark:text-gray-300">Occupied</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
              <span className="text-gray-700 dark:text-gray-300">Reserved</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
              <span className="text-gray-700 dark:text-gray-300">Cleaning</span>
            </div>
          </div>

          {tables.length === 0 ? (
            <div className="text-center py-8 bg-white dark:bg-neutral-900 rounded-lg shadow border border-gray-200 dark:border-gray-800">
              <p className="text-gray-500 dark:text-gray-400">No tables available</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {tables.map((table) => (
                <TableSelector
                  key={table.id}
                  table={table}
                  selected={selectedTable?.id === table.id}
                  onSelect={handleTableSelect}
                />
              ))}
            </div>
          )}
        </div>

        {/* Menu */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Our Menu</h2>
            {cartItems.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCart(true)}
                className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                View Cart ({totalItems} items)
              </Button>
            )}
          </div>
          <MenuGrid onAddToCart={addToCart} />
        </div>
      </div>

      {/* Cart Sidebar */}
      {showCart && (
        <Cart
          items={cartItems}
          onClose={() => setShowCart(false)}
          onUpdateQuantity={updateQuantity}
          onRemove={removeFromCart}
          onCheckout={handleCheckout}
          onClear={clearCart}
        />
      )}
    </div>
  )
}