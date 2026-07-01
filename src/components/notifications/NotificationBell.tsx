'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead, Notification } from '@/lib/notifications'
import { Bell, X, Check, Clock, ChefHat, CreditCard, Package } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

interface NotificationBellProps {
  userId: string
}

export function NotificationBell({ userId }: NotificationBellProps) {
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Ref to the active channel, so we can guard against double-subscribing
  // (e.g. React Strict Mode double-invoking effects in dev) and always
  // clean up with removeChannel rather than relying on unsubscribe() timing.
  const notificationsChannelRef = useRef<any>(null)

  useEffect(() => {
    if (!userId) return

    // Local instance id makes the channel name unique even if this effect
    // somehow runs twice back-to-back before cleanup (e.g. React Strict Mode
    // in dev), so two channel() calls never collide on the same name.
    let isCurrent = true

    console.log('🔔 NotificationBell mounted for user:', userId)
    fetchNotifications()

    // If a channel from a previous run is still hanging around (Strict Mode
    // double-invoke, fast refresh, etc.), tear it down before creating a new one.
    if (notificationsChannelRef.current) {
      supabase.removeChannel(notificationsChannelRef.current)
      notificationsChannelRef.current = null
    }

    try {
      // Unique name per mount/user avoids "cannot add callbacks after subscribe()"
      // errors caused by reusing a channel name that's still subscribed/closing.
      const channelName = `notifications-channel-${userId}-${Date.now()}-${Math.random().toString(36).slice(2)}`

      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            console.log('📨 New notification received:', payload)
            const newNotification = payload.new as Notification
            setNotifications(prev => [newNotification, ...prev])
            setUnreadCount(prev => prev + 1)

            // Show toast notification
            toast.custom((t) => (
              <div
                className={`${
                  t.visible ? 'animate-enter' : 'animate-leave'
                } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
              >
                <div className="flex-1 w-0 p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 pt-0.5">
                      {newNotification.type === 'ready' ? (
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                          <ChefHat className="w-5 h-5 text-green-600" />
                        </div>
                      ) : newNotification.type === 'payment' ? (
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <CreditCard className="w-5 h-5 text-blue-600" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                          <Bell className="w-5 h-5 text-orange-600" />
                        </div>
                      )}
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {newNotification.title}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {newNotification.message}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex border-l border-gray-200">
                  <button
                    onClick={() => {
                      toast.dismiss(t.id)
                      router.push(`/order-confirmation?id=${newNotification.order_id}`)
                    }}
                    className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none"
                  >
                    View
                  </button>
                </div>
              </div>
            ), { duration: 5000 })
          }
        )
        .subscribe()

      if (isCurrent) {
        notificationsChannelRef.current = channel
      } else {
        // This effect instance was already cleaned up before subscribe()
        // resolved (Strict Mode double-invoke) — tear down immediately
        // instead of leaving an orphaned channel subscribed.
        supabase.removeChannel(channel)
      }
    } catch (error) {
      console.error('Error setting up notification subscription:', error)
    }

    return () => {
      isCurrent = false
      if (notificationsChannelRef.current) {
        supabase.removeChannel(notificationsChannelRef.current)
        notificationsChannelRef.current = null
      }
    }
  }, [userId])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchNotifications = async () => {
    if (!userId) {
      console.log('❌ No userId provided')
      setLoading(false)
      return
    }
    
    setLoading(true)
    setError(null)
    try {
      console.log('📥 Fetching notifications for user:', userId)
      const data = await getNotifications(userId)
      console.log('📥 Notifications fetched:', data.length)
      console.log('📥 Notifications data:', data)
      setNotifications(data)
      const unread = data.filter(n => !n.is_read).length
      setUnreadCount(unread)
      console.log('📥 Unread count:', unread)
    } catch (error) {
      console.error('Error fetching notifications:', error)
      setError('Could not load notifications')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id)
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead(userId)
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      )
      setUnreadCount(0)
      toast.success('All notifications marked as read')
    } catch (error) {
      console.error('Error marking all as read:', error)
      toast.error('Could not mark all as read')
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="w-4 h-4" />
      case 'ready':
        return <ChefHat className="w-4 h-4" />
      case 'delivery':
        return <Package className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getColor = (type: string) => {
    switch (type) {
      case 'payment':
        return 'text-blue-600 bg-blue-50'
      case 'ready':
        return 'text-green-600 bg-green-50'
      case 'delivery':
        return 'text-purple-600 bg-purple-50'
      default:
        return 'text-orange-600 bg-orange-50'
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          console.log('🔔 Bell clicked, opening dropdown')
          setIsOpen(!isOpen)
          // Refresh notifications when opening
          if (!isOpen) {
            fetchNotifications()
          }
        }}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 max-h-[500px] bg-white rounded-lg shadow-xl border overflow-hidden z-50">
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="font-medium">Notifications</h3>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  Mark all as read
                </button>
              )}
              <button
                onClick={fetchNotifications}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-y-auto max-h-[400px]">
            {loading ? (
              <div className="p-4 text-center text-gray-500">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
              </div>
            ) : error ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p className="text-red-500">{error}</p>
                <button 
                  onClick={fetchNotifications}
                  className="mt-2 text-sm text-blue-600 hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p>No notifications</p>
                <p className="text-sm">You're all caught up!</p>
              </div>
            ) : (
              <div className="divide-y">
                {notifications.map((notification) => (
                  <div 
                    key={notification.id}
                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                      !notification.is_read ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => {
                      router.push(`/order-confirmation?id=${notification.order_id}`)
                      if (!notification.is_read) {
                        handleMarkAsRead(notification.id)
                      }
                      setIsOpen(false)
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full flex-shrink-0 ${getColor(notification.type)}`}>
                        {getIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm ${!notification.is_read ? 'font-semibold' : ''}`}>
                            {notification.title}
                          </p>
                          {!notification.is_read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5"></span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}