'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'

export default function TestPage() {
  const [results, setResults] = useState<any>(null)
  const [error, setError] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    testQueries()
  }, [])

  const testQueries = async () => {
    try {
      // Test 1: Simple query without relations
      console.log('🔍 Test 1: Simple orders query')
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('id, user_id, table_id, order_type, status, total_amount, created_at')
        .order('created_at', { ascending: false })
        .limit(5)

      if (ordersError) {
        console.error('❌ Orders error:', ordersError)
        setError(ordersError)
        setLoading(false)
        return
      }

      console.log('✅ Orders:', orders)

      // Test 2: Check users table
      console.log('🔍 Test 2: Users query')
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, email')
        .limit(5)

      if (usersError) {
        console.error('❌ Users error:', usersError)
      } else {
        console.log('✅ Users:', users)
      }

      // Test 3: Check tables table
      console.log('🔍 Test 3: Tables query')
      const { data: tables, error: tablesError } = await supabase
        .from('tables')
        .select('id, table_number, status')
        .limit(5)

      if (tablesError) {
        console.error('❌ Tables error:', tablesError)
      } else {
        console.log('✅ Tables:', tables)
      }

      setResults({ orders, users, tables })
    } catch (err) {
      console.error('❌ Test error:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Supabase Test</h1>
      
      {error && (
        <div className="bg-red-100 p-4 rounded-lg mb-4">
          <h2 className="text-red-700 font-bold">Error:</h2>
          <pre className="text-sm whitespace-pre-wrap">
            {JSON.stringify(error, null, 2)}
          </pre>
        </div>
      )}

      {results && (
        <div className="space-y-4">
          <div className="bg-green-100 p-4 rounded-lg">
            <h2 className="font-bold">✅ Connection Successful!</h2>
          </div>
          
          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold">Orders ({results.orders?.length || 0})</h3>
            <pre className="text-sm whitespace-pre-wrap">
              {JSON.stringify(results.orders, null, 2)}
            </pre>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold">Users ({results.users?.length || 0})</h3>
            <pre className="text-sm whitespace-pre-wrap">
              {JSON.stringify(results.users, null, 2)}
            </pre>
          </div>

          <div className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-bold">Tables ({results.tables?.length || 0})</h3>
            <pre className="text-sm whitespace-pre-wrap">
              {JSON.stringify(results.tables, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}