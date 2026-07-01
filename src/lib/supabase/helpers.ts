import { supabase } from './client'

export async function safeQuery<T>(
  table: string,
  query: any,
  errorMessage: string = 'Query failed'
): Promise<{ data: T | null; error: any }> {
  try {
    const result = await query
    if (result.error) {
      console.error(`❌ ${errorMessage}:`, result.error)
      return { data: null, error: result.error }
    }
    return { data: result.data, error: null }
  } catch (err) {
    console.error(`❌ ${errorMessage}:`, err)
    return { data: null, error: err }
  }
}

export async function safeSingle<T>(
  table: string,
  column: string,
  value: string
): Promise<{ data: T | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq(column, value)
      .maybeSingle()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found
      console.error(`❌ Error fetching from ${table}:`, error)
      return { data: null, error }
    }
    return { data, error: null }
  } catch (err) {
    console.error(`❌ Error in safeSingle:`, err)
    return { data: null, error: err }
  }
}