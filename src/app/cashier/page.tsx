'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatPrice } from '@/lib/utils'
import { TableManagement } from '@/components/dine-in/TableManagement'
import { MenuManagement } from '@/components/admin/MenuManagement'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import OrderLine from '@/components/pos/OrderLine'
import { 
  ArrowLeft, 
  Search, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle,
  CreditCard,
  Wallet,
  Smartphone,
  Utensils,
  Package,
  Truck,
  DollarSign,
  LayoutGrid,
  ListOrdered,
  Plus,
  Minus,
  ShoppingCart,
  User,
  UserPlus,
  Menu,
  BarChart3,
  Sun,
  Moon,
  LayoutDashboard,
  ChefHat,
  UserCog,
  Home
} from 'lucide-react'
import toast from 'react-hot-toast'

interface OrderItem {
  quantity: number
  price: number
  menu_items: {
    name: string
  }
}

interface Order {
  id: string
  user_id: string
  table_id: string | null
  order_type: 'dine_in' | 'pickup' | 'delivery'
  status: string
  total_amount: number
  payment_method: string | null
  payment_status: string
  created_at: string
  tables?: { table_number: number } | null
  users?: { name: string } | null
  order_items?: OrderItem[]
}

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  category: string
  image_url?: string
  is_available: boolean
}

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  category?: string
}

