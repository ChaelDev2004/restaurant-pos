'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '../../lib/supabase/client';
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice, generateOrderNumber } from '@/lib/utils'
import { ArrowLeft, MapPin, Clock, CreditCard, Wallet } from 'lucide-react'
import toast from 'react-hot-toast'

type OrderType = 'dine_in' | 'pickup' | 'delivery'
type PaymentMethod = 'cash' | 'card' | 'gcash' | 'maya'

export default function CheckoutPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderTypeParam = searchParams.get('type')
  const tableId = searchParams.get('table')

  const getOrderType = (type: string | null): OrderType => {
    if (type === 'dine_in' || type === 'pickup' || type === 'delivery') {
      return type as OrderType
    }
    return 'dine_in'
  }

  const orderType = getOrderType(orderTypeParam)

  const [cartItems, setCartItems] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const savedCart = sessionStorage.getItem('cart')
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart))
      } catch (error) {
        console.error('Error loading cart:', error)
      }
    }
    
    checkUserAndProfile()
  }, [])

  const checkUserAndProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        console.log('No user logged in')
        return
      }

      // Try to get user profile
      let { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      // If profile doesn't exist, create it
      if (error && error.code === 'PGRST116') {
        console.log('Profile not found, creating...')
        const { data: newProfile, error: createError } = await supabase
          .from('users')
          .insert({
            id: user.id,
            email: user.email,
            name: user.user_metadata?.name || user.email?.split('@')[0] || 'Customer',
            role: 'customer'
          })
          .select()
          .maybeSingle()

        if (createError) {
          console.error('Error creating profile:', createError)
          // Try one more time to get the profile (might have been created by trigger)
          const { data: retryProfile } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .maybeSingle()
          
          if (retryProfile) {
            profile = retryProfile
          } else {
            // Still no profile, set user without profile
            setUser(user)
            return
          }
        } else {
          profile = newProfile
        }
      } else if (error) {
        console.error('Error fetching profile:', error)
        setUser(user)
        return
      }

      setUser(profile ? { ...user, ...profile } : user)
    } catch (error) {
      console.error('Error checking user:', error)
    }
  }

  const ensureUserExists = async (userId: string) => {
    try {
      // Check if user exists in public.users
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .maybeSingle()

      if (error && error.code === 'PGRST116') {
        // User doesn't exist, create them
        const { data: userData } = await supabase.auth.getUser()
        if (userData.user) {
          const { error: insertError } = await supabase
            .from('users')
            .insert({
              id: userData.user.id,
              email: userData.user.email,
              name: userData.user.user_metadata?.name || userData.user.email?.split('@')[0] || 'Customer',
              role: 'customer'
            })

          if (insertError) {
            console.error('Error creating user:', insertError)
            return false
          }
          return true
        }
        return false
      }

      return !!data
    } catch (error) {
      console.error('Error ensuring user exists:', error)
      return false
    }
  }

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handlePlaceOrder = async () => {
    if (!user) {
      toast.error('Please login to place an order')
      router.push('/online-order')
      return
    }

    if (cartItems.length === 0) {
      toast.error('Your cart is empty')
      return
    }

    setLoading(true)
    try {
      // Ensure user exists in public.users
      const userExists = await ensureUserExists(user.id)
      if (!userExists) {
        toast.error('User profile not found. Please try logging out and back in.')
        return
      }

      const validOrderType = orderType as string
      
      const orderData = {
        user_id: user.id,
        table_id: orderType === 'dine_in' ? tableId : null,
        order_type: validOrderType,
        status: 'pending',
        total_amount: total,
        payment_method: paymentMethod,
        payment_status: 'pending',
        delivery_address: orderType === 'delivery' ? deliveryAddress : null,
        special_instructions: specialInstructions || null,
      }

      console.log('Placing order with data:', orderData)

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderData)
        .select()
        .single()

      if (orderError) {
        console.error('Order error details:', orderError)
        throw orderError
      }

      // Create order items
      const orderItems = cartItems.map(item => ({
        order_id: order.id,
        menu_item_id: item.id,
        quantity: item.quantity,
        price: item.price,
        special_instructions: item.specialInstructions || null,
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      // Generate receipt
      const receiptNumber = generateOrderNumber()
      await supabase
        .from('receipts')
        .insert({
          order_id: order.id,
          receipt_number: receiptNumber,
        })

      // If dine-in, update table status
      if (orderType === 'dine_in' && tableId) {
        await supabase
          .from('tables')
          .update({ status: 'occupied' })
          .eq('id', tableId)
      }

      toast.success('Order placed successfully!')
      sessionStorage.removeItem('cart')
      router.push(`/order-confirmation?id=${order.id}`)
    } catch (error: any) {
      console.error('Order error:', error)
      toast.error(error.message || 'Failed to place order')
    } finally {
      setLoading(false)
    }
  }

  // Rest of the component remains the same...
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.quantity}x {item.name}</span>
                      <span>{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-3 mt-3">
                    <div className="flex justify-between font-bold">
                      <span>Total</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Type Info */}
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-lg">Order Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-gray-500" />
                    <span className="capitalize">
                      {orderType === 'dine_in' ? 'Dine-In' : 
                       orderType === 'pickup' ? 'Pickup' : 
                       'Delivery'}
                    </span>
                  </div>
                  {orderType === 'delivery' && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-5 h-5 text-gray-500 mt-1" />
                      <input
                        type="text"
                        placeholder="Enter delivery address"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="flex-1 px-3 py-1 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* User Info Display */}
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-lg">Customer Information</CardTitle>
              </CardHeader>
              <CardContent>
                {user ? (
                  <div className="space-y-1">
                    <p className="text-sm">
                      <span className="text-gray-600">Name:</span>{' '}
                      <span className="font-medium">{user.name || user.email}</span>
                    </p>
                    <p className="text-sm">
                      <span className="text-gray-600">Email:</span>{' '}
                      <span className="font-medium">{user.email}</span>
                    </p>
                  </div>
                ) : (
                  <div className="text-yellow-600 text-sm">
                    ⚠️ Please login to place an order
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {['cash', 'card', 'gcash', 'maya'].map((method) => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method as PaymentMethod)}
                      className={`p-3 border rounded-lg text-center transition-colors ${
                        paymentMethod === method
                          ? 'border-blue-500 bg-blue-50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        {method === 'cash' && <Wallet className="w-6 h-6" />}
                        {method === 'card' && <CreditCard className="w-6 h-6" />}
                        {method === 'gcash' && (
                          <span className="text-lg font-bold text-blue-500">GCash</span>
                        )}
                        {method === 'maya' && (
                          <span className="text-lg font-bold text-purple-500">Maya</span>
                        )}
                        <span className="text-sm capitalize">{method}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Special Instructions
                  </label>
                  <textarea
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Any special requests?"
                  />
                </div>

                <Button
                  onClick={handlePlaceOrder}
                  className="w-full"
                  size="lg"
                  disabled={loading || cartItems.length === 0 || !user}
                >
                  {!user ? 'Login to Place Order' : loading ? 'Placing Order...' : 'Place Order'}
                </Button>

                {!user && (
                  <Button
                    onClick={() => router.push('/online-order')}
                    variant="outline"
                    className="w-full"
                  >
                    Go to Login
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}