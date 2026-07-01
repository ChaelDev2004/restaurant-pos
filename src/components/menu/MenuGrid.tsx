'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { MenuItem } from './MenuItem'

interface MenuGridProps {
  onAddToCart: (item: any) => void
}

export function MenuGrid({ onAddToCart }: MenuGridProps) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [categories, setCategories] = useState<string[]>([])

  useEffect(() => {
    fetchMenuItems()
  }, [])

  const fetchMenuItems = async () => {
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('is_available', true)
        .order('category')

      if (error) throw error
      setItems(data || [])
      
      const uniqueCategories = [...new Set(data?.map(item => item.category) || [])]
      setCategories(['all', ...uniqueCategories])
    } catch (error) {
      console.error('Error fetching menu:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = category === 'all' 
    ? items 
    : items.filter(item => item.category === category)

  if (loading) {
    return <div className="text-center py-8">Loading menu...</div>
  }

  return (
    <div>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => (
          <MenuItem key={item.id} item={item} onAddToCart={onAddToCart} />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No items found in this category
        </div>
      )}
    </div>
  )
}