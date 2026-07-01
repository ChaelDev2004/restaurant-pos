'use client'

import { Inter, Playfair_Display } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { Providers } from './providers'
import Link from 'next/link'
import { UserCog, Utensils, ShoppingBag, Home, User, LogOut, ChefHat, Menu, X, PanelLeftClose, PanelLeftOpen, Bell, ChevronDown, Search, Calendar, Clock, Users, LayoutDashboard } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useRouter, usePathname } from 'next/navigation'
import toast from 'react-hot-toast'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { AuthModal } from '@/components/auth/AuthModal'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })
const playfair = Playfair_Display({ 
  subsets: ['latin'],
  variable: '--font-playfair',
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  
  // Define routes where navbar should be hidden
  const hideNavbarRoutes = ['/', '/about', '/login', '/signup']
  const hideNavbar = hideNavbarRoutes.includes(pathname || '')
  
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const searchRef = useRef<HTMLDivElement>(null)

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  // Set mounted state on client
  useEffect(() => {
    setMounted(true)
  }, [])

  // Update time every second only on client
  useEffect(() => {
    if (!mounted) return
    
    setCurrentTime(new Date())
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [mounted])

  useEffect(() => {
    // Initial user check
    checkUser()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email)
        
        if (event === 'SIGNED_IN' && session) {
          // User signed in - fetch full profile
          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle()
          
          setUser(profile || session.user)
          toast.success('Welcome back!')
          setShowAuthModal(false)
          
          // Force a re-render of the sidebar by updating a state
          // This ensures the nav items update immediately
          setUser((prev: any) => ({ ...prev, _updated: Date.now() }))
          
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
          toast.success('Logged out successfully')
          // Redirect to home if on admin-only page
          if (pathname === '/users' || pathname === '/dashboard') {
            router.push('/')
          }
        } else if (event === 'USER_UPDATED') {
          // User profile updated - refresh user data
          if (session) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle()
            
            setUser(profile || session.user)
          }
        } else if (event === 'TOKEN_REFRESHED') {
          // Token refreshed - update user if needed
          if (session) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle()
            
            setUser(profile || session.user)
          }
        }
      }
    )

    // Handle scroll effect
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)

    // Close user menu on click outside
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false)
      }
      // Close search results on click outside
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      subscription.unsubscribe()
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        
        setUser(profile || user)
      }
    } catch (error) {
      console.error('Error checking user:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      router.push('/')
      toast.success('Logged out successfully')
    } catch (error) {
      console.error('Error logging out:', error)
      toast.error('Failed to logout')
    }
  }

  const handleAuthSuccess = (userData: any) => {
    setUser(userData)
    setShowAuthModal(false)
    toast.success('Welcome!')
    // Force sidebar update
    setUser((prev: any) => ({ ...prev, _updated: Date.now() }))
  }

  // Search function
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      setShowSearchResults(false)
      return
    }

    try {
      // Search across different tables
      const [menuResults, orderResults, tableResults] = await Promise.all([
        // Search menu items
        supabase
          .from('menu_items')
          .select('id, name, description, price, category, image_url')
          .ilike('name', `%${query}%`)
          .limit(5),
        
        // Search orders
        supabase
          .from('orders')
          .select('id, order_type, status, total_amount, created_at')
          .ilike('id', `%${query}%`)
          .limit(5),
        
        // Search tables
        supabase
          .from('tables')
          .select('id, table_number, status, capacity')
          .eq('table_number', parseInt(query) || -1)
          .limit(5)
      ])

      const results = [
        ...(menuResults.data || []).map(item => ({ ...item, type: 'menu' })),
        ...(orderResults.data || []).map(item => ({ ...item, type: 'order' })),
        ...(tableResults.data || []).map(item => ({ ...item, type: 'table' }))
      ]

      setSearchResults(results)
      setShowSearchResults(results.length > 0)
    } catch (error) {
      console.error('Search error:', error)
      setSearchResults([])
      setShowSearchResults(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      performSearch(searchQuery)
    }
  }

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    if (value.length > 1) {
      performSearch(value)
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }

  const handleSearchResultClick = (result: any) => {
    setShowSearchResults(false)
    setSearchQuery('')
    if (result.type === 'menu') {
      router.push(`/menu?item=${result.id}`)
    } else if (result.type === 'order') {
      router.push(`/orders?order=${result.id}`)
    } else if (result.type === 'table') {
      router.push(`/dine-in?table=${result.id}`)
    }
  }

  // Format date and time - only on client
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  // Check if user has staff/kitchen/admin role
  const isStaff = user && (user.role === 'staff' || user.role === 'kitchen' || user.role === 'admin')
  const isKitchen = user && user.role === 'kitchen'
  const isCustomer = user && user.role === 'customer'

  // Don't show Kitchen and Cashier links to customers
  const showStaffLinks = isStaff || isKitchen

  // Check if user is admin
  const isAdmin = user?.role === 'admin'

  // Nav items with admin-specific visibility
  // For admins: Show only Dashboard, User Management, Kitchen, Cashier
  // For non-admins: Show Home, Dine-In, Order
  const navItems = [
    // Admin-only links (Dashboard and User Management)
    { 
      href: '/dashboard', 
      label: 'Dashboard', 
      icon: LayoutDashboard, 
      show: isAdmin, 
      activeBg: 'bg-purple-600', 
      inactiveBg: 'bg-purple-50', 
      inactiveText: 'text-purple-700', 
      inactiveHover: 'hover:bg-purple-100' 
    },
    { 
      href: '/users', 
      label: 'User Management', 
      icon: Users, 
      show: isAdmin, 
      activeBg: 'bg-indigo-600', 
      inactiveBg: 'bg-indigo-50', 
      inactiveText: 'text-indigo-700', 
      inactiveHover: 'hover:bg-indigo-100' 
    },
    // Staff links (Kitchen and Cashier)
    { 
      href: '/kitchen', 
      label: 'Kitchen', 
      icon: ChefHat, 
      show: showStaffLinks, 
      activeBg: 'bg-orange-600', 
      inactiveBg: 'bg-orange-50', 
      inactiveText: 'text-orange-700', 
      inactiveHover: 'hover:bg-orange-100' 
    },
    { 
      href: '/cashier', 
      label: 'Cashier', 
      icon: UserCog, 
      show: user?.role === 'staff' || user?.role === 'admin', 
      activeBg: 'bg-green-600', 
      inactiveBg: 'bg-green-50', 
      inactiveText: 'text-green-700', 
      inactiveHover: 'hover:bg-green-100' 
    },
    // Customer/Public links (Home, Dine-In, Order) - hidden for admins
    { 
      href: '/', 
      label: 'Home', 
      icon: Home, 
      show: !isAdmin 
    },
    { 
      href: '/dine-in', 
      label: 'Dine-In', 
      icon: Utensils, 
      show: !isAdmin 
    },
    { 
      href: '/online-order', 
      label: 'Order', 
      icon: ShoppingBag, 
      show: !isAdmin 
    },
  ]

  // Force a re-render when user changes to update nav items
  useEffect(() => {
    // This effect will trigger when user state changes
    // The navItems will be recalculated based on the new user
  }, [user])

  return (
    <html lang="en">
      <body className={`${inter.className} ${playfair.variable}`}>
        <Providers>
          {!hideNavbar && (
            <div className="flex min-h-screen bg-gray-50 dark:bg-neutral-950">
              {/* ── Desktop Sidebar ── */}
              <aside
                className={`hidden md:flex flex-col bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-gray-800 sticky top-0 h-screen shrink-0 transition-all duration-200 ${
                  sidebarOpen ? 'w-60' : 'w-16'
                }`}
              >
                <div className={`flex items-center gap-2 px-4 py-4 border-b border-gray-200 dark:border-gray-800 ${sidebarOpen ? 'justify-between' : 'justify-center'}`}>
                  {sidebarOpen && (
                    <Link href="/" className="flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-white hover:text-gray-600 dark:hover:text-gray-300 transition-colors truncate">
                      <img
                        src="https://cdn.corenexis.com/f/qRPm0OnXnzX.png"
                        alt="Blanc Blanc Cafe"
                        className="object-contain"
                        style={{ width: '32px', height: '32px' }}
                      />
                      <div className="flex flex-col leading-tight">
                        <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-playfair)' }}>
                          Blanc Blanc
                        </span>
                        <span className="text-[8px] text-gray-500 dark:text-gray-400 tracking-widest uppercase font-medium">
                          Cafe
                        </span>
                      </div>
                    </Link>
                  )}
                  <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors shrink-0"
                    title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                  >
                    {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
                  </button>
                </div>

                <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
                  {navItems.filter(item => item.show).map((item) => {
                    const Icon = item.icon
                    const active = pathname === item.href
                    const customColors = item.activeBg
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={!sidebarOpen ? item.label : undefined}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm ${
                          customColors
                            ? active
                              ? `${item.activeBg} text-white`
                              : `${item.inactiveBg} ${item.inactiveText} ${item.inactiveHover}`
                            : active
                              ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                        } ${sidebarOpen ? '' : 'justify-center'}`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {sidebarOpen && <span className="truncate">{item.label}</span>}
                      </Link>
                    )
                  })}
                </nav>

                {/* User Section pinned to bottom */}
                {!loading && (
                  <div className="border-t border-gray-200 dark:border-gray-800 px-2 py-3">
                    {user ? (
                      <div className={`flex items-center gap-2 ${sidebarOpen ? '' : 'flex-col'}`}>
                        <div className="flex items-center gap-2 flex-1 min-w-0 px-1">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          {sidebarOpen && (
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate text-gray-900 dark:text-white">
                                {user.name || user.email?.split('@')[0]}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 truncate capitalize">
                                {user.role || 'customer'}
                              </p>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={handleLogout}
                          className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors shrink-0"
                          title="Logout"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setAuthMode('login')
                          setShowAuthModal(true)
                        }}
                        title={!sidebarOpen ? 'Login' : undefined}
                        className={`flex items-center gap-2 px-3 py-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors text-sm ${sidebarOpen ? '' : 'justify-center'}`}
                      >
                        <User className="w-4 h-4 shrink-0" />
                        {sidebarOpen && <span>Login</span>}
                      </button>
                    )}
                  </div>
                )}
              </aside>

              {/* ── Main Content Area ── */}
              <div className="flex-1 flex flex-col min-w-0">
                {/* ── Transparent Top Nav ── */}
                <header
                  className={`sticky top-0 z-40 transition-all duration-300 ${
                    isScrolled
                      ? 'bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md shadow-sm border-b border-gray-200/50 dark:border-gray-800/50'
                      : 'bg-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between px-4 py-2 gap-2">
                    {/* Left - Mobile menu + Logo + Date/Time */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <button
                        onClick={() => setMobileSidebarOpen(true)}
                        className="md:hidden p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                      >
                        <Menu className="w-5 h-5" />
                      </button>
                      <Link href="/" className="md:hidden flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-white">
                        <img
                          src="https://cdn.corenexis.com/f/qRPm0OnXnzX.png"
                          alt="Blanc Blanc Cafe"
                          className="object-contain"
                          style={{ width: '28px', height: '28px' }}
                        />
                      </Link>
                      
                      {/* Date and Time - Left Side - Only render on client */}
                      <div className="hidden sm:flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          <span className="font-medium">
                            {mounted && currentTime ? formatDate(currentTime) : 'Loading...'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          <span className="font-mono font-medium">
                            {mounted && currentTime ? formatTime(currentTime) : '--:--:--'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Center - Search Bar */}
                    <div className="flex-1 max-w-md mx-2 hidden md:block" ref={searchRef}>
                      <form onSubmit={handleSearch} className="relative">
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={handleSearchInputChange}
                          onFocus={() => {
                            setIsSearchFocused(true)
                            if (searchResults.length > 0) {
                              setShowSearchResults(true)
                            }
                          }}
                          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                          placeholder="Search orders, menu items, customers..."
                          className={`w-full px-4 py-1.5 pl-9 text-sm bg-white/50 dark:bg-neutral-800/50 backdrop-blur-sm border rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 ${
                            isSearchFocused
                              ? 'border-orange-400 dark:border-orange-500 ring-orange-400/20 dark:ring-orange-500/20 bg-white dark:bg-neutral-800'
                              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        />
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('')
                              setSearchResults([])
                              setShowSearchResults(false)
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        
                        {/* Search Results Dropdown */}
                        {showSearchResults && searchResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 max-h-80 overflow-y-auto z-[999]">
                            {searchResults.map((result, index) => (
                              <button
                                key={`${result.type}-${result.id || index}`}
                                onClick={() => handleSearchResultClick(result)}
                                className="w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-0"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400 capitalize">
                                    {result.type}
                                  </span>
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                                      {result.name || result.table_number || `Order #${result.id?.slice(0, 8)}`}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      {result.description || result.category || result.status || 'Table'}
                                    </p>
                                  </div>
                                  {result.price && (
                                    <span className="text-sm font-medium text-orange-500">
                                      ₱{result.price}
                                    </span>
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        
                        {showSearchResults && searchResults.length === 0 && searchQuery.length > 1 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 text-center z-[999]">
                            <p className="text-sm text-gray-500 dark:text-gray-400">No results found for "{searchQuery}"</p>
                          </div>
                        )}
                      </form>
                    </div>

                    {/* Right - Notifications + User Menu */}
                    <div className="flex items-center gap-2">
                      {/* Notification Bell */}
                      {user && (isCustomer || isStaff || isKitchen) && (
                        <div className="relative z-[999]">
                          <NotificationBell userId={user.id} />
                        </div>
                      )}

                      {/* User Menu - Desktop */}
                      {!loading && user && (
                        <div className="relative z-[999]" ref={userMenuRef}>
                          <button
                            onClick={() => setShowUserMenu(!showUserMenu)}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          >
                            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                              <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            </div>
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden sm:block">
                              {user.name || user.email?.split('@')[0]}
                            </span>
                            <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                          </button>

                          {/* Dropdown Menu */}
                          {showUserMenu && (
                            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-neutral-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 py-1 z-[999]">
                              <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-800">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {user.name || user.email?.split('@')[0]}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                  {user.role || 'customer'}
                                </p>
                              </div>
                              <button
                                onClick={() => {
                                  setShowUserMenu(false)
                                  handleLogout()
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                              >
                                <LogOut className="w-4 h-4" />
                                Logout
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Login Button - When not logged in */}
                      {!loading && !user && (
                        <button
                          onClick={() => {
                            setAuthMode('login')
                            setShowAuthModal(true)
                          }}
                          className="px-4 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors"
                        >
                          Login
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mobile Search Bar - Below main nav on mobile */}
                  <div className="md:hidden px-4 pb-2">
                    <form onSubmit={handleSearch} className="relative">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={handleSearchInputChange}
                        onFocus={() => {
                          if (searchResults.length > 0) {
                            setShowSearchResults(true)
                          }
                        }}
                        placeholder="Search..."
                        className="w-full px-4 py-1.5 pl-9 text-sm bg-white/50 dark:bg-neutral-800/50 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400/20 dark:focus:ring-orange-500/20 focus:border-orange-400 dark:focus:border-orange-500"
                      />
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('')
                            setSearchResults([])
                            setShowSearchResults(false)
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </form>
                  </div>

                  {/* Mobile Date/Time - Below search on mobile - Only render on client */}
                  <div className="md:hidden px-4 pb-2 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {mounted && currentTime ? formatDate(currentTime) : 'Loading...'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="font-mono">
                        {mounted && currentTime ? formatTime(currentTime) : '--:--:--'}
                      </span>
                    </div>
                  </div>
                </header>

                {/* Mobile drawer overlay */}
                {mobileSidebarOpen && (
                  <div className="md:hidden fixed inset-0 z-[999] flex">
                    <div
                      className="absolute inset-0 bg-black/40"
                      onClick={() => setMobileSidebarOpen(false)}
                    />
                    <div className="relative w-64 bg-white dark:bg-neutral-900 h-full flex flex-col shadow-xl">
                      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-800">
                        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-white">
                          <img
                            src="https://cdn.corenexis.com/f/qRPm0OnXnzX.png"
                            alt="Blanc Blanc Cafe"
                            className="object-contain"
                            style={{ width: '28px', height: '28px' }}
                          />
                          <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-playfair)' }}>
                            Blanc Blanc
                          </span>
                        </Link>
                        <button
                          onClick={() => setMobileSidebarOpen(false)}
                          className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
                        {navItems.filter(item => item.show).map((item) => {
                          const Icon = item.icon
                          const active = pathname === item.href
                          const customColors = item.activeBg
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileSidebarOpen(false)}
                              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm ${
                                customColors
                                  ? active
                                    ? `${item.activeBg} text-white`
                                    : `${item.inactiveBg} ${item.inactiveText} ${item.inactiveHover}`
                                  : active
                                    ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                              }`}
                            >
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{item.label}</span>
                            </Link>
                          )
                        })}
                      </nav>

                      {!loading && (
                        <div className="border-t border-gray-200 dark:border-gray-800 px-3 py-3">
                          {user ? (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center shrink-0">
                                <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium truncate text-gray-900 dark:text-white">
                                  {user.name || user.email?.split('@')[0]}
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 truncate capitalize">
                                  {user.role || 'customer'}
                                </p>
                              </div>
                              <button
                                onClick={() => {
                                  setMobileSidebarOpen(false)
                                  handleLogout()
                                }}
                                className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors shrink-0"
                                title="Logout"
                              >
                                <LogOut className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setMobileSidebarOpen(false)
                                setAuthMode('login')
                                setShowAuthModal(true)
                              }}
                              className="flex items-center gap-2 px-3 py-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors text-sm"
                            >
                              <User className="w-4 h-4" />
                              <span>Login</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Page content */}
                <main className="flex-1">
                  {children}
                </main>
              </div>
            </div>
          )}

          {/* Render children directly when navbar/sidebar is hidden (e.g. landing, login) */}
          {hideNavbar && children}

          {/* Auth Modal */}
          {showAuthModal && (
            <AuthModal
              onClose={() => setShowAuthModal(false)}
              onSuccess={handleAuthSuccess}
              initialMode={authMode}
            />
          )}
          
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 5000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 5000,
                style: {
                  background: '#22c55e',
                  color: '#fff',
                },
              },
              error: {
                duration: 5000,
                style: {
                  background: '#ef4444',
                  color: '#fff',
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}