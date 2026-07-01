'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/lib/utils'
import { CheckCircle, Home, Receipt } from 'lucide-react'
import toast from 'react-hot-toast'

export default function OrderConfirmationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderId = searchParams.get('id')
  const [order, setOrder] = useState<any>(null)
  const [orderItems, setOrderItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log('Order ID from URL:', orderId) // Debug log
    
    if (!orderId) {
      setError('No order ID found in URL')
      setLoading(false)
      return
    }
    
    fetchOrderDetails()
  }, [orderId])

  const fetchOrderDetails = async () => {
    try {
      console.log('Fetching order:', orderId) // Debug log
      
      // Fetch order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single()

      if (orderError) {
        console.error('Order fetch error:', orderError)
        setError('Order not found')
        setLoading(false)
        return
      }
      
      console.log('Order data:', orderData) // Debug log
      setOrder(orderData)

      // Fetch order items
      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select(`
          *,
          menu_items (
            name
          )
        `)
        .eq('order_id', orderId)

      if (itemsError) {
        console.error('Items fetch error:', itemsError)
        // Still show order even if items fail
      } else {
        console.log('Order items:', itemsData) // Debug log
        setOrderItems(itemsData || [])
      }
      
      setLoading(false)
    } catch (error) {
      console.error('Error fetching order:', error)
      setError('Failed to load order details')
      setLoading(false)
      toast.error('Failed to load order details')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
          <p className="text-sm text-gray-400 mt-2">Order ID: {orderId || 'Not found'}</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="text-red-500 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h2>
            <p className="text-gray-600 mb-2">{error || 'We could not find your order.'}</p>
            {orderId && <p className="text-sm text-gray-400 mb-6">Order ID: {orderId}</p>}
            <div className="space-y-2">
              <Button onClick={() => router.push('/')} className="w-full bg-orange-500 hover:bg-orange-600">
                <Home className="w-4 h-4 mr-2" />
                Return Home
              </Button>
              <Button 
                onClick={() => router.push('/online-order')} 
                variant="outline" 
                className="w-full"
              >
                View My Orders
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ... rest of your component (the success display)
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-green-100 p-3 rounded-full">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">Order Confirmed!</CardTitle>
          <p className="text-gray-600">Thank you for your order</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Order Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-gray-600">Order ID</span>
              <span className="font-medium">{order.id.slice(0, 8)}</span>
              <span className="text-gray-600">Order Type</span>
              <span className="font-medium capitalize">{order.order_type?.replace('_', ' ') || 'N/A'}</span>
              <span className="text-gray-600">Status</span>
              <span className="font-medium">
                <span className={`px-2 py-1 rounded-full text-xs ${
                  order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                  order.status === 'preparing' ? 'bg-blue-100 text-blue-800' :
                  order.status === 'ready' ? 'bg-green-100 text-green-800' :
                  order.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {order.status || 'N/A'}
                </span>
              </span>
              <span className="text-gray-600">Payment</span>
              <span className="font-medium capitalize">{order.payment_method || 'N/A'}</span>
              <span className="text-gray-600">Total</span>
              <span className="font-medium">{formatPrice(order.total_amount || 0)}</span>
            </div>
          </div>

          {/* Order Items */}
          <div>
            <h3 className="font-medium mb-2">Order Items</h3>
            <div className="space-y-2">
              {orderItems.length > 0 ? (
                orderItems.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm border-b pb-2">
                    <span>{item.quantity}x {item.menu_items?.name || 'Unknown Item'}</span>
                    <span>{formatPrice((item.price || 0) * item.quantity)}</span>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-sm">No items found</p>
              )}
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span>
                <span>{formatPrice(order.total_amount || 0)}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => router.push('/')}
              className="flex-1"
              variant="outline"
            >
              <Home className="w-4 h-4 mr-2" />
              Return Home
            </Button>
            <Button
              onClick={() => window.print()}
              className="flex-1 bg-orange-500 hover:bg-orange-600"
            >
              <Receipt className="w-4 h-4 mr-2" />
              Print Receipt
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}