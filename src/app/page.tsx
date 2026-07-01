'use client'


import { useRouter } from 'next/navigation'
import { 
  Utensils, 
  ShoppingBag, 
  UserCog, 
  Package, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Bell, 
  ChefHat, 
  X,
  ArrowRight,
  Award,
  Users,
  Coffee,
  Leaf,
  Mail,
  Phone,
  MapPin,
  Send,
  Check
} from 'lucide-react'
import { FaFacebook, FaInstagram, FaTwitter, FaYoutube } from 'react-icons/fa'
import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils'
import { FloatingFoodHero } from '@/components/ui/hero-section-7'
import { NotchNavbar } from '@/components/ui/notch-navbar'
import { ScrollAnimation } from '@/components/ui/scroll-animation'
import TestimonialV2 from '@/components/ui/testimonial-v2'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

interface Order {
  id: string
  user_id: string
  order_type: 'dine_in' | 'pickup' | 'delivery'
  status: string
  total_amount: number
  payment_method: string | null
  payment_status: string
  created_at: string
  tables?: { table_number: number } | null
  order_items?: any[]
}

export default function Home() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [activeOrders, setActiveOrders] = useState<Order[]>([])
  const [orderLoading, setOrderLoading] = useState(false)
  const [showOrderDetails, setShowOrderDetails] = useState<string | null>(null)
  const [orderItems, setOrderItems] = useState<any[]>([])
  const [showOrderPopup, setShowOrderPopup] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  
  // Contact form state
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const notifiedOrders = useRef<Set<string>>(new Set())

  // Hero section images
  const heroImages = [
    {
      src: 'https://cdn.corenexis.com/f/6WwsafDGM8z.png',
      alt: 'A delicious cheeseburger',
      className: 'w-40 sm:w-56 md:w-64 lg:w-72 top-10 left-4 sm:left-10 md:top-20 md:left-20 animate-float',
    },
    {
      src: 'https://png.pngtree.com/png-clipart/20250119/original/pngtree-delicious-pizza-slice-with-transparent-background-png-image_19945757.png',
      alt: 'A bamboo steamer with dumplings',
      className: 'w-28 sm:w-36 md:w-48 top-10 right-4 sm:right-10 md:top-16 md:right-16 animate-float',
    },
    {
      src: 'https://cdn.corenexis.com/f/srvXlaWb2l2.png',
      alt: 'A slice of pizza',
      className: 'w-32 sm:w-40 md:w-56 bottom-8 right-5 sm:right-10 md:bottom-16 md:right-20 animate-float',
    },
    {
      src: 'https://cdn.corenexis.com/f/H06bAOTT9dP.png',
      alt: 'Healthy salad',
      className: 'w-8 sm:w-12 top-1/4 left-1/3 animate-float',
    },
    {
      src: 'https://cdn.corenexis.com/f/FjXcFN5zjQJ.png',
      alt: 'Fresh vegetables',
      className: 'w-8 sm:w-10 top-1/2 right-1/4 animate-float',
    },
    {
      src: 'https://cdn.corenexis.com/f/f6pNWmV04Ne.png',
      alt: 'Fresh ingredients',
      className: 'w-8 sm:w-10 top-3/4 left-1/4 animate-float',
    },
  ]

  useEffect(() => {
    checkUser()
    setTimeout(() => setIsVisible(true), 100)
  }, [])

  useEffect(() => {
    if (!user) return

    fetchActiveOrders()

    const subscription = supabase
      .channel('customer-orders')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔄 Order update received:', payload)
          const updatedOrder = payload.new as Order
          
          if (updatedOrder.status === 'ready') {
            const orderId = updatedOrder.id
            if (!notifiedOrders.current.has(orderId)) {
              notifiedOrders.current.add(orderId)
              toast.success(`🍽️ Order #${orderId.slice(0, 8)} is ready for pickup!`, {
                duration: 10000,
                icon: '🔔',
              })
            }
          }
          
          fetchActiveOrders()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
      notifiedOrders.current.clear()
    }
  }, [user])

  useEffect(() => {
    if (!user) return

    const subscription = supabase
      .channel('customer-orders-insert')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          console.log('🆕 New order inserted')
          notifiedOrders.current.clear()
          fetchActiveOrders()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [user])

  // Show popup after loading
  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        setShowOrderPopup(true)
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [loading])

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

  const fetchActiveOrders = async () => {
    if (!user) return
    
    setOrderLoading(true)
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          tables (table_number)
        `)
        .eq('user_id', user.id)
        .in('status', ['pending', 'confirmed', 'preparing', 'ready'])
        .order('created_at', { ascending: false })

      if (error) throw error
      setActiveOrders(data || [])
      
      const readyOrders = data?.filter(order => order.status === 'ready') || []
      readyOrders.forEach(order => {
        if (!notifiedOrders.current.has(order.id)) {
          notifiedOrders.current.add(order.id)
          toast.success(`🍽️ Order #${order.id.slice(0, 8)} is ready for pickup!`, {
            duration: 10000,
            icon: '🔔',
          })
        }
      })
    } catch (error) {
      console.error('Error fetching active orders:', error)
    } finally {
      setOrderLoading(false)
    }
  }

  const fetchOrderItems = async (orderId: string) => {
    try {
      const { data, error } = await supabase
        .from('order_items')
        .select(`
          quantity,
          price,
          menu_items (
            id,
            name,
            description,
            image_url
          )
        `)
        .eq('order_id', orderId)

      if (error) throw error
      setOrderItems(data || [])
    } catch (error) {
      console.error('Error fetching order items:', error)
      toast.error('Failed to load order details')
    }
  }

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Simulate API call - replace with actual backend endpoint
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      toast.success('Message sent successfully! We\'ll get back to you soon.')
      setContactName('')
      setContactEmail('')
      setContactMessage('')
    } catch (error) {
      toast.error('Failed to send message. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'confirmed':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400'
      case 'preparing':
        return 'text-purple-600 bg-purple-50 dark:bg-purple-900/30 dark:text-purple-400'
      case 'ready':
        return 'text-green-600 bg-green-50 dark:bg-green-900/30 dark:text-green-400'
      case 'completed':
        return 'text-gray-600 bg-gray-50 dark:bg-gray-800 dark:text-gray-400'
      case 'cancelled':
        return 'text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400'
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-800 dark:text-gray-400'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'confirmed':
        return <CheckCircle className="w-4 h-4" />
      case 'preparing':
        return <ChefHat className="w-4 h-4" />
      case 'ready':
        return <Bell className="w-4 h-4" />
      case 'completed':
        return <CheckCircle className="w-4 h-4" />
      case 'cancelled':
        return <XCircle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Order Placed'
      case 'confirmed':
        return 'Payment Confirmed'
      case 'preparing':
        return 'Being Prepared'
      case 'ready':
        return 'Ready for Pickup'
      case 'completed':
        return 'Completed'
      case 'cancelled':
        return 'Cancelled'
      default:
        return status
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

  const canAccessCashier = user && (user.role === 'staff' || user.role === 'admin' || user.role === 'cashier')

  const handleOrderTypeSelect = (type: 'dine_in' | 'online') => {
    setShowOrderPopup(false)
    if (type === 'dine_in') {
      router.push('/dine-in')
    } else {
      router.push('/online-order')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-neutral-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-white dark:bg-neutral-950 transition-colors duration-300 overflow-x-hidden">
      {/* Notch Navbar */}
      <NotchNavbar />

      {/* Order Type Popup Modal - Enhanced */}
      <AnimatePresence>
        {showOrderPopup && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md" 
              onClick={() => setShowOrderPopup(false)} 
            />
            
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              transition={{ 
                type: "spring",
                damping: 25,
                stiffness: 300
              }}
              className="relative bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden z-10"
            >
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowOrderPopup(false)}
                className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors z-20"
              >
                <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </motion.button>

              <motion.div 
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-10 text-center"
              >
                <motion.div
                  animate={{ 
                    scale: [1, 1.05, 1],
                    rotate: [0, 2, -2, 0]
                  }}
                  transition={{ 
                    duration: 2,
                    repeat: Infinity,
                    repeatType: "reverse"
                  }}
                  className="text-5xl mb-3"
                >
                  🍽️
                </motion.div>
                <h2 className="text-2xl md:text-3xl font-bold text-white">
                  Welcome to Our Restaurant!
                </h2>
                <p className="text-white/90 mt-2 text-sm md:text-base">
                  How would you like to order today?
                </p>
              </motion.div>

              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="p-6 md:p-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleOrderTypeSelect('dine_in')}
                    className="group relative overflow-hidden rounded-2xl border-2 border-transparent hover:border-orange-500 transition-all duration-300 p-6 text-center bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10 hover:shadow-xl"
                  >
                    <motion.div 
                      className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"
                      initial={false}
                      whileHover={{ opacity: 0.1 }}
                    />
                    <div className="relative">
                      <motion.div 
                        className="w-16 h-16 mx-auto bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center"
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <Utensils className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                      </motion.div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-4">
                        Dine-In
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Enjoy your meal at our restaurant
                      </p>
                      <motion.div 
                        className="mt-4 inline-block px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium"
                        whileHover={{ scale: 1.05 }}
                      >
                        Select Table
                      </motion.div>
                    </div>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleOrderTypeSelect('online')}
                    className="group relative overflow-hidden rounded-2xl border-2 border-transparent hover:border-blue-500 transition-all duration-300 p-6 text-center bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/20 dark:to-blue-900/10 hover:shadow-xl"
                  >
                    <motion.div 
                      className="absolute inset-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"
                      initial={false}
                      whileHover={{ opacity: 0.1 }}
                    />
                    <div className="relative">
                      <motion.div 
                        className="w-16 h-16 mx-auto bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center"
                        whileHover={{ scale: 1.1, rotate: -5 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <ShoppingBag className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                      </motion.div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-4">
                        Online Order
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Order for pickup or delivery
                      </p>
                      <motion.div 
                        className="mt-4 inline-block px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium"
                        whileHover={{ scale: 1.05 }}
                      >
                        Order Now
                      </motion.div>
                    </div>
                  </motion.button>
                </div>

                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-center text-xs text-gray-500 dark:text-gray-400 mt-6"
                >
                  You can also close this popup and choose from the options below
                </motion.p>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO SECTION */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-0"
      >
        <FloatingFoodHero
          title="Better food for more people"
          description="For over a decade, we've enabled our customers to discover new tastes, delivered right to their doorstep."
          images={heroImages}
        />
      </motion.div>

      {/* ABOUT PREVIEW SECTION */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
        transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
        className="container mx-auto px-4 py-16"
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <ScrollAnimation animation="fade-up">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                About <span className="text-orange-500 dark:text-orange-400">Our Restaurant</span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                Discover the story behind our passion for great food and exceptional service.
              </p>
            </ScrollAnimation>
          </div>

          <div className="grid md:grid-cols-2 gap-8 items-center">
            <ScrollAnimation animation="fade-left">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  A Passion for <span className="text-orange-500 dark:text-orange-400">Great Food</span>
                </h3>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-4">
                  Founded with a simple mission to bring people together through exceptional food, 
                  our restaurant has become a beloved destination for food lovers.
                </p>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-6">
                  From our humble beginnings to becoming a culinary landmark, we've stayed true to 
                  our values: quality ingredients, creative recipes, and warm hospitality.
                </p>
                
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-full">
                      <Leaf className="w-4 h-4 text-green-600 dark:text-green-400" />
                    </div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">Fresh Ingredients</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                      <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">Family Owned</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                      <Coffee className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    </div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">Handcrafted</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-full">
                      <Award className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">Award Winning</span>
                  </div>
                </div>

                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => router.push('/about')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 dark:bg-orange-600 text-white rounded-lg hover:bg-orange-600 dark:hover:bg-orange-700 transition-colors shadow-lg hover:shadow-xl"
                >
                  See More
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </ScrollAnimation>

            <ScrollAnimation animation="fade-right">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 to-orange-600/20 dark:from-orange-500/10 dark:to-orange-600/10 rounded-3xl blur-2xl"></div>
                <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                  <img 
                    src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&q=80&w=800&h=500"
                    alt="Our Restaurant Interior"
                    className="w-full h-64 md:h-72 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-6">
                    <p className="text-white font-medium">Modern, Welcoming Atmosphere</p>
                  </div>
                </div>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </motion.div>

      {/* ORDER OPTIONS SECTION - Only shown when user is logged in */}
      {user && (
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="container mx-auto px-4 py-12 relative z-0"
        >
          <ScrollAnimation animation="fade-up">
            <div className="text-center mb-8">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Logged in as: <span className="font-medium text-gray-700 dark:text-gray-300">{user.name || user.email}</span> 
                <span className="ml-2 px-2 py-0.5 bg-gray-200 dark:bg-gray-700 rounded-full text-xs text-gray-600 dark:text-gray-400">
                  {user.role || 'customer'}
                </span>
              </p>
            </div>
          </ScrollAnimation>

          {user.role === 'customer' && (
            <ScrollAnimation animation="fade-up" delay={100}>
              <div className="max-w-4xl mx-auto mb-8">
                <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-md p-6 border border-gray-100 dark:border-gray-800">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
                      <Package className="w-6 h-6 text-orange-600 dark:text-orange-500" />
                      Your Active Orders
                    </h2>
                    {orderLoading && (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-orange-500"></div>
                    )}
                  </div>
                  
                  {activeOrders.length === 0 ? (
                    <div className="text-center py-8">
                      <Package className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-500 dark:text-gray-400">No active orders</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">Place an order to track it here</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeOrders.map((order) => (
                        <div 
                          key={order.id}
                          className={`border rounded-lg p-4 transition-all ${
                            order.status === 'ready' 
                              ? 'border-green-400 bg-green-50 dark:bg-green-900/20 dark:border-green-700 shadow-md animate-pulse' 
                              : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-700'
                          }`}
                        >
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-full ${getStatusColor(order.status)}`}>
                                {getStatusIcon(order.status)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-lg text-gray-900 dark:text-white">
                                    Order #{order.id.slice(0, 8)}
                                  </p>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                                    {getStatusText(order.status)}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {getOrderTypeLabel(order.order_type)} 
                                  {order.tables && ` • Table ${order.tables.table_number}`}
                                  {' • '}
                                  {new Date(order.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <p className="font-bold text-orange-600 dark:text-orange-400">
                                {formatPrice(order.total_amount)}
                              </p>
                              <button
                                onClick={() => {
                                  setShowOrderDetails(showOrderDetails === order.id ? null : order.id)
                                  if (showOrderDetails !== order.id) {
                                    fetchOrderItems(order.id)
                                  }
                                }}
                                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline"
                              >
                                {showOrderDetails === order.id ? 'Hide' : 'View'} Items
                              </button>
                            </div>
                          </div>

                          {showOrderDetails === order.id && (
                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                              <div className="space-y-2">
                                {orderItems.map((item: any, index: number) => {
                                  const menuItem = item.menu_items
                                  return (
                                    <div key={index} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-lg p-2">
                                      {menuItem?.image_url && (
                                        <img 
                                          src={menuItem.image_url} 
                                          alt={menuItem.name}
                                          className="w-12 h-12 rounded-lg object-cover"
                                          onError={(e) => {
                                            (e.target as HTMLImageElement).style.display = 'none'
                                          }}
                                        />
                                      )}
                                      <div className="flex-1">
                                        <p className="font-medium text-gray-900 dark:text-white">{item.quantity}x {menuItem?.name || 'Unknown Item'}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{formatPrice(item.price * item.quantity)}</p>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 flex justify-between font-bold">
                                <span className="text-gray-900 dark:text-white">Total</span>
                                <span className="text-orange-600 dark:text-orange-400">{formatPrice(order.total_amount)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollAnimation>
          )}

          <ScrollAnimation animation="fade-up" delay={200}>
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="bg-white dark:bg-neutral-900 rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer p-8 text-center group border border-gray-100 dark:border-gray-800 hover:border-orange-300 dark:hover:border-orange-700"
                onClick={() => router.push('/dine-in')}
              >
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-orange-100 dark:bg-orange-900/30 rounded-full group-hover:bg-orange-200 dark:group-hover:bg-orange-800/50 transition-colors">
                    <Utensils className="w-12 h-12 text-orange-600 dark:text-orange-400" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Dine-In</h2>
                <p className="text-gray-600 dark:text-gray-400">Enjoy your meal at our restaurant</p>
                <button className="mt-4 px-6 py-2 bg-orange-600 dark:bg-orange-500 text-white rounded-lg hover:bg-orange-700 dark:hover:bg-orange-600 transition-colors">
                  Select Table
                </button>
              </motion.div>

              <motion.div 
                whileHover={{ y: -8, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="bg-white dark:bg-neutral-900 rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer p-8 text-center group border border-gray-100 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700"
                onClick={() => router.push('/online-order')}
              >
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50 transition-colors">
                    <ShoppingBag className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Online Order</h2>
                <p className="text-gray-600 dark:text-gray-400">Order for pickup or delivery</p>
                <button className="mt-4 px-6 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors">
                  Order Now
                </button>
              </motion.div>

              {canAccessCashier ? (
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="bg-white dark:bg-neutral-900 rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer p-8 text-center group border border-gray-100 dark:border-gray-800 hover:border-green-300 dark:hover:border-green-700"
                  onClick={() => router.push('/cashier')}
                >
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-full group-hover:bg-green-200 dark:group-hover:bg-green-800/50 transition-colors">
                      <UserCog className="w-12 h-12 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Cashier</h2>
                  <p className="text-gray-600 dark:text-gray-400">Manage orders and payments</p>
                  <button className="mt-4 px-6 py-2 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors">
                    Open Dashboard
                  </button>
                </motion.div>
              ) : (
                <div className="bg-gray-100 dark:bg-gray-800 rounded-xl shadow-md p-8 text-center opacity-60 cursor-not-allowed border border-gray-200 dark:border-gray-700">
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-gray-300 dark:bg-gray-700 rounded-full">
                      <UserCog className="w-12 h-12 text-gray-500 dark:text-gray-400" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold mb-2 text-gray-500 dark:text-gray-400">Cashier</h2>
                  <p className="text-gray-400 dark:text-gray-500">Staff access only</p>
                  <div className="mt-4 px-6 py-2 bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-lg">
                    🔒 Restricted
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                    Your role: {user.role || 'customer'}
                  </p>
                </div>
              )}
            </div>
          </ScrollAnimation>

          {user.role === 'kitchen' && (
            <ScrollAnimation animation="fade-up" delay={500}>
              <div className="mt-8 text-center">
                <button
                  onClick={() => router.push('/kitchen')}
                  className="px-6 py-3 bg-orange-600 dark:bg-orange-500 text-white rounded-lg hover:bg-orange-700 dark:hover:bg-orange-600 transition-colors"
                >
                  🍳 Go to Kitchen Dashboard
                </button>
              </div>
            </ScrollAnimation>
          )}

          {(user.role === 'staff' || user.role === 'admin') && (
            <ScrollAnimation animation="fade-up" delay={500}>
              <div className="mt-8 text-center space-x-4">
                <button
                  onClick={() => router.push('/cashier')}
                  className="px-6 py-3 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors"
                >
                  💳 Go to Cashier
                </button>
                <button
                  onClick={() => router.push('/kitchen')}
                  className="px-6 py-3 bg-orange-600 dark:bg-orange-500 text-white rounded-lg hover:bg-orange-700 dark:hover:bg-orange-600 transition-colors"
                >
                  🍳 Go to Kitchen
                </button>
              </div>
            </ScrollAnimation>
          )}

          <div className="mt-16 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Powered by Modern POS System
            </p>
          </div>
        </motion.div>
      )}

      {/* TESTIMONIALS SECTION */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
        transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
      >
        <TestimonialV2 />
      </motion.div>

      {/* CONTACT US SECTION */}
      <section className="py-20 px-4 bg-gray-50 dark:bg-neutral-900/50">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Contact <span className="text-orange-500 dark:text-orange-400">Us</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Have questions or feedback? We'd love to hear from you.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Contact Info */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Get in Touch</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Visit us, give us a call, or send us a message. We're here to help!
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <MapPin className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Address</p>
                    <p className="text-gray-600 dark:text-gray-400">123 Restaurant Street, Food District, City 12345</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <Phone className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Phone</p>
                    <p className="text-gray-600 dark:text-gray-400">+1 (555) 123-4567</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <Mail className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Email</p>
                    <p className="text-gray-600 dark:text-gray-400">info@blancblanc.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Hours</p>
                    <p className="text-gray-600 dark:text-gray-400">Mon-Sat: 10:00 AM - 10:00 PM</p>
                    <p className="text-gray-600 dark:text-gray-400">Sunday: 11:00 AM - 9:00 PM</p>
                  </div>
                </div>
              </div>

          {/* Social Links */}
<div className="pt-4">
  <p className="font-medium text-gray-900 dark:text-white mb-3">Follow Us</p>
  <div className="flex gap-3">
    <a href="#" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
      <FaFacebook className="w-5 h-5 text-gray-600 dark:text-gray-400" />
    </a>
    <a href="#" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
      <FaInstagram className="w-5 h-5 text-gray-600 dark:text-gray-400" />
    </a>
    <a href="#" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
      <FaTwitter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
    </a>
    <a href="#" className="p-2 bg-gray-200 dark:bg-gray-800 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
      <FaYoutube className="w-5 h-5 text-gray-600 dark:text-gray-400" />
    </a>
  </div>
</div>
            </motion.div>

            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white dark:bg-neutral-900 p-8 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-800"
            >
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Send Us a Message</h3>
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Message
                  </label>
                  <textarea
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    required
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-neutral-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Your message..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-900 dark:bg-black text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div>
            <div className="flex gap-3 mt-4">
  <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
    <FaFacebook className="w-4 h-4" />
  </a>
  <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
    <FaInstagram className="w-4 h-4" />
  </a>
  <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
    <FaTwitter className="w-4 h-4" />
  </a>
  <a href="#" className="text-gray-400 hover:text-orange-500 transition-colors">
    <FaYoutube className="w-4 h-4" />
  </a>
</div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><a href="/" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Home</a></li>
                <li><a href="/about" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">About Us</a></li>
                <li><a href="/dine-in" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Dine-In</a></li>
                <li><a href="/online-order" className="text-gray-400 hover:text-orange-500 transition-colors text-sm">Online Order</a></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-bold text-white mb-4">Contact</h4>
              <ul className="space-y-2 text-sm">
                <li className="text-gray-400">123 Restaurant Street</li>
                <li className="text-gray-400">Food District, City 12345</li>
                <li className="text-gray-400">+1 (555) 123-4567</li>
                <li className="text-gray-400">info@blancblanc.com</li>
              </ul>
            </div>

            {/* Hours */}
            <div>
              <h4 className="font-bold text-white mb-4">Opening Hours</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex justify-between text-gray-400">
                  <span>Monday - Saturday</span>
                  <span>10:00 AM - 10:00 PM</span>
                </li>
                <li className="flex justify-between text-gray-400">
                  <span>Sunday</span>
                  <span>11:00 AM - 9:00 PM</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center text-sm text-gray-400">
            <p>© {new Date().getFullYear()} Blanc Blanc Cafe. All rights reserved.</p>
            <div className="flex gap-4 mt-2 md:mt-0">
              <a href="#" className="hover:text-orange-500 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-orange-500 transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}