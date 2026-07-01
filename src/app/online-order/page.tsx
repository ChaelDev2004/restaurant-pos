'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { MenuGrid } from '@/components/menu/MenuGrid'
import { Cart } from '@/components/cart/Cart'
import { AuthModal } from '@/components/auth/AuthModal'
import { ArrowLeft, ShoppingCart, User, LogIn, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { getOrCreateUserProfile } from '@/lib/user'

export default function OnlineOrderPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [showCart, setShowCart] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    // Load cart from session storage
    const savedCart = sessionStorage.getItem('cart')
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart))
      } catch (error) {
        console.error('Error loading cart:', error)
      }
    }
    
    // Check if user is logged in
    checkUser()

    // Handle scroll effect for transparent header
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const userWithProfile = await getOrCreateUserProfile(user)
        setUser(userWithProfile)
      }
    } catch (error) {
      console.error('Error checking user:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAuthSuccess = (userData: any) => {
    setUser(userData)
    setShowAuth(false)
    toast.success('Welcome! You can now place orders.')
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
    if (!user) {
      setAuthMode('login')
      setShowAuth(true)
      return
    }
    if (cartItems.length === 0) {
      toast.error('Your cart is empty')
      return
    }
    // Save current cart to session for checkout
    sessionStorage.setItem('cart', JSON.stringify(cartItems))
    router.push('/checkout?type=online')
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      toast.success('Logged out successfully')
    } catch (error) {
      console.error('Error logging out:', error)
      toast.error('Failed to logout')
    }
  }

  const totalItems = cartItems.reduce((sum, i) => sum + i.quantity, 0)
  const totalPrice = cartItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)

  // Helper function for formatting price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(price)
  }

  // Check if user is cashier or customer
  const isCashier = user?.role === 'cashier' || user?.role === 'staff'
  const isCustomer = user?.role === 'customer'

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 dark:border-orange-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950">
      {/* Transparent Header */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md shadow-sm border-b border-gray-200/50 dark:border-gray-800/50'
            : 'bg-transparent'
        }`}
      >
        <div className="container mx-auto px-4 py-4">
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
              {/* User Section - Hide for cashier and customer */}
              {!isCashier && !isCustomer && (
                <>
                  {user ? (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className={`text-sm font-medium hidden sm:block ${
                          isScrolled 
                            ? 'text-gray-700 dark:text-gray-300' 
                            : 'text-gray-800 dark:text-white'
                        }`}>
                          {user.name || user.email?.split('@')[0]}
                        </span>
                      </div>
                      <button
                        onClick={handleLogout}
                        className={`text-xs transition-colors ${
                          isScrolled
                            ? 'text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400'
                            : 'text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400'
                        }`}
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAuthMode('login')
                          setShowAuth(true)
                        }}
                        className={`${
                          isScrolled
                            ? 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                            : 'border-white/30 text-white hover:bg-white/10 backdrop-blur-sm'
                        }`}
                      >
                        <LogIn className="w-4 h-4 mr-1" />
                        Login
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setAuthMode('register')
                          setShowAuth(true)
                        }}
                        className={`${
                          isScrolled
                            ? 'bg-orange-500 hover:bg-orange-600 text-white'
                            : 'bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30'
                        }`}
                      >
                        <UserPlus className="w-4 h-4 mr-1" />
                        Sign Up
                      </Button>
                    </div>
                  )}
                </>
              )}

              {/* Cart Button - Fill black for cashier and customer */}
              <Button
                variant="outline"
                className={`relative ${
                  isScrolled
                    ? (isCashier || isCustomer)
                      ? 'bg-black text-white hover:bg-gray-800 border-black dark:bg-white dark:text-black dark:hover:bg-gray-200 dark:border-white'
                      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    : (isCashier || isCustomer)
                      ? 'bg-black text-white hover:bg-gray-800 border-black'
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
        {/* Hero Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Online Order</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {isCashier 
              ? 'Processing customer orders' 
              : isCustomer
                ? 'Browse our menu and place your order'
                : user 
                  ? `Welcome back, ${user.name || user.email?.split('@')[0]}!` 
                  : 'Please login to place your order'}
          </p>
          {!user && !isCashier && !isCustomer && (
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                🔑 Login or Sign up to save your order history and track deliveries
              </p>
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
                className={`${
                  (isCashier || isCustomer)
                    ? 'bg-black text-white hover:bg-gray-800 border-black dark:bg-white dark:text-black dark:hover:bg-gray-200 dark:border-white'
                    : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                View Cart ({totalItems} items • {formatPrice(totalPrice)})
              </Button>
            )}
          </div>
          <MenuGrid onAddToCart={addToCart} />
        </div>
      </div>

      {/* Auth Modal */}
      {showAuth && (
        <AuthModal 
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
          initialMode={authMode}
        />
      )}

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