export default function CashierPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'ready' | 'completed'>('all')
  const [activeTab, setActiveTab] = useState<'orders' | 'tables' | 'pos' | 'menu' | 'dashboard'>('orders')
  const [user, setUser] = useState<any>(null)
  const [isAuthorized, setIsAuthorized] = useState(false)

  // Theme state — persisted to localStorage, defaults to dark
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  useEffect(() => {
    const stored = window.localStorage.getItem('pos-theme')
    if (stored === 'light' || stored === 'dark') {
      setTheme(stored)
    }
  }, [])

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark'
      window.localStorage.setItem('pos-theme', next)
      return next
    })
  }

  const isDark = theme === 'dark'
  
  // POS State
  const [cart, setCart] = useState<CartItem[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [categories, setCategories] = useState<string[]>([])
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [tables, setTables] = useState<any[]>([])
  const [peopleCount, setPeopleCount] = useState<number>(2)
  const [orderNumber, setOrderNumber] = useState<string>('')
  const [showTableSelect, setShowTableSelect] = useState(false)
  const [customerName, setCustomerName] = useState<string>('')
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null)
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)

  // Refs
  const isMounted = useRef(true)
  const ordersChannelRef = useRef<any>(null)
  const tablesChannelRef = useRef<any>(null)

  // Kitchen user ID from your database
  const KITCHEN_USER_ID = '12345678-1234-1234-1234-123456789001'

  // Check user authorization - similar to your example
  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        
        // Check if user is admin, staff, or kitchen (allowed to access cashier)
        if (profile?.role !== 'admin' && profile?.role !== 'staff' && profile?.role !== 'kitchen') {
          router.push('/')
          toast.error('Access denied. Staff access only.')
          return
        }
        
        setUser(profile || user)
        setIsAuthorized(true)
        
        // Set default tab based on role
        if (profile?.role === 'admin') {
          setActiveTab('dashboard')
        } else {
          setActiveTab('pos')
        }
      } else {
        router.push('/')
        toast.error('Please login to access this page.')
      }
    } catch (error) {
      console.error('Error checking user:', error)
      router.push('/')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    isMounted.current = true
    
    // Check user authorization first
    checkUser()
    
    // Initial data fetch
    fetchOrders()
    fetchMenuItems()
    fetchTables()
    
    // Generate order number
    setOrderNumber(`FO${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`)

    // Subscribe to orders changes
    const ordersChannelName = `cashier-orders-${Date.now()}`
    ordersChannelRef.current = supabase
      .channel(ordersChannelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          if (isMounted.current) {
            fetchOrders()
          }
        }
      )
      .subscribe()

    // Subscribe to tables changes
    const tablesChannelName = `cashier-tables-${Date.now()}`
    tablesChannelRef.current = supabase
      .channel(tablesChannelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tables' },
        () => {
          if (isMounted.current) {
            fetchTables()
          }
        }
      )
      .subscribe()

    return () => {
      isMounted.current = false
      if (ordersChannelRef.current) {
        supabase.removeChannel(ordersChannelRef.current)
      }
      if (tablesChannelRef.current) {
        supabase.removeChannel(tablesChannelRef.current)
      }
    }
  }, [])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      console.log('🔍 Fetching orders...')
      
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          tables (table_number),
          users (name)
        `)
        .order('created_at', { ascending: false })
  
      if (ordersError) {
        console.error('❌ Orders error:', ordersError)
        toast.error(`Error: ${ordersError.message || 'Failed to fetch orders'}`)
        if (isMounted.current) {
          setOrders([])
        }
        setLoading(false)
        return
      }
  
      console.log('✅ Orders fetched:', ordersData?.length || 0)
  
      if (!ordersData || ordersData.length === 0) {
        console.log('No orders found')
        if (isMounted.current) {
          setOrders([])
        }
        setLoading(false)
        return
      }
  
      const ordersWithItems = await Promise.all(
        ordersData.map(async (order) => {
          const { data: items, error: itemsError } = await supabase
            .from('order_items')
            .select(`
              quantity,
              price,
              menu_items (
                name
              )
            `)
            .eq('order_id', order.id)
  
          if (itemsError) {
            console.error('❌ Items error for order', order.id, itemsError)
            return {
              ...order,
              order_items: []
            }
          }
  
          return {
            ...order,
            order_items: items || []
          }
        })
      )
  
      if (isMounted.current) {
        setOrders(ordersWithItems)
      }
    } catch (error) {
      console.error('❌ Error in fetchOrders:', error)
      toast.error('Failed to load orders')
      if (isMounted.current) {
        setOrders([])
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }

  const fetchMenuItems = async () => {
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('is_available', true)
        .order('category')

      if (error) throw error
      
      if (isMounted.current) {
        setMenuItems(data || [])
        const uniqueCategories = [...new Set(data?.map(item => item.category) || [])]
        setCategories(['all', ...uniqueCategories])
      }
    } catch (error) {
      console.error('Error fetching menu items:', error)
    }
  }

  const fetchTables = async () => {
    try {
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .order('table_number')

      if (error) throw error
      if (isMounted.current) {
        setTables(data || [])
      }
    } catch (error) {
      console.error('Error fetching tables:', error)
    }
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          status,
          payment_status: status === 'completed' ? 'paid' : 'pending'
        })
        .eq('id', orderId)

      if (error) throw error

      toast.success(`Order ${status}`)
      fetchOrders()
      setShowPaymentModal(false)
      setSelectedOrder(null)
    } catch (error) {
      console.error('Error updating order:', error)
      toast.error('Failed to update order')
    }
  }

  const handlePayment = async (orderId: string, paymentMethod: string) => {
    try {
      console.log('🔍 Starting payment process for order:', orderId)
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          payment_method: paymentMethod,
          payment_status: 'paid',
          status: 'confirmed'
        })
        .eq('id', orderId)

      if (error) throw error

      toast.success('Payment processed successfully! Order sent to kitchen.')
      fetchOrders()
      setShowPaymentModal(false)
      setSelectedOrder(null)
    } catch (error) {
      console.error('❌ Payment error:', error)
      toast.error('Failed to process payment')
    }
  }

  // POS Functions
  const addToCart = (item: MenuItem) => {
    const existingItem = cart.find(i => i.id === item.id)
    if (existingItem) {
      setCart(cart.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ))
    } else {
      setCart([...cart, { ...item, quantity: 1 }])
    }
    toast.success(`${item.name} added to order`)
  }

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity === 0) {
      setCart(cart.filter(i => i.id !== itemId))
    } else {
      setCart(cart.map(i => 
        i.id === itemId ? { ...i, quantity } : i
      ))
    }
  }

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(i => i.id !== itemId))
    toast.success('Item removed from order')
  }

  const clearCart = () => {
    if (cart.length > 0 && confirm('Clear all items from this order?')) {
      setCart([])
      setCustomerName('')
      setSelectedPaymentMethod(null)
      toast.success('Order cleared')
    }
  }

  const placeOrder = async (paymentMethod: string) => {
    if (cart.length === 0) {
      toast.error('Add items to the order first')
      return
    }

    if (!selectedTable) {
      toast.error('Please select a table')
      setShowTableSelect(true)
      return
    }

    // Generate a customer name if not provided
    const finalCustomerName = customerName.trim() || `Guest ${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`

    setIsPlacingOrder(true)

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

    try {
      // Try to find existing user by name
      let userId = KITCHEN_USER_ID
      
      if (customerName.trim()) {
        // Try to find existing user
        const { data: existingUser } = await supabase
          .from('users')
          .select('id, name, email')
          .ilike('name', customerName.trim())
          .maybeSingle()
        
        if (existingUser) {
          userId = existingUser.id
        } else {
          // Create a new user
          const email = `${customerName.trim().toLowerCase().replace(/\s/g, '.')}@guest.restaurant.com`
          const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert({
              email: email,
              name: customerName.trim(),
              role: 'customer'
            })
            .select()
            .single()
          
          if (!createError && newUser) {
            userId = newUser.id
          }
        }
      }

      // Create order
      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          user_id: userId,
          table_id: selectedTable,
          order_type: 'dine_in',
          status: 'pending',
          total_amount: total,
          payment_method: paymentMethod,
          payment_status: 'paid'
        })
        .select()
        .single()

      if (error) throw error

      // Create order items
      const orderItems = cart.map(item => ({
        order_id: order.id,
        menu_item_id: item.id,
        quantity: item.quantity,
        price: item.price
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      toast.success(`Order #${order.id.slice(0, 8)} placed successfully!`)
      
      // Reset POS state
      setCart([])
      setCustomerName('')
      setSelectedPaymentMethod(null)
      setSelectedTable(null)
      setOrderNumber(`FO${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`)
      
      // Update table status to occupied
      await supabase
        .from('tables')
        .update({ status: 'occupied' })
        .eq('id', selectedTable)
      
      fetchOrders()
      fetchTables()

    } catch (error) {
      console.error('Error placing order:', error)
      toast.error('Failed to place order')
    } finally {
      setIsPlacingOrder(false)
    }
  }

  // ── Get dashboard title and icon based on role ──
  const getDashboardConfig = () => {
    const role = user?.role || 'staff'
    const configs: Record<string, { title: string; icon: React.ReactNode }> = {
      admin: {
        title: 'Admin Dashboard',
        icon: <LayoutDashboard className="w-6 h-6" />
      },
      staff: {
        title: 'Staff Dashboard',
        icon: <UserCog className="w-6 h-6" />
      },
      cashier: {
        title: 'Cashier Dashboard',
        icon: <CreditCard className="w-6 h-6" />
      },
      kitchen: {
        title: 'Kitchen Dashboard',
        icon: <ChefHat className="w-6 h-6" />
      },
      customer: {
        title: 'Customer Dashboard',
        icon: <Home className="w-6 h-6" />
      }
    }
    return configs[role] || configs.staff
  }

  const dashboardConfig = getDashboardConfig()

  const getStatusColor = (status: string) => {
    if (isDark) {
      switch (status) {
        case 'pending':
          return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
        case 'confirmed':
          return 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
        case 'preparing':
          return 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
        case 'ready':
          return 'bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/20'
        case 'completed':
          return 'bg-white/5 text-white/50 border border-white/10'
        case 'cancelled':
          return 'bg-red-500/10 text-red-400 border border-red-500/20'
        default:
          return 'bg-white/5 text-white/50 border border-white/10'
      }
    }
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-700 border border-yellow-200'
      case 'confirmed':
        return 'bg-sky-50 text-sky-700 border border-sky-200'
      case 'preparing':
        return 'bg-purple-50 text-purple-700 border border-purple-200'
      case 'ready':
        return 'bg-lime-50 text-lime-700 border border-lime-300'
      case 'completed':
        return 'bg-gray-100 text-gray-600 border border-gray-200'
      case 'cancelled':
        return 'bg-red-50 text-red-700 border border-red-200'
      default:
        return 'bg-gray-100 text-gray-600 border border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    const readyColor = isDark ? 'text-[#CCFF00]' : 'text-lime-600'
    const completedColor = isDark ? 'text-white/50' : 'text-gray-500'
    const cancelledColor = isDark ? 'text-red-400' : 'text-red-600'
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'confirmed':
        return <CheckCircle className="w-4 h-4" />
      case 'ready':
        return <CheckCircle className={`w-4 h-4 ${readyColor}`} />
      case 'completed':
        return <CheckCircle className={`w-4 h-4 ${completedColor}`} />
      case 'cancelled':
        return <XCircle className={`w-4 h-4 ${cancelledColor}`} />
      default:
        return null
    }
  }

  const getOrderTypeIcon = (type: string) => {
    switch (type) {
      case 'dine_in':
        return <Utensils className="w-4 h-4" />
      case 'pickup':
        return <Package className="w-4 h-4" />
      case 'delivery':
        return <Truck className="w-4 h-4" />
      default:
        return null
    }
  }

  const getOrderTypeLabel = (type: string) => {
    switch (type) {
      case 'dine_in':
        return 'Dine-In'
      case 'pickup':
        return 'Pickup'
      case 'delivery':
        return 'Delivery'
      default:
        return type
    }
  }

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.users?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.tables?.table_number?.toString() || '').includes(searchTerm)
    
    const matchesFilter = filter === 'all' || order.status === filter
    return matchesSearch && matchesFilter
  })

  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed' || o.status === 'ready')
  const totalRevenue = orders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + o.total_amount, 0)

  const filteredMenuItems = selectedCategory === 'all'
    ? menuItems
    : menuItems.filter(item => item.category === selectedCategory)

  // ── Theme-derived class tokens ──
  const pageBg = isDark ? 'bg-[#0a0a0a]' : 'bg-[#F7F7F2]'
  const pageText = isDark ? 'text-white' : 'text-[#15150F]'
  const accent = isDark ? 'text-[#CCFF00]' : 'text-lime-600'
  const accentBg = isDark ? 'bg-[#CCFF00]' : 'bg-lime-500'
  const accentBgHover = isDark ? 'hover:bg-[#b8e600]' : 'hover:bg-lime-600'
  const accentText = isDark ? 'text-black' : 'text-white'
  const accentSoftBg = isDark ? 'bg-[#CCFF00]/10' : 'bg-lime-100'
  const accentSoftBorder = isDark ? 'border-[#CCFF00]/20' : 'border-lime-300'
  const headerBg = isDark ? 'bg-[#0a0a0a]' : 'bg-white'
  const borderColor = isDark ? 'border-white/10' : 'border-gray-200'
  const cardBg = isDark ? 'bg-white/[0.03]' : 'bg-white'
  const cardHoverBorder = isDark ? 'hover:border-[#CCFF00]/40' : 'hover:border-lime-400'
  const subtleText = isDark ? 'text-white/40' : 'text-gray-500'
  const dimText = isDark ? 'text-white/50' : 'text-gray-600'
  const fadeText = isDark ? 'text-white/30' : 'text-gray-400'
  const inactiveTabBg = isDark ? 'bg-white/5' : 'bg-gray-100'
  const inactiveTabText = isDark ? 'text-white/60' : 'text-gray-600'
  const inactiveTabHover = isDark ? 'hover:bg-white/10' : 'hover:bg-gray-200'
  const inputBg = isDark ? 'bg-white/[0.02]' : 'bg-white'
  const inputBorder = isDark ? 'border-white/15' : 'border-gray-300'
  const inputPlaceholder = isDark ? 'placeholder:text-white/30' : 'placeholder:text-gray-400'
  const modalBg = isDark ? 'bg-[#111111]' : 'bg-white'
  const modalOverlay = isDark ? 'bg-black/70' : 'bg-black/40'

  // Show loading state while checking user authorization
  if (loading || !isAuthorized) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${pageBg}`}>
        <div className="text-center">
          <div className={`animate-spin rounded-full h-12 w-12 border-b-2 mx-auto ${isDark ? 'border-[#CCFF00]' : 'border-lime-500'}`}></div>
          <p className={`mt-4 font-mono ${dimText}`}>{loading ? 'Loading...' : 'Checking authorization...'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen font-mono transition-colors duration-200 ${pageBg} ${pageText}`}>
      {/* Header with Dynamic Title */}
      <div className={`${headerBg} border-b ${borderColor} sticky top-0 z-40`}>
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => router.push('/')}
              className={`flex items-center gap-2 ${dimText} hover:${pageText} transition-colors`}
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            <div className="flex items-center gap-3">
              <div className={`${accent}`}>
                {dashboardConfig.icon}
              </div>
              <h1 className="text-2xl font-bold tracking-tight">{dashboardConfig.title}</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className={`text-sm ${dimText}`}>
                <span className={`font-medium ${accent}`}>{pendingOrders.length}</span> pending
              </div>
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className={`w-10 h-10 rounded-full border ${borderColor} flex items-center justify-center transition-colors ${cardHoverBorder}`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-[#CCFF00]" />
                ) : (
                  <Moon className="w-4 h-4 text-lime-600" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className={`${cardBg} ${borderColor}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm ${subtleText}`}>Total Orders</p>
                  <p className="text-2xl font-bold">{orders.length}</p>
                </div>
                <div className={`p-3 rounded-full ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
                  <Users className={`w-6 h-6 ${isDark ? 'text-white/60' : 'text-gray-500'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${cardBg} ${borderColor}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm ${subtleText}`}>Pending</p>
                  <p className={`text-2xl font-bold ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`}>{pendingOrders.length}</p>
                </div>
                <div className={`p-3 rounded-full ${isDark ? 'bg-yellow-500/10' : 'bg-yellow-50'}`}>
                  <Clock className={`w-6 h-6 ${isDark ? 'text-yellow-400' : 'text-yellow-600'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${cardBg} ${borderColor}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm ${subtleText}`}>Completed</p>
                  <p className={`text-2xl font-bold ${accent}`}>
                    {orders.filter(o => o.status === 'completed').length}
                  </p>
                </div>
                <div className={`p-3 rounded-full ${accentSoftBg}`}>
                  <CheckCircle className={`w-6 h-6 ${accent}`} />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={`${cardBg} ${borderColor}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm ${subtleText}`}>Revenue</p>
                  <p className={`text-2xl font-bold ${accent}`}>{formatPrice(totalRevenue)}</p>
                </div>
                <div className={`p-3 rounded-full ${accentSoftBg}`}>
                  <DollarSign className={`w-6 h-6 ${accent}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs - Dashboard first for admin, POS first for others */}
        <div className={`flex gap-2 mb-6 border-b ${borderColor} pb-2 flex-wrap`}>
          {/* If admin, show Dashboard first */}
          {user?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'dashboard'
                  ? `${accentBg} ${accentText}`
                  : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </button>
          )}

          {/* POS Order - Always visible, but last for admin */}
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'pos'
                ? `${accentBg} ${accentText}`
                : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            POS Order
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'orders'
                ? `${accentBg} ${accentText}`
                : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            Orders ({orders.length})
          </button>

          <button
            onClick={() => setActiveTab('tables')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'tables'
                ? `${accentBg} ${accentText}`
                : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Table Management
          </button>

          {/* Admin only - Menu Management */}
          {user?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('menu')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'menu'
                  ? `${accentBg} ${accentText}`
                  : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
              }`}
            >
              <Utensils className="w-4 h-4" />
              Menu
            </button>
          )}
        </div>

        {/* Tab Content */}
        {/* Admin Dashboard Tab - First for Admin */}
        {activeTab === 'dashboard' && user?.role === 'admin' && (
          <AdminDashboard />
        )}

        {/* POS Order Tab */}
        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Menu Section */}
            <div className="lg:col-span-2 space-y-4">
              {/* Table Selection Bar with Customer Name */}
              <div className={`${cardBg} border ${borderColor} rounded-lg p-4 space-y-3`}>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${dimText}`}>Table:</span>
                    <button
                      onClick={() => setShowTableSelect(!showTableSelect)}
                      className={`px-3 py-1 ${accentSoftBg} ${accent} border ${accentSoftBorder} rounded-lg text-sm font-medium hover:opacity-80 transition-colors`}
                    >
                      {selectedTable ? `Table ${tables.find(t => t.id === selectedTable)?.table_number || 'Select'}` : 'Select Table'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${dimText}`}>People:</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPeopleCount(Math.max(1, peopleCount - 1))}
                        className={`p-1 border ${inputBorder} rounded ${inactiveTabHover} transition-colors`}
                      >
                        <Minus className={`w-3 h-3 ${dimText}`} />
                      </button>
                      <span className="w-8 text-center font-medium">{peopleCount}</span>
                      <button
                        onClick={() => setPeopleCount(peopleCount + 1)}
                        className={`p-1 border ${inputBorder} rounded ${inactiveTabHover} transition-colors`}
                      >
                        <Plus className={`w-3 h-3 ${dimText}`} />
                      </button>
                    </div>
                  </div>
                  <div className={`text-sm ${subtleText}`}>
                    Order #{orderNumber}
                  </div>
                </div>

                {/* Customer Name Input */}
                <div className="flex items-center gap-2">
                  <User className={`w-4 h-4 ${fadeText}`} />
                  <input
                    type="text"
                    placeholder="Customer name (optional)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className={`flex-1 px-3 py-1.5 text-sm ${inputBg} border ${inputBorder} ${pageText} ${inputPlaceholder} rounded-lg focus:outline-none focus:ring-2 ${isDark ? 'focus:ring-[#CCFF00]/50' : 'focus:ring-lime-400/60'} focus:border-transparent`}
                  />
                  {customerName && (
                    <button
                      onClick={() => setCustomerName('')}
                      className={`${fadeText} hover:text-red-500 transition-colors`}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Table Selection Dropdown */}
              {showTableSelect && (
                <div className={`${cardBg} border ${borderColor} rounded-lg p-4`}>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                    {tables.map((table) => (
                      <button
                        key={table.id}
                        onClick={() => {
                          setSelectedTable(table.id)
                          setShowTableSelect(false)
                          toast.success(`Table ${table.table_number} selected`)
                        }}
                        className={`p-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedTable === table.id
                            ? `${accentBg} ${accentText}`
                            : table.status === 'available'
                              ? `${accentSoftBg} ${accent} hover:opacity-80`
                              : `${isDark ? 'bg-white/5 text-white/20' : 'bg-gray-100 text-gray-300'} cursor-not-allowed`
                        }`}
                        disabled={table.status !== 'available'}
                      >
                        #{table.table_number}
                        <span className="block text-xs opacity-75">
                          {table.status === 'available' ? 'Available' : table.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Categories */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === category
                        ? `${accentBg} ${accentText}`
                        : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
                    }`}
                  >
                    {category === 'all' ? 'All Menu' : category}
                    <span className="ml-1 text-xs opacity-75">
                      ({filteredMenuItems.length})
                    </span>
                  </button>
                ))}
              </div>

              {/* Menu Items Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredMenuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className={`${cardBg} border ${borderColor} rounded-lg p-3 text-left ${cardHoverBorder} transition-all hover:scale-[1.02]`}
                  >
                    {item.image_url && (
                      <img 
                        src={item.image_url} 
                        alt={item.name}
                        className="w-full h-20 object-cover rounded-lg mb-2"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none'
                        }}
                      />
                    )}
                    <p className="font-medium text-sm line-clamp-1">{item.name}</p>
                    <p className={`${accent} font-bold text-sm`}>{formatPrice(item.price)}</p>
                    <p className={`text-xs ${fadeText}`}>{item.category}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Order Line */}
            <div className="lg:col-span-1">
              <Card className={`h-full ${cardBg} ${borderColor}`}>
                <CardContent className="p-4 h-full flex flex-col">
                  <OrderLine
                    items={cart}
                    onUpdateQuantity={updateCartQuantity}
                    onRemoveItem={removeFromCart}
                    onClear={clearCart}
                    onPlaceOrder={placeOrder}
                    selectedPaymentMethod={selectedPaymentMethod}
                    onSelectPaymentMethod={setSelectedPaymentMethod}
                    isPlacingOrder={isPlacingOrder}
                    tableNumber={tables.find(t => t.id === selectedTable)?.table_number}
                    orderNumber={orderNumber}
                    peopleCount={peopleCount}
                    customerName={customerName || `Guest ${orderNumber}`}
                    theme={theme}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <>
            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${fadeText} w-5 h-5`} />
                <input
                  type="text"
                  placeholder="Search by order ID, customer, or table..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 ${inputBg} border ${inputBorder} ${pageText} ${inputPlaceholder} rounded-lg focus:outline-none focus:ring-2 ${isDark ? 'focus:ring-[#CCFF00]/50' : 'focus:ring-lime-400/60'}`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {['all', 'pending', 'confirmed', 'ready', 'completed', 'cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status as any)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === status
                        ? `${accentBg} ${accentText}`
                        : `${inactiveTabBg} ${inactiveTabText} ${inactiveTabHover}`
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className={`text-center py-12 ${cardBg} border ${borderColor} rounded-lg`}>
                  <p className={subtleText}>No orders found</p>
                  <p className={`text-sm ${fadeText} mt-1`}>Try adjusting your search or filter</p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <Card key={order.id} className={`${cardBg} ${borderColor} ${cardHoverBorder} transition-colors`}>
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center flex-wrap gap-2 mb-2">
                            <span className="font-bold text-lg">#{order.id.slice(0, 8)}</span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(order.status)}`}>
                              {getStatusIcon(order.status)}
                              {order.status.toUpperCase()}
                            </span>
                            <span className={`flex items-center gap-1 text-sm ${dimText}`}>
                              {getOrderTypeIcon(order.order_type)}
                              {getOrderTypeLabel(order.order_type)}
                            </span>
                            {order.tables && (
                              <span className={`text-sm ${dimText}`}>
                                Table {order.tables.table_number}
                              </span>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            <div>
                              <span className={subtleText}>Customer:</span>
                              <span className="ml-1 font-medium">
                                {order.users?.name || 'Guest'}
                              </span>
                            </div>
                            <div>
                              <span className={subtleText}>Items:</span>
                              <span className="ml-1 font-medium">
                                {order.order_items?.length || 0}
                              </span>
                            </div>
                            <div>
                              <span className={subtleText}>Total:</span>
                              <span className={`ml-1 font-bold ${accent}`}>
                                {formatPrice(order.total_amount)}
                              </span>
                            </div>
                            <div>
                              <span className={subtleText}>Payment:</span>
                              <span className="ml-1">
                                {order.payment_method ? (
                                  <span className={`capitalize ${accent}`}>{order.payment_method}</span>
                                ) : (
                                  <span className={isDark ? 'text-yellow-400' : 'text-yellow-600'}>Pending</span>
                                )}
                              </span>
                            </div>
                          </div>
                          
                          <div className={`text-xs ${fadeText} mt-2`}>
                            {new Date(order.created_at).toLocaleString()}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {/* Process Payment Button */}
                          {(order.status === 'pending' || order.status === 'confirmed' || order.status === 'ready') && (
                            <Button
                              onClick={() => {
                                setSelectedOrder(order)
                                setShowPaymentModal(true)
                              }}
                              className={`${accentBg} ${accentBgHover} ${accentText}`}
                            >
                              <CreditCard className="w-4 h-4 mr-1" />
                              Process Payment
                            </Button>
                          )}

                          {/* Complete Order Button */}
                          {order.status === 'ready' && (
                            <Button
                              onClick={() => updateOrderStatus(order.id, 'completed')}
                              variant="outline"
                              className={`${isDark ? 'border-[#CCFF00]/40 text-[#CCFF00] hover:bg-[#CCFF00]/10' : 'border-lime-400 text-lime-700 hover:bg-lime-50'} bg-transparent`}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Complete
                            </Button>
                          )}

                          {/* Cancel Order Button */}
                          {(order.status === 'pending' || order.status === 'confirmed') && (
                            <Button
                              onClick={() => updateOrderStatus(order.id, 'cancelled')}
                              variant="destructive"
                              className={isDark ? 'bg-red-500/90 hover:bg-red-500 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Cancel
                            </Button>
                          )}

                          {/* View Details Button */}
                          <Button
                            onClick={() => {
                              setSelectedOrder(order)
                              toast.success(`Order #${order.id.slice(0, 8)} details`)
                            }}
                            variant="outline"
                            className={`${isDark ? 'border-white/15 text-white/70 hover:bg-white/10' : 'border-gray-300 text-gray-600 hover:bg-gray-50'} bg-transparent`}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </>
        )}

        {/* Table Management Tab */}
        {activeTab === 'tables' && (
          <TableManagement />
        )}

        {/* Menu Management Tab - Admin Only */}
        {activeTab === 'menu' && user?.role === 'admin' && (
          <MenuManagement />
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className={`absolute inset-0 ${modalOverlay}`} onClick={() => setShowPaymentModal(false)} />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <Card className={`w-full max-w-md ${modalBg} ${borderColor}`}>
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4">Process Payment</h3>
                <div className="space-y-4">
                  <div>
                    <p className={`text-sm ${subtleText}`}>Order #{selectedOrder.id.slice(0, 8)}</p>
                    <p className={`text-2xl font-bold ${accent}`}>{formatPrice(selectedOrder.total_amount)}</p>
                  </div>

                  <div>
                    <p className={`text-sm font-medium ${dimText} mb-2`}>Select Payment Method</p>
                    <div className="grid grid-cols-2 gap-2">
                      {['cash', 'card', 'gcash', 'maya'].map((method) => (
                        <button
                          key={method}
                          onClick={() => handlePayment(selectedOrder.id, method)}
                          className={`p-4 border ${borderColor} rounded-lg ${cardHoverBorder} ${isDark ? 'hover:bg-[#CCFF00]/5' : 'hover:bg-lime-50'} transition-colors text-center`}
                        >
                          <div className="flex flex-col items-center">
                            {method === 'cash' && <Wallet className={`w-8 h-8 mb-2 ${accent}`} />}
                            {method === 'card' && <CreditCard className={`w-8 h-8 mb-2 ${accent}`} />}
                            {method === 'gcash' && <Smartphone className={`w-8 h-8 mb-2 ${accent}`} />}
                            {method === 'maya' && <Smartphone className={`w-8 h-8 mb-2 ${accent}`} />}
                            <span className="text-sm font-medium capitalize">{method}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    onClick={() => setShowPaymentModal(false)}
                    variant="outline"
                    className={`w-full ${isDark ? 'border-white/15 text-white/70 hover:bg-white/10' : 'border-gray-300 text-gray-600 hover:bg-gray-50'} bg-transparent`}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}