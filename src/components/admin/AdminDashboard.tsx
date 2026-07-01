'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPrice } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Users,
  Utensils,
  Calendar,
  ArrowUp,
  ArrowDown,
  Package,
  Clock,
  Star,
  Award,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Order {
  id: string
  user_id: string
  total_amount: number
  status: string
  payment_status: string
  created_at: string
  order_items?: any[]
}

interface MenuItemSales {
  id: string
  name: string
  category: string
  total_sold: number
  total_revenue: number
  image_url?: string
}

interface DailyStats {
  date: string
  orders: number
  revenue: number
}

export function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [totalOrders, setTotalOrders] = useState(0)
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [averageOrderValue, setAverageOrderValue] = useState(0)
  const [bestSellers, setBestSellers] = useState<MenuItemSales[]>([])
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([])
  const [monthlyRevenue, setMonthlyRevenue] = useState(0)
  const [lastMonthRevenue, setLastMonthRevenue] = useState(0)
  const [growthPercentage, setGrowthPercentage] = useState(0)
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'year'>('month')
  const [categorySales, setCategorySales] = useState<{ category: string; total: number }[]>([])

  useEffect(() => {
    fetchDashboardData()
  }, [period])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Get date ranges
      const now = new Date()
      let startDate = new Date()
      
      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          startDate = new Date(now)
          startDate.setDate(now.getDate() - 7)
          break
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1)
          break
      }

      const startDateStr = startDate.toISOString()
      
      // Fetch orders for the period
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            quantity,
            price,
            menu_items (
              id,
              name,
              category,
              image_url
            )
          )
        `)
        .gte('created_at', startDateStr)
        .order('created_at', { ascending: false })

      if (ordersError) throw ordersError

      // Calculate total revenue
      const completedOrders = orders?.filter(o => o.status === 'completed' || o.payment_status === 'paid') || []
      const revenue = completedOrders.reduce((sum, o) => sum + o.total_amount, 0)
      setTotalRevenue(revenue)

      // Total orders
      setTotalOrders(orders?.length || 0)

      // Get unique customers
      const uniqueCustomers = new Set(orders?.map(o => o.user_id) || [])
      setTotalCustomers(uniqueCustomers.size)

      // Total menu items sold
      let totalItemsSold = 0
      orders?.forEach(order => {
        order.order_items?.forEach((item: any) => {
          totalItemsSold += item.quantity || 0
        })
      })
      setTotalItems(totalItemsSold)

      // Average order value
      const completedCount = completedOrders.length
      setAverageOrderValue(completedCount > 0 ? revenue / completedCount : 0)

      // Best sellers
      const itemSales: Record<string, MenuItemSales> = {}
      orders?.forEach(order => {
        order.order_items?.forEach((item: any) => {
          const menuItem = item.menu_items
          if (menuItem) {
            if (!itemSales[menuItem.id]) {
              itemSales[menuItem.id] = {
                id: menuItem.id,
                name: menuItem.name,
                category: menuItem.category || 'Uncategorized',
                total_sold: 0,
                total_revenue: 0,
                image_url: menuItem.image_url
              }
            }
            itemSales[menuItem.id].total_sold += item.quantity || 0
            itemSales[menuItem.id].total_revenue += (item.price * item.quantity) || 0
          }
        })
      })

      const sortedBestSellers = Object.values(itemSales)
        .sort((a, b) => b.total_sold - a.total_sold)
        .slice(0, 10)
      setBestSellers(sortedBestSellers)

      // Category sales
      const categoryTotals: Record<string, number> = {}
      Object.values(itemSales).forEach(item => {
        if (!categoryTotals[item.category]) {
          categoryTotals[item.category] = 0
        }
        categoryTotals[item.category] += item.total_revenue
      })
      setCategorySales(
        Object.entries(categoryTotals)
          .map(([category, total]) => ({ category, total }))
          .sort((a, b) => b.total - a.total)
      )

      // Recent orders
      setRecentOrders(orders?.slice(0, 10) || [])

      // Daily stats for the period
      const dailyData: Record<string, { orders: number; revenue: number }> = {}
      orders?.forEach(order => {
        const date = new Date(order.created_at).toLocaleDateString()
        if (!dailyData[date]) {
          dailyData[date] = { orders: 0, revenue: 0 }
        }
        dailyData[date].orders += 1
        if (order.status === 'completed' || order.payment_status === 'paid') {
          dailyData[date].revenue += order.total_amount
        }
      })

      const dailyStatsArray = Object.entries(dailyData)
        .map(([date, stats]) => ({ date, ...stats }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      setDailyStats(dailyStatsArray)

      // Calculate monthly revenue and growth
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

      const { data: currentMonthOrders } = await supabase
        .from('orders')
        .select('total_amount')
        .gte('created_at', currentMonthStart.toISOString())
        .in('status', ['completed'])
        .in('payment_status', ['paid'])

      const { data: lastMonthOrders } = await supabase
        .from('orders')
        .select('total_amount')
        .gte('created_at', lastMonthStart.toISOString())
        .lt('created_at', lastMonthEnd.toISOString())
        .in('status', ['completed'])
        .in('payment_status', ['paid'])

      const currentMonthRevenue = currentMonthOrders?.reduce((sum, o) => sum + o.total_amount, 0) || 0
      const lastMonthRevenueTotal = lastMonthOrders?.reduce((sum, o) => sum + o.total_amount, 0) || 0

      setMonthlyRevenue(currentMonthRevenue)
      setLastMonthRevenue(lastMonthRevenueTotal)
      setGrowthPercentage(
        lastMonthRevenueTotal > 0 
          ? ((currentMonthRevenue - lastMonthRevenueTotal) / lastMonthRevenueTotal) * 100 
          : 0
      )

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'confirmed': return 'bg-blue-100 text-blue-800'
      case 'preparing': return 'bg-purple-100 text-purple-800'
      case 'ready': return 'bg-green-100 text-green-800'
      case 'completed': return 'bg-gray-100 text-gray-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Admin Dashboard</h2>
          <p className="text-sm text-gray-500">
            Overview of your restaurant's performance
          </p>
        </div>
        <div className="flex gap-2">
          {['today', 'week', 'month', 'year'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">{formatPrice(totalRevenue)}</p>
                {growthPercentage !== 0 && (
                  <p className={`text-xs ${growthPercentage > 0 ? 'text-green-500' : 'text-red-500'} flex items-center gap-1`}>
                    {growthPercentage > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                    {Math.abs(growthPercentage).toFixed(1)}% vs last month
                  </p>
                )}
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="text-2xl font-bold text-blue-600">{totalOrders}</p>
                <p className="text-xs text-gray-500">Avg. {formatPrice(averageOrderValue)} per order</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <ShoppingBag className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Customers</p>
                <p className="text-2xl font-bold text-purple-600">{totalCustomers}</p>
                <p className="text-xs text-gray-500">Unique customers</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Items Sold</p>
                <p className="text-2xl font-bold text-orange-600">{totalItems}</p>
                <p className="text-xs text-gray-500">Total menu items sold</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-full">
                <Utensils className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Revenue & Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-500" />
              Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">This Month</span>
                <span className="text-2xl font-bold text-green-600">{formatPrice(monthlyRevenue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Last Month</span>
                <span className="text-2xl font-bold text-blue-600">{formatPrice(lastMonthRevenue)}</span>
              </div>
              <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Growth</span>
                  <span className={`text-sm font-bold ${growthPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {growthPercentage >= 0 ? '+' : ''}{growthPercentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <PieChart className="w-5 h-5 text-purple-500" />
              Category Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {categorySales.slice(0, 5).map((cat) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{cat.category}</span>
                  <span className="text-sm font-bold">{formatPrice(cat.total)}</span>
                </div>
              ))}
              {categorySales.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">No category data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Best Sellers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            Best Sellers
          </CardTitle>
        </CardHeader>
        <CardContent>
          {bestSellers.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No sales data available</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bestSellers.slice(0, 6).map((item, index) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  {item.image_url ? (
                    <img 
                      src={item.image_url} 
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                      <Utensils className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{item.name}</p>
                      <span className="text-xs font-bold text-orange-500">#{index + 1}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>Sold: {item.total_sold}x</span>
                      <span>{formatPrice(item.total_revenue)}</span>
                    </div>
                    <p className="text-xs text-gray-400">{item.category}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daily Stats Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-500" />
            Daily Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="flex gap-4 min-w-max">
              {dailyStats.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No daily data available</p>
              ) : (
                dailyStats.slice(-14).map((day) => (
                  <div key={day.date} className="flex flex-col items-center gap-1">
                    <div className="w-12 h-24 bg-gray-100 rounded-lg relative overflow-hidden">
                      <div 
                        className="absolute bottom-0 left-0 right-0 bg-purple-500 rounded-lg transition-all duration-500"
                        style={{ 
                          height: `${Math.min((day.revenue / Math.max(...dailyStats.map(d => d.revenue))) * 100, 100)}%`,
                          opacity: 0.8
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">{day.date}</span>
                    <span className="text-xs font-bold">{day.orders}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-500" />
            Recent Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No recent orders</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">#{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                    <span className="font-bold text-blue-600">{formatPrice(order.total_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}