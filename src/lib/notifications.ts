import { supabase } from './supabase/client'

export interface Notification {
  id: string
  user_id: string
  order_id: string
  title: string
  message: string
  type: 'order_status' | 'payment' | 'ready' | 'delivery'
  is_read: boolean
  created_at: string
}

// Define user IDs from your database
const KITCHEN_USER_ID = '12345678-1234-1234-1234-123456789001'
const SYSTEM_USER_ID = '00000000-0000-0000-0000-000000000000'

export async function createNotification(
  userId: string,
  orderId: string,
  title: string,
  message: string,
  type: Notification['type']
) {
  try {
    // Validate inputs
    if (!userId || !orderId || !title || !message || !type) {
      console.error('❌ Missing required fields for notification:', { 
        userId: userId || 'undefined', 
        orderId: orderId || 'undefined', 
        title: title || 'undefined', 
        message: message || 'undefined', 
        type: type || 'undefined' 
      })
      return null
    }

    console.log('📝 Creating notification:', { userId, orderId, title, message, type })

    // First verify the user exists
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('id', userId)
      .maybeSingle()

    if (userError) {
      console.error('❌ Error checking user:', userError)
      return null
    }

    if (!user) {
      console.error(`❌ User with ID ${userId} not found in public.users`)
      // Try to get the kitchen user as fallback
      const { data: kitchenUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', 'kitchen@restaurant.com')
        .maybeSingle()
      
      if (kitchenUser) {
        console.log('✅ Using kitchen user as fallback:', kitchenUser.id)
        // Retry with kitchen user ID
        return createNotification(
          kitchenUser.id,
          orderId,
          title,
          message,
          type
        )
      }
      return null
    }

    console.log('✅ User found:', user.email)

    // Verify the order exists
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, status')
      .eq('id', orderId)
      .maybeSingle()

    if (orderError) {
      console.error('❌ Error checking order:', orderError)
      return null
    }

    if (!order) {
      console.error(`❌ Order with ID ${orderId} not found`)
      return null
    }

    console.log('✅ Order found:', order.id, 'Status:', order.status)

    // Insert notification
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        order_id: orderId,
        title,
        message,
        type,
        is_read: false
      })
      .select()
      .single()

    if (error) {
      console.error('❌ Supabase error creating notification:', error)
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
      
      // If it's a permission error
      if (error.code === '42501') {
        console.warn('⚠️ Permission denied for notifications table.')
        console.warn('To fix, run this SQL in Supabase:')
        console.warn('ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;')
        console.warn('GRANT ALL ON notifications TO anon, authenticated, service_role;')
        return null
      }
      
      // If table doesn't exist
      if (error.code === '42P01') {
        console.warn('⚠️ Notifications table does not exist.')
        console.warn('Please run the SQL to create it.')
        return null
      }
      
      return null
    }
    
    console.log('✅ Notification created successfully:', data)
    return data
  } catch (error) {
    console.error('❌ Error in createNotification:', error)
    return null
  }
}

export async function getNotifications(userId: string) {
  try {
    if (!userId) {
      console.warn('No userId provided to getNotifications')
      return []
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      if (error.code === '42P01') {
        console.warn('⚠️ Notifications table does not exist.')
        return []
      }
      console.error('Error fetching notifications:', error)
      return []
    }
    return data || []
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return []
  }
}

export async function markNotificationAsRead(notificationId: string) {
  try {
    if (!notificationId) {
      console.warn('No notificationId provided to markNotificationAsRead')
      return false
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)

    if (error) {
      if (error.code === '42P01') {
        console.warn('⚠️ Notifications table does not exist.')
        return false
      }
      console.error('Error marking notification as read:', error)
      return false
    }
    return true
  } catch (error) {
    console.error('Error marking notification as read:', error)
    return false
  }
}

export async function markAllNotificationsAsRead(userId: string) {
  try {
    if (!userId) {
      console.warn('No userId provided to markAllNotificationsAsRead')
      return false
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)

    if (error) {
      if (error.code === '42P01') {
        console.warn('⚠️ Notifications table does not exist.')
        return false
      }
      console.error('Error marking all notifications as read:', error)
      return false
    }
    return true
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    return false
  }
}

export async function getUnreadCount(userId: string) {
  try {
    if (!userId) {
      return 0
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: false })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) {
      if (error.code === '42P01') {
        return 0
      }
      console.error('Error getting unread count:', error)
      return 0
    }
    return data?.length || 0
  } catch (error) {
    console.error('Error getting unread count:', error)
    return 0
  }
}

// System notification helper
export async function createSystemNotification(
  orderId: string,
  title: string,
  message: string
) {
  return createNotification(
    SYSTEM_USER_ID,
    orderId,
    title,
    message,
    'order_status'
  )
}

// Kitchen notification helper
export async function createKitchenNotification(
  orderId: string,
  title: string,
  message: string
) {
  return createNotification(
    KITCHEN_USER_ID,
    orderId,
    title,
    message,
    'order_status'
  )
}