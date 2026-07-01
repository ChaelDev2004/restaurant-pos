import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { Database } from './database.types'

export const createServerSupabase = () => {
  return createServerComponentClient<Database>({ cookies })
}