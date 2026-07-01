'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Users, 
  Plus, 
  Minus, 
  Check, 
  Clock,
  AlertCircle,
  Edit,
  Save,
  Trash2,
  RefreshCw,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Table {
  id: string
  table_number: number
  capacity: number
  status: 'available' | 'occupied' | 'reserved' | 'cleaning'
}

interface TableManagementProps {
  onTableUpdate?: () => void
}

export function TableManagement({ onTableUpdate }: TableManagementProps) {
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [editingTable, setEditingTable] = useState<string | null>(null)
  const [editCapacity, setEditCapacity] = useState<number>(0)
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'occupied' | 'reserved' | 'cleaning'>('all')
  const [refreshing, setRefreshing] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTableNumber, setNewTableNumber] = useState<number>(1)
  const [newTableCapacity, setNewTableCapacity] = useState<number>(4)
  
  // Refs to prevent infinite loops
  const isMounted = useRef(true)
  const isUpdating = useRef(false)

  useEffect(() => {
    isMounted.current = true
    fetchTables()
    
    const subscription = supabase
      .channel('table-management')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tables',
        },
        () => {
          if (!isUpdating.current && isMounted.current) {
            fetchTables()
          }
        }
      )
      .subscribe()

    return () => {
      isMounted.current = false
      subscription.unsubscribe()
    }
  }, [])

  const fetchTables = async () => {
    if (isUpdating.current) return
    
    try {
      isUpdating.current = true
      setRefreshing(true)
      
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .order('table_number', { ascending: true })

      if (error) throw error
      
      if (isMounted.current) {
        setTables(data || [])
        if (onTableUpdate && !isUpdating.current) {
          onTableUpdate()
        }
      }
    } catch (error) {
      console.error('Error fetching tables:', error)
      toast.error('Failed to load tables')
    } finally {
      isUpdating.current = false
      if (isMounted.current) {
        setRefreshing(false)
        setLoading(false)
      }
    }
  }

  const updateTableStatus = async (tableId: string, status: string) => {
    if (isUpdating.current) return
    
    try {
      isUpdating.current = true
      const { error } = await supabase
        .from('tables')
        .update({ status })
        .eq('id', tableId)

      if (error) throw error

      const statusMessages: Record<string, string> = {
        available: '✅ Table is now available',
        occupied: '🔴 Table marked as occupied',
        reserved: '🔵 Table reserved for customer',
        cleaning: '🧹 Table is being cleaned'
      }

      toast.success(statusMessages[status] || `Table status updated to ${status}`)
      await fetchTables()
    } catch (error) {
      console.error('Error updating table status:', error)
      toast.error('Failed to update table status')
    } finally {
      isUpdating.current = false
    }
  }

  const updateTableCapacity = async (tableId: string, newCapacity: number) => {
    if (newCapacity < 1) {
      toast.error('Capacity must be at least 1')
      return
    }

    if (isUpdating.current) return
    
    try {
      isUpdating.current = true
      const { error } = await supabase
        .from('tables')
        .update({ capacity: newCapacity })
        .eq('id', tableId)

      if (error) throw error

      toast.success('Table capacity updated!')
      setEditingTable(null)
      await fetchTables()
    } catch (error) {
      console.error('Error updating table capacity:', error)
      toast.error('Failed to update table capacity')
    } finally {
      isUpdating.current = false
    }
  }

  const handleAddTable = async () => {
    if (isUpdating.current) return
    
    // Validate table number
    if (tables.some(t => t.table_number === newTableNumber)) {
      toast.error(`Table ${newTableNumber} already exists!`)
      return
    }

    try {
      isUpdating.current = true
      const { error } = await supabase
        .from('tables')
        .insert({
          table_number: newTableNumber,
          capacity: newTableCapacity,
          status: 'available'
        })

      if (error) throw error

      toast.success(`Table ${newTableNumber} added with capacity ${newTableCapacity}!`)
      setShowAddModal(false)
      setNewTableNumber(tables.length > 0 ? Math.max(...tables.map(t => t.table_number)) + 1 : 1)
      setNewTableCapacity(4)
      await fetchTables()
    } catch (error) {
      console.error('Error adding table:', error)
      toast.error('Failed to add table')
    } finally {
      isUpdating.current = false
    }
  }

  const deleteTable = async (tableId: string, tableNumber: number) => {
    if (!confirm(`Are you sure you want to delete Table ${tableNumber}?`)) return
    if (isUpdating.current) return

    try {
      isUpdating.current = true
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', tableId)

      if (error) throw error

      toast.success(`Table ${tableNumber} deleted`)
      await fetchTables()
    } catch (error) {
      console.error('Error deleting table:', error)
      toast.error('Failed to delete table')
    } finally {
      isUpdating.current = false
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'occupied':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'reserved':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'cleaning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available':
        return <Check className="w-4 h-4" />
      case 'occupied':
        return <Users className="w-4 h-4" />
      case 'reserved':
        return <Clock className="w-4 h-4" />
      case 'cleaning':
        return <AlertCircle className="w-4 h-4" />
      default:
        return <AlertCircle className="w-4 h-4" />
    }
  }

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'available':
        return '🟢'
      case 'occupied':
        return '🔴'
      case 'reserved':
        return '🔵'
      case 'cleaning':
        return '🟡'
      default:
        return '⚪'
    }
  }

  const filteredTables = filterStatus === 'all' 
    ? tables 
    : tables.filter(table => table.status === filterStatus)

  const statusCounts = {
    all: tables.length,
    available: tables.filter(t => t.status === 'available').length,
    occupied: tables.filter(t => t.status === 'occupied').length,
    reserved: tables.filter(t => t.status === 'reserved').length,
    cleaning: tables.filter(t => t.status === 'cleaning').length,
  }

  const handleRefresh = () => {
    if (!isUpdating.current) {
      fetchTables()
    }
  }

  // Find the next available table number
  const getNextTableNumber = () => {
    if (tables.length === 0) return 1
    const maxNumber = Math.max(...tables.map(t => t.table_number))
    return maxNumber + 1
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Table Management</h2>
          <p className="text-sm text-gray-500">
            Manage table availability and status
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            onClick={() => {
              setNewTableNumber(getNextTableNumber())
              setNewTableCapacity(4)
              setShowAddModal(true)
            }} 
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Table
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div
            key={status}
            className={`p-3 rounded-lg border text-center cursor-pointer transition-all ${
              filterStatus === status 
                ? 'bg-blue-50 border-blue-500 shadow-md' 
                : 'bg-white hover:bg-gray-50 border-gray-200'
            }`}
            onClick={() => setFilterStatus(status as typeof filterStatus)}
          >
            <div className="text-2xl font-bold">{count}</div>
            <div className="text-xs text-gray-500 capitalize flex items-center justify-center gap-1">
              {status !== 'all' && getStatusEmoji(status)}
              {status}
            </div>
          </div>
        ))}
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {filteredTables.map((table) => (
          <Card 
            key={table.id} 
            className={`relative overflow-hidden transition-all hover:shadow-lg ${
              filterStatus === 'all' || filterStatus === table.status
                ? 'opacity-100'
                : 'opacity-50'
            }`}
          >
            <div className={`absolute top-0 left-0 right-0 h-1 ${
              table.status === 'available' ? 'bg-green-500' :
              table.status === 'occupied' ? 'bg-red-500' :
              table.status === 'reserved' ? 'bg-blue-500' :
              'bg-yellow-500'
            }`} />
            
            <CardContent className="p-4">
              <div className="text-center">
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(table.status)}`}>
                    {getStatusEmoji(table.status)} {table.status.toUpperCase()}
                  </span>
                  {editingTable === table.id ? (
                    <button
                      onClick={() => {
                        updateTableCapacity(table.id, editCapacity)
                      }}
                      className="text-green-600 hover:text-green-800"
                    >
                      <Save className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingTable(table.id)
                        setEditCapacity(table.capacity)
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                <div className="text-3xl font-bold mb-1">
                  #{table.table_number}
                </div>
                
                {editingTable === table.id ? (
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <button
                      onClick={() => setEditCapacity(Math.max(1, editCapacity - 1))}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-bold">{editCapacity}</span>
                    <button
                      onClick={() => setEditCapacity(Math.min(10, editCapacity + 1))}
                      className="p-1 hover:bg-gray-100 rounded"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 mb-3">
                    <Users className="w-4 h-4 inline mr-1" />
                    Capacity: {table.capacity}
                  </div>
                )}

                <div className="flex flex-wrap gap-1 justify-center">
                  {table.status !== 'available' && (
                    <button
                      onClick={() => updateTableStatus(table.id, 'available')}
                      className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                    >
                      Available
                    </button>
                  )}
                  {table.status !== 'occupied' && (
                    <button
                      onClick={() => updateTableStatus(table.id, 'occupied')}
                      className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                    >
                      Occupied
                    </button>
                  )}
                  {table.status !== 'reserved' && (
                    <button
                      onClick={() => updateTableStatus(table.id, 'reserved')}
                      className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                    >
                      Reserve
                    </button>
                  )}
                  {table.status !== 'cleaning' && (
                    <button
                      onClick={() => updateTableStatus(table.id, 'cleaning')}
                      className="px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200 transition-colors"
                    >
                      Clean
                    </button>
                  )}
                </div>

                <button
                  onClick={() => deleteTable(table.id, table.table_number)}
                  className="mt-2 text-xs text-red-500 hover:text-red-700 transition-colors"
                >
                  <Trash2 className="w-3 h-3 inline" /> Delete
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Table Modal */}
     {/* Add Table Modal */}
{showAddModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    {/* Backdrop with proper opacity */}
    <div 
      className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
      onClick={() => setShowAddModal(false)} 
    />
    
    {/* Modal Content */}
    <div className="relative bg-white rounded-lg shadow-2xl w-full max-w-md p-6 z-10 animate-in fade-in zoom-in duration-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold">Add New Table</h3>
        <button
          onClick={() => setShowAddModal(false)}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Table Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Table Number
          </label>
          <input
            type="number"
            min="1"
            value={newTableNumber}
            onChange={(e) => setNewTableNumber(parseInt(e.target.value) || 1)}
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-400 mt-1">
            {tables.some(t => t.table_number === newTableNumber) 
              ? '⚠️ This table number already exists!' 
              : 'Enter a unique table number'}
          </p>
        </div>

        {/* Capacity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Capacity (1-10)
          </label>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setNewTableCapacity(Math.max(1, newTableCapacity - 1))}
              className="p-2 border rounded hover:bg-gray-100 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-2xl font-bold w-12 text-center">
              {newTableCapacity}
            </span>
            <button
              onClick={() => setNewTableCapacity(Math.min(10, newTableCapacity + 1))}
              className="p-2 border rounded hover:bg-gray-100 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Min: 1</span>
            <span>Max: 10</span>
          </div>
        </div>

        <div className="flex gap-2 pt-4 border-t">
          <Button
            onClick={handleAddTable}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            disabled={tables.some(t => t.table_number === newTableNumber)}
          >
            Add Table
          </Button>
          <Button
            onClick={() => setShowAddModal(false)}
            variant="outline"
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  </div>
)}
    </div>
  )
}