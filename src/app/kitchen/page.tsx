'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/lib/utils'
import { createNotification } from '@/lib/notifications'
import { 
  ChefHat, 
  Clock, 
  Check, 
  X, 
  Utensils, 
  Package, 
  Truck,
  Bell,
  AlertCircle,
  Play,
  Coffee,
  Timer,
  User,
  MapPin,
  Phone
} from 'lucide-react'
import toast from 'react-hot-toast'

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
  order_items?: any[]
}

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'preparing' | 'ready'>('all')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [showOrderDetails, setShowOrderDetails] = useState(false)
  const [newOrderAlert, setNewOrderAlert] = useState(false)

  useEffect(() => {
    fetchOrders()
    
    // Subscribe to real-time updates
    const subscription = supabase
      .channel('kitchen-orders')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          // Check if it's a new order
          if (payload.eventType === 'INSERT') {
            setNewOrderAlert(true)
            // Play notification sound (optional)
            toast.success('🔔 New order received!', {
              duration: 5000,
              icon: '🔔',
            })
          }
          fetchOrders()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          tables (table_number),
          users (name)
        `)
        .in('status', ['pending', 'confirmed', 'preparing', 'ready'])
        .order('created_at', { ascending: true })

      if (error) throw error
      
      // Fetch order items with menu item details including images
      const ordersWithItems = await Promise.all(
        (data || []).map(async (order) => {
          const { data: items } = await supabase
            .from('order_items')
            .select(`
              quantity,
              price,
              special_instructions,
              menu_items (
                id,
                name,
                description,
                price,
                category,
                image_url,
                is_available
              )
            `)
            .eq('order_id', order.id)
          
          return { ...order, order_items: items || [] }
        })
      )
      
      setOrders(ordersWithItems)
      
      // Clear new order alert after fetching
      if (newOrderAlert) {
        setTimeout(() => setNewOrderAlert(false), 3000)
      }
    } catch (error) {
      console.error('Error fetching orders:', error)
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)

      if (error) throw error

      // Get order details for notification
      const { data: order } = await supabase
        .from('orders')
        .select('*, users(name)')
        .eq('id', orderId)
        .single()

      if (order) {
        let title = ''
        let message = ''
        let type: 'order_status' | 'ready' = 'order_status'

        switch (status) {
          case 'confirmed':
            title = 'Order Confirmed ✅'
            message = `Order #${orderId.slice(0, 8)} has been confirmed and is being prepared.`
            break
          case 'preparing':
            title = 'Preparing Your Order 👨‍🍳'
            message = `Order #${orderId.slice(0, 8)} is now being prepared by our kitchen team.`
            break
          case 'ready':
            title = 'Order Ready for Pickup 🍽️'
            message = `Order #${orderId.slice(0, 8)} is ready! Please come to the counter.`
            type = 'ready'
            break
          case 'completed':
            title = 'Order Completed ✅'
            message = `Order #${orderId.slice(0, 8)} has been completed. Enjoy your meal!`
            break
          case 'cancelled':
            title = 'Order Cancelled ❌'
            message = `Order #${orderId.slice(0, 8)} has been cancelled.`
            break
          default:
            break
        }

        if (title) {
          await createNotification(
            order.user_id,
            orderId,
            title,
            message,
            type
          )
        }
      }

      const statusMessages = {
        confirmed: 'Order confirmed!',
        preparing: 'Started preparing order',
        ready: 'Order is ready to serve! 🍽️',
        completed: 'Order completed ✅',
        cancelled: 'Order cancelled ❌'
      }

      toast.success(statusMessages[status as keyof typeof statusMessages] || `Order ${status}`)
      fetchOrders()
      
      if (status === 'ready' && selectedOrder?.id === orderId) {
        setShowOrderDetails(false)
      }
    } catch (error) {
      console.error('Error updating order:', error)
      toast.error('Failed to update order')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      case 'confirmed':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'preparing':
        return 'bg-purple-100 text-purple-800 border-purple-300'
      case 'ready':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'completed':
        return 'bg-gray-100 text-gray-800 border-gray-300'
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'confirmed':
        return <Check className="w-4 h-4" />
      case 'preparing':
        return <Coffee className="w-4 h-4" />
      case 'ready':
        return <Bell className="w-4 h-4" />
      default:
        return <AlertCircle className="w-4 h-4" />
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

  const getTimeElapsed = (createdAt: string) => {
    const created = new Date(createdAt)
    const now = new Date()
    const diff = Math.floor((now.getTime() - created.getTime()) / 60000) // minutes
    if (diff < 1) return 'Just now'
    if (diff < 60) return `${diff}m ago`
    return `${Math.floor(diff / 60)}h ${diff % 60}m ago`
  }

  const getStatusActions = (order: Order) => {
    switch (order.status) {
      case 'pending':
        return (
          <>
            <Button
              onClick={() => updateOrderStatus(order.id, 'confirmed')}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              <Check className="w-4 h-4 mr-1" />
              Confirm
            </Button>
            <Button
              onClick={() => updateOrderStatus(order.id, 'cancelled')}
              variant="destructive"
              size="sm"
            >
              <X className="w-4 h-4" />
            </Button>
          </>
        )
      case 'confirmed':
        return (
          <Button
            onClick={() => updateOrderStatus(order.id, 'preparing')}
            className="flex-1 bg-purple-600 hover:bg-purple-700"
            size="sm"
          >
            <Play className="w-4 h-4 mr-1" />
            Start Preparing
          </Button>
        )
      case 'preparing':
        return (
          <Button
            onClick={() => updateOrderStatus(order.id, 'ready')}
            className="flex-1 bg-green-600 hover:bg-green-700"
            size="sm"
          >
            <Bell className="w-4 h-4 mr-1" />
            Mark Ready
          </Button>
        )
      case 'ready':
        return (
          <Button
            onClick={() => updateOrderStatus(order.id, 'completed')}
            className="flex-1 bg-gray-600 hover:bg-gray-700"
            size="sm"
          >
            <Check className="w-4 h-4 mr-1" />
            Complete
          </Button>
        )
      default:
        return null
    }
  }

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true
    return order.status === filter
  })

  const pendingCount = orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length
  const preparingCount = orders.filter(o => o.status === 'preparing').length
  const readyCount = orders.filter(o => o.status === 'ready').length

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading orders...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="container mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <ChefHat className="w-8 h-8 text-orange-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Kitchen Dashboard</h1>
              <p className="text-sm text-gray-500">
                {orders.length} active orders
              </p>
            </div>
            {newOrderAlert && (
              <div className="animate-pulse ml-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
            <div className="flex items-center gap-2 text-sm bg-yellow-100 px-3 py-1 rounded-full">
              <Clock className="w-4 h-4 text-yellow-600" />
              <span className="font-medium">{pendingCount}</span>
              <span className="text-gray-600">Pending</span>
            </div>
            <div className="flex items-center gap-2 text-sm bg-purple-100 px-3 py-1 rounded-full">
              <Coffee className="w-4 h-4 text-purple-600" />
              <span className="font-medium">{preparingCount}</span>
              <span className="text-gray-600">Preparing</span>
            </div>
            <div className="flex items-center gap-2 text-sm bg-green-100 px-3 py-1 rounded-full">
              <Bell className="w-4 h-4 text-green-600" />
              <span className="font-medium">{readyCount}</span>
              <span className="text-gray-600">Ready</span>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {['all', 'pending', 'confirmed', 'preparing', 'ready'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === status
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
              {status !== 'all' && (
                <span className="ml-2 text-xs">
                  ({orders.filter(o => o.status === status).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Orders Grid */}
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-600">No orders to display</h3>
            <p className="text-gray-400">Waiting for new orders to come in</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredOrders.map((order) => (
              <Card 
                key={order.id} 
                className={`hover:shadow-lg transition-all cursor-pointer border-l-4 ${
                  order.status === 'pending' ? 'border-l-yellow-500' :
                  order.status === 'confirmed' ? 'border-l-blue-500' :
                  order.status === 'preparing' ? 'border-l-purple-500' :
                  order.status === 'ready' ? 'border-l-green-500' :
                  'border-l-gray-500'
                }`}
                onClick={() => {
                  setSelectedOrder(order)
                  setShowOrderDetails(true)
                }}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        {/* Emphasized Order Name */}
                        <span className="text-lg font-bold text-orange-600">
                          Order #{order.id.slice(0, 8)}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          {getOrderTypeIcon(order.order_type)}
                          {getOrderTypeLabel(order.order_type)}
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          {order.status.toUpperCase()}
                        </span>
                        {order.tables && (
                          <span className="text-xs text-gray-500">
                            Table {order.tables.table_number}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">
                          {getTimeElapsed(order.created_at)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-orange-600">
                        {formatPrice(order.total_amount)}
                      </div>
                      <div className="text-xs text-gray-400">
                        {order.order_items?.length || 0} items
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Order Items with Images */}
                    <div className="space-y-2">
                      {order.order_items?.slice(0, 3).map((item: any, index: number) => {
                        const menuItem = item.menu_items
                        return (
                          <div key={index} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                            {menuItem?.image_url && (
                              <img 
                                src={menuItem.image_url} 
                                alt={menuItem.name}
                                className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none'
                                }}
                              />
                            )}
                            {!menuItem?.image_url && (
                              <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                                <Utensils className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">
                                {item.quantity}x {menuItem?.name || 'Unknown Item'}
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatPrice(item.price * item.quantity)}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                      {order.order_items && order.order_items.length > 3 && (
                        <div className="text-xs text-gray-400 text-center">
                          +{order.order_items.length - 3} more items
                        </div>
                      )}
                    </div>

                    {/* Customer Name with Icon */}
                    {order.users?.name && (
                      <div className="flex items-center gap-1 text-xs text-gray-500 border-t pt-2">
                        <User className="w-3 h-3" />
                        <span>Customer: <span className="font-medium">{order.users.name}</span></span>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-2">
                      {getStatusActions(order)}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedOrder(order)
                          setShowOrderDetails(true)
                        }}
                        className="flex-1"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Order Details Modal - Fixed */}
      {showOrderDetails && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
            onClick={() => setShowOrderDetails(false)} 
          />
          
          {/* Modal Content */}
          <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-lg">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-orange-600">
                  Order #{selectedOrder.id.slice(0, 8)}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedOrder.status)}`}>
                  {selectedOrder.status.toUpperCase()}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOrderDetails(false)}
                className="hover:bg-gray-100 rounded-full p-1"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-6 space-y-4">
              {/* Order Information */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-500">Order Type</p>
                  <p className="font-medium flex items-center gap-1">
                    {getOrderTypeIcon(selectedOrder.order_type)}
                    {getOrderTypeLabel(selectedOrder.order_type)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Table</p>
                  <p className="font-medium">
                    {selectedOrder.tables ? `Table ${selectedOrder.tables.table_number}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Customer</p>
                  <p className="font-medium flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {selectedOrder.users?.name || 'Guest'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Time</p>
                  <p className="font-medium">
                    {new Date(selectedOrder.created_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Items</p>
                  <p className="font-medium">
                    {selectedOrder.order_items?.length || 0}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="font-bold text-orange-600">
                    {formatPrice(selectedOrder.total_amount)}
                  </p>
                </div>
              </div>

              {/* Order Items with Images in Modal */}
              <div>
                <h4 className="font-medium mb-2">Order Items</h4>
                <div className="space-y-2">
                  {selectedOrder.order_items?.map((item: any, index: number) => {
                    const menuItem = item.menu_items
                    return (
                      <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        {menuItem?.image_url && (
                          <img 
                            src={menuItem.image_url} 
                            alt={menuItem.name}
                            className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        )}
                        {!menuItem?.image_url && (
                          <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                            <Utensils className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">
                                {item.quantity}x {menuItem?.name || 'Unknown Item'}
                              </p>
                              {menuItem?.description && (
                                <p className="text-xs text-gray-500">{menuItem.description}</p>
                              )}
                            </div>
                            <p className="font-bold text-orange-600">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                          {item.special_instructions && (
                            <p className="text-xs text-blue-600 mt-1">
                              📝 {item.special_instructions}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Total */}
              <div className="border-t pt-4 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-orange-600">{formatPrice(selectedOrder.total_amount)}</span>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-4 border-t">
                {getStatusActions(selectedOrder)}
                {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'completed' && (
                  <Button
                    onClick={() => {
                      if (confirm('Are you sure you want to cancel this order?')) {
                        updateOrderStatus(selectedOrder.id, 'cancelled')
                        setShowOrderDetails(false)
                      }
                    }}
                    variant="destructive"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel Order
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}