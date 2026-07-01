'use client'

import { useState } from 'react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/utils'
import { Plus, Minus } from 'lucide-react'

interface MenuItemProps {
  item: {
    id: string
    name: string
    description: string
    price: number
    category: string
    image_url?: string
    is_available: boolean
  }
  onAddToCart: (item: any) => void
}

export function MenuItem({ item, onAddToCart }: MenuItemProps) {
  const [quantity, setQuantity] = useState(1)

  const handleAdd = () => {
    onAddToCart({ ...item, quantity })
    setQuantity(1)
  }

  return (
    <Card className="h-full flex flex-col hover:shadow-lg transition-shadow">
      {item.image_url && (
        <div className="relative h-48 w-full overflow-hidden rounded-t-lg">
          <img
            src={item.image_url}
            alt={item.name}
            className="object-cover w-full h-full"
          />
        </div>
      )}
      <CardHeader>
        <CardTitle className="flex justify-between items-start">
          <span className="text-lg">{item.name}</span>
          <span className="text-lg font-bold text-orange-600">
            {formatPrice(item.price)}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-sm text-gray-600">{item.description}</p>
        <p className="text-xs text-gray-400 mt-2">{item.category}</p>
      </CardContent>
      <CardFooter className="flex items-center gap-2">
        <div className="flex items-center gap-2 border rounded-md">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="px-2 py-1 hover:bg-gray-100"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-8 text-center">{quantity}</span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="px-2 py-1 hover:bg-gray-100"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <Button 
          onClick={handleAdd} 
          className="flex-1"
          disabled={!item.is_available}
        >
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  )
}