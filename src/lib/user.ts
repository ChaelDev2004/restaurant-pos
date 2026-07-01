import { supabase } from './supabase/client'

export async function getUserProfile(userId: string) {
  try {
    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching profile:', error)
      return null
    }
    
    return profile
  } catch (error) {
    console.error('Error in getUserProfile:', error)
    return null
  }
}

export async function createUserProfile(user: any) {
  try {
    const { data: profile, error } = await supabase
      .from('users')
      .insert({
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.email?.split('@')[0] || 'Customer',
        role: 'customer'
      })
      .select()
      .maybeSingle()
    
    if (error) {
      console.error('Error creating profile:', error)
      return null
    }
    
    return profile
  } catch (error) {
    console.error('Error in createUserProfile:', error)
    return null
  }
}

export async function getOrCreateUserProfile(user: any) {
  // Try to get existing profile
  const profile = await getUserProfile(user.id)
  
  if (profile) {
    return { ...user, ...profile }
  }
  
  // Create new profile
  const newProfile = await createUserProfile(user)
  
  if (newProfile) {
    return { ...user, ...newProfile }
  }
  
  return user
}