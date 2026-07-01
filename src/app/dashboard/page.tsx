'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  LayoutDashboard, 
  Users, 
  ShoppingBag, 
  Utensils, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  PieChart,
  BarChart3,
  LineChart
} from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import toast from 'react-hot-toast'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement,
} from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
)

interface DailyStats {
  date: string
  orders: number
  revenue: number
}

interface CategorySales {
  category: string
  total: number
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [timeframe, setTimeframe] = useState<'7days' | '30days' | '90days'>('7days')
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    totalMenuItems: 0,
    averageOrderValue: 0,
    growthPercentage: 0,
  })
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([])
  const [categorySales, setCategorySales] = useState<CategorySales[]>([])
  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [orderStatusCounts, setOrderStatusCounts] = useState({
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready: 0,
    completed: 0,
    cancelled: 0,
  })

  useEffect(() => {
    checkUser()
    fetchDashboardData()
  }, [timeframe])

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        
        if (profile?.role !== 'admin') {
          router.push('/')
          toast.error('Access denied. Admin only.')
          return
        }
        setUser(profile || user)
      } else {
        router.push('/')
      }
    } catch (error) {
      console.error('Error checking user:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDashboardData = async () => {
    try {
      // Get date range
      const now = new Date()
      let startDate = new Date()
      if (timeframe === '7days') {
        startDate.setDate(now.getDate() - 7)
      } else if (timeframe === '30days') {
        startDate.setDate(now.getDate() - 30)
      } else {
        startDate.setDate(now.getDate() - 90)
      }

      const startDateStr = startDate.toISOString()

      // Get all orders for the period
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
              category
            )
          )
        `)
        .gte('created_at', startDateStr)
        .order('created_at', { ascending: false })

      if (ordersError) throw ordersError

      // Calculate stats
      const completedOrders = orders?.filter(o => o.status === 'completed' || o.payment_status === 'paid') || []
      const revenue = completedOrders.reduce((sum, o) => sum + o.total_amount, 0)
      const totalOrders = orders?.length || 0
      
      // Get unique customers
      const uniqueCustomers = new Set(orders?.map(o => o.user_id) || [])
      
      // Calculate average order value
      const avgOrderValue = completedOrders.length > 0 ? revenue / completedOrders.length : 0

      // Calculate growth (compare to previous period)
      const previousPeriodStart = new Date(startDate)
      previousPeriodStart.setDate(previousPeriodStart.getDate() - (timeframe === '7days' ? 7 : timeframe === '30days' ? 30 : 90))
      const { data: previousOrders } = await supabase
        .from('orders')
        .select('total_amount')
        .gte('created_at', previousPeriodStart.toISOString())
        .lt('created_at', startDateStr)
        .eq('status', 'completed')

      const previousRevenue = previousOrders?.reduce((sum, o) => sum + o.total_amount, 0) || 0
      const growthPercentage = previousRevenue > 0 ? ((revenue - previousRevenue) / previousRevenue) * 100 : 0

      setStats({
        totalOrders,
        totalRevenue: revenue,
        totalCustomers: uniqueCustomers.size,
        totalMenuItems: 0, // Will be fetched separately
        averageOrderValue: avgOrderValue,
        growthPercentage,
      })

      // Calculate daily stats for chart
      const dailyData: Record<string, { orders: number; revenue: number }> = {}
      orders?.forEach(order => {
        const date = new Date(order.created_at).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric' 
        })
        if (!dailyData[date]) {
          dailyData[date] = { orders: 0, revenue: 0 }
        }
        dailyData[date].orders += 1
        if (order.status === 'completed' || order.payment_status === 'paid') {
          dailyData[date].revenue += order.total_amount
        }
      })

      const dailyStatsArray = Object.entries(dailyData)
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => {
          const dateA = new Date(a.date)
          const dateB = new Date(b.date)
          return dateA.getTime() - dateB.getTime()
        })
      setDailyStats(dailyStatsArray)

      // Calculate category sales
      const categoryTotals: Record<string, number> = {}
      orders?.forEach(order => {
        order.order_items?.forEach((item: any) => {
          const category = item.menu_items?.category || 'Uncategorized'
          if (!categoryTotals[category]) {
            categoryTotals[category] = 0
          }
          categoryTotals[category] += item.price * item.quantity
        })
      })
      
      const categoryArray = Object.entries(categoryTotals)
        .map(([category, total]) => ({ category, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6)
      setCategorySales(categoryArray)

      // Get order status counts
      const statusCounts = {
        pending: orders?.filter(o => o.status === 'pending').length || 0,
        confirmed: orders?.filter(o => o.status === 'confirmed').length || 0,
        preparing: orders?.filter(o => o.status === 'preparing').length || 0,
        ready: orders?.filter(o => o.status === 'ready').length || 0,
        completed: orders?.filter(o => o.status === 'completed').length || 0,
        cancelled: orders?.filter(o => o.status === 'cancelled').length || 0,
      }
      setOrderStatusCounts(statusCounts)

      // Get recent orders
      setRecentOrders(orders?.slice(0, 5) || [])

      // Get total menu items
      const { count: menuItemsCount } = await supabase
        .from('menu_items')
        .select('*', { count: 'exact', head: true })
      setStats(prev => ({ ...prev, totalMenuItems: menuItemsCount || 0 }))

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    }
  }

  // Chart data for daily revenue
  const revenueChartData = {
    labels: dailyStats.map(d => d.date),
    datasets: [
      {
        label: 'Revenue',
        data: dailyStats.map(d => d.revenue),
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  }

  // Chart data for daily orders
  const ordersChartData = {
    labels: dailyStats.map(d => d.date),
    datasets: [
      {
        label: 'Orders',
        data: dailyStats.map(d => d.orders),
        borderColor: 'rgb(251, 146, 60)',
        backgroundColor: 'rgba(251, 146, 60, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  }

  // Chart data for category sales (Doughnut)
  const categoryChartData = {
    labels: categorySales.map(c => c.category),
    datasets: [
      {
        data: categorySales.map(c => c.total),
        backgroundColor: [
          'rgba(99, 102, 241, 0.8)',
          'rgba(251, 146, 60, 0.8)',
          'rgba(52, 211, 153, 0.8)',
          'rgba(251, 191, 36, 0.8)',
          'rgba(244, 63, 94, 0.8)',
          'rgba(168, 85, 247, 0.8)',
        ],
        borderWidth: 2,
      },
    ],
  }

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value: any) {
            return '$' + value.toLocaleString()
          },
        },
      },
    },
  }

  const ordersChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  }

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          usePointStyle: true,
          padding: 15,
        },
      },
    },
  }

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    preparing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    ready: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    completed: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400',
    cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: formatPrice(stats.totalRevenue),
      icon: DollarSign,
      color: 'bg-green-500',
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-600 dark:text-green-400',
      change: stats.growthPercentage,
      changeLabel: `vs previous ${timeframe}`,
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: ShoppingBag,
      color: 'bg-blue-500',
      bg: 'bg-blue-100 dark:bg-blue-900/30',
      text: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: 'Average Order Value',
      value: formatPrice(stats.averageOrderValue),
      icon: TrendingUp,
      color: 'bg-purple-500',
      bg: 'bg-purple-100 dark:bg-purple-900/30',
      text: 'text-purple-600 dark:text-purple-400',
    },
    {
      title: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      color: 'bg-indigo-500',
      bg: 'bg-indigo-100 dark:bg-indigo-900/30',
      text: 'text-indigo-600 dark:text-indigo-400',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950 p-4 md:p-8">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <LayoutDashboard className="w-8 h-8 text-purple-500" />
              Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Welcome back, {user?.name || 'Admin'}! Here's what's happening with your restaurant.
            </p>
          </div>
          <div className="flex gap-2">
            {['7days', '30days', '90days'].map((period) => (
              <button
                key={period}
                onClick={() => setTimeframe(period as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  timeframe === period
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                {period === '7days' ? '7 Days' : period === '30days' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat) => (
            <Card key={stat.title} className="border-gray-200 dark:border-gray-800">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stat.value}
                    </p>
                    {stat.change !== undefined && (
                      <div className={`flex items-center gap-1 text-xs mt-1 ${
                        stat.change >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {stat.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(stat.change).toFixed(1)}% {stat.changeLabel}
                      </div>
                    )}
                  </div>
                  <div className={`p-3 rounded-full ${stat.bg}`}>
                    <stat.icon className={`w-6 h-6 ${stat.text}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Revenue Chart */}
          <Card className="border-gray-200 dark:border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <LineChart className="w-5 h-5 text-purple-500" />
                Revenue Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <Line data={revenueChartData} options={chartOptions} />
              </div>
            </CardContent>
          </Card>

          {/* Orders Chart */}
          <Card className="border-gray-200 dark:border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-orange-500" />
                Orders Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <Line data={ordersChartData} options={ordersChartOptions} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Second Row - Category & Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Category Sales */}
          <Card className="border-gray-200 dark:border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChart className="w-5 h-5 text-indigo-500" />
                Sales by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {categorySales.length > 0 ? (
                  <Doughnut data={categoryChartData} options={doughnutOptions} />
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                    No category data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Status Distribution */}
          <Card className="border-gray-200 dark:border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-500" />
                Order Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(orderStatusCounts).map(([status, count]) => (
                  <div key={status} className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status as keyof typeof statusColors]}`}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          status === 'pending' ? 'bg-yellow-500' :
                          status === 'confirmed' ? 'bg-blue-500' :
                          status === 'preparing' ? 'bg-purple-500' :
                          status === 'ready' ? 'bg-green-500' :
                          status === 'completed' ? 'bg-gray-500' :
                          'bg-red-500'
                        }`}
                        style={{ 
                          width: `${stats.totalOrders > 0 ? (count / stats.totalOrders) * 100 : 0}% 
                        `}}
                      />
                    </div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[40px] text-right">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders */}
        <Card className="border-gray-200 dark:border-gray-800">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-gray-500" />
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                No recent orders
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-sm text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                      <th className="pb-3 pr-4">Order ID</th>
                      <th className="pb-3 pr-4">Customer</th>
                      <th className="pb-3 pr-4">Total</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                        <td className="py-3 pr-4 text-sm font-medium text-gray-900 dark:text-white">
                          #{order.id.slice(0, 8)}
                        </td>
                        <td className="py-3 pr-4 text-sm text-gray-600 dark:text-gray-400">
                          {order.users?.name || 'Guest'}
                        </td>
                        <td className="py-3 pr-4 text-sm font-medium text-gray-900 dark:text-white">
                          {formatPrice(order.total_amount)}
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status as keyof typeof statusColors]}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="py-3 text-sm text-gray-500 dark:text-gray-400">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}