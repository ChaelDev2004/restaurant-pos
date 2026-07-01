// lib/auth.ts
export function getAuthErrorMessage(error: any): string {
    if (!error) return 'An unknown error occurred'
    
    const message = error.message || error.toString()
    
    // Map common error messages to user-friendly messages
    const errorMap: Record<string, string> = {
      'Invalid login credentials': 'Invalid email or password. Please try again.',
      'Email not confirmed': 'Please confirm your email address before logging in.',
      'User already registered': 'An account with this email already exists. Please login instead.',
      'Password should be at least 6 characters': 'Password must be at least 6 characters long.',
      'rate limit': 'Too many login attempts. Please wait a moment and try again.',
      'invalid email': 'Please enter a valid email address.',
    }
    
    for (const [key, value] of Object.entries(errorMap)) {
      if (message.toLowerCase().includes(key.toLowerCase())) {
        return value
      }
    }
    
    return message
  }