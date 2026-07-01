export type Database = {
    public: {
      Tables: {
        users: {
          Row: {
            id: string
            email: string
            name: string
            role: 'customer' | 'staff' | 'kitchen' | 'admin'
            created_at: string
            updated_at: string
          }
          Insert: {
            id?: string
            email: string
            name: string
            role?: 'customer' | 'staff' | 'kitchen' | 'admin'
            created_at?: string
            updated_at?: string
          }
          Update: {
            id?: string
            email?: string
            name?: string
            role?: 'customer' | 'staff' | 'kitchen' | 'admin'
            created_at?: string
            updated_at?: string
          }
        }
        tables: {
          Row: {
            id: string
            table_number: number
            capacity: number
            status: 'available' | 'occupied' | 'reserved' | 'cleaning'
            created_at: string
          }
          Insert: {
            id?: string
            table_number: number
            capacity: number
            status?: 'available' | 'occupied' | 'reserved' | 'cleaning'
            created_at?: string
          }
          Update: {
            id?: string
            table_number?: number
            capacity?: number
            status?: 'available' | 'occupied' | 'reserved' | 'cleaning'
            created_at?: string
          }
        }
        menu_items: {
          Row: {
            id: string
            name: string
            description: string
            price: number
            category: string
            image_url: string | null
            is_available: boolean
            preparation_time: number
            created_at: string
            updated_at: string
          }
          Insert: {
            id?: string
            name: string
            description: string
            price: number
            category: string
            image_url?: string | null
            is_available?: boolean
            preparation_time?: number
            created_at?: string
            updated_at?: string
          }
          Update: {
            id?: string
            name?: string
            description?: string
            price?: number
            category?: string
            image_url?: string | null
            is_available?: boolean
            preparation_time?: number
            created_at?: string
            updated_at?: string
          }
        }
        orders: {
          Row: {
            id: string
            user_id: string
            table_id: string | null
            order_type: 'dine_in' | 'pickup' | 'delivery'
            status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled'
            total_amount: number
            payment_method: 'cash' | 'card' | 'gcash' | 'maya' | null
            payment_status: 'pending' | 'paid' | 'failed'
            delivery_address: string | null
            special_instructions: string | null
            created_at: string
            updated_at: string
          }
          Insert: {
            id?: string
            user_id: string
            table_id?: string | null
            order_type: 'dine_in' | 'pickup' | 'delivery'
            status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled'
            total_amount: number
            payment_method?: 'cash' | 'card' | 'gcash' | 'maya' | null
            payment_status?: 'pending' | 'paid' | 'failed'
            delivery_address?: string | null
            special_instructions?: string | null
            created_at?: string
            updated_at?: string
          }
          Update: {
            id?: string
            user_id?: string
            table_id?: string | null
            order_type?: 'dine_in' | 'pickup' | 'delivery'
            status?: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled'
            total_amount?: number
            payment_method?: 'cash' | 'card' | 'gcash' | 'maya' | null
            payment_status?: 'pending' | 'paid' | 'failed'
            delivery_address?: string | null
            special_instructions?: string | null
            created_at?: string
            updated_at?: string
          }
        }
        order_items: {
          Row: {
            id: string
            order_id: string
            menu_item_id: string
            quantity: number
            price: number
            special_instructions: string | null
            created_at: string
          }
          Insert: {
            id?: string
            order_id: string
            menu_item_id: string
            quantity: number
            price: number
            special_instructions?: string | null
            created_at?: string
          }
          Update: {
            id?: string
            order_id?: string
            menu_item_id?: string
            quantity?: number
            price?: number
            special_instructions?: string | null
            created_at?: string
          }
        }
        receipts: {
          Row: {
            id: string
            order_id: string
            receipt_number: string
            generated_at: string
          }
          Insert: {
            id?: string
            order_id: string
            receipt_number: string
            generated_at?: string
          }
          Update: {
            id?: string
            order_id?: string
            receipt_number?: string
            generated_at?: string
          }
        }
      }
    }
  }