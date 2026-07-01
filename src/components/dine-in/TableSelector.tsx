'use client'

import { cn } from '@/lib/utils'
import { Users, Clock, AlertCircle, CheckCircle } from 'lucide-react'

export interface Table {
  id: string
  table_number: number
  capacity: number
  status: 'available' | 'occupied' | 'reserved' | 'cleaning'
}

interface TableSelectorProps {
  table: Table
  selected: boolean
  onSelect: (table: Table) => void
}

export function TableSelector({ table, selected, onSelect }: TableSelectorProps) {
  const statusColors = {
    available: 'bg-green-100 hover:bg-green-200 border-green-300 hover:border-green-500',
    occupied: 'bg-red-100 border-red-300 cursor-not-allowed opacity-60',
    reserved: 'bg-blue-100 border-blue-300 cursor-not-allowed opacity-60',
    cleaning: 'bg-yellow-100 border-yellow-300 cursor-not-allowed opacity-60',
  }

  const statusText = {
    available: 'Available',
    occupied: 'Occupied',
    reserved: 'Reserved',
    cleaning: 'Cleaning',
  }

  const statusIcons = {
    available: <CheckCircle className="w-4 h-4 text-green-600" />,
    occupied: <Users className="w-4 h-4 text-red-600" />,
    reserved: <Clock className="w-4 h-4 text-blue-600" />,
    cleaning: <AlertCircle className="w-4 h-4 text-yellow-600" />,
  }

  const statusDescriptions = {
    available: 'Available for seating',
    occupied: 'Currently occupied',
    reserved: 'Reserved for another guest',
    cleaning: 'Being cleaned - please wait',
  }

  return (
    <div
      onClick={() => onSelect(table)}
      className={cn(
        'p-4 rounded-lg border-2 transition-all cursor-pointer text-center relative',
        statusColors[table.status],
        selected && 'ring-2 ring-blue-500 ring-offset-2',
        table.status === 'available' && 'hover:shadow-md transform hover:-translate-y-0.5'
      )}
    >
      <div className="text-3xl font-bold">#{table.table_number}</div>
      <div className="flex items-center justify-center gap-1 text-sm text-gray-600 mt-1">
        <Users className="w-4 h-4" />
        <span>{table.capacity} guests</span>
      </div>
      <div className={cn(
        'mt-2 text-xs font-medium flex items-center justify-center gap-1 px-2 py-0.5 rounded-full',
        table.status === 'available' ? 'bg-green-200 text-green-800' :
        table.status === 'occupied' ? 'bg-red-200 text-red-800' :
        table.status === 'reserved' ? 'bg-blue-200 text-blue-800' :
        'bg-yellow-200 text-yellow-800'
      )}>
        {statusIcons[table.status]}
        {statusText[table.status]}
      </div>
      <div className="text-xs text-gray-500 mt-1">
        {statusDescriptions[table.status]}
      </div>
    </div>
  )
}