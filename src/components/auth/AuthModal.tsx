'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { X, Eye, EyeOff, AlertCircle, UserCog, ChefHat, User, Mail, Lock, UserPlus, LogIn } from 'lucide-react'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

interface AuthModalProps {
  onClose: () => void
  onSuccess: (user: any) => void
  initialMode?: 'login' | 'register'
  redirectTo?: string
}

export function AuthModal({ onClose, onSuccess, initialMode = 'login', redirectTo }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [role, setRole] = useState<'customer' | 'staff' | 'kitchen' | 'admin'>('customer')
  const router = useRouter()

  useEffect(() => {
    setIsLogin(initialMode === 'login')
    setError(null)
  }, [initialMode])

  // Demo accounts for quick login
  const demoAccounts = [
    { label: 'Customer', email: 'demo@restaurant.com', password: 'demo123456', role: 'customer' as const, icon: User },
    { label: 'Kitchen', email: 'kitchen@restaurant.com', password: 'kitchen123456', role: 'kitchen' as const, icon: ChefHat },
    { label: 'Cashier', email: 'cashier@restaurant.com', password: 'cashier123456', role: 'staff' as const, icon: UserCog },
    { label: 'Admin', email: 'admin@restaurant.com', password: 'admin123456', role: 'admin' as const, icon: UserCog },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (!email || !password) {
      setError('Please fill in all fields')
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        })
        
        if (error) {
          console.error('Login error:', error)
          
          if (error.message.includes('Invalid login credentials')) {
            setAttempts(prev => prev + 1)
            if (attempts >= 2) {
              setError('Invalid email or password. Please check your credentials.')
            } else {
              setError('Invalid email or password. Please try again.')
            }
          } else {
            setError(error.message || 'Login failed. Please try again.')
          }
          setLoading(false)
          return
        }
        
        if (data.user) {
          let userData = data.user
          try {
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .maybeSingle()
            
            if (profileError && profileError.code !== 'PGRST116') {
              console.error('Profile fetch error:', profileError)
            }
            
            if (profile) {
              userData = { ...data.user, ...profile }
              
              // Role-based redirect
              if (profile.role === 'kitchen') {
                router.push('/kitchen')
                onSuccess(userData)
                toast.success(`Welcome ${profile.name || 'back'}!`)
                setError(null)
                onClose()
                return
              } else if (profile.role === 'staff' || profile.role === 'admin') {
                router.push('/cashier')
                onSuccess(userData)
                toast.success(`Welcome ${profile.name || 'back'}!`)
                setError(null)
                onClose()
                return
              } else if (redirectTo) {
                router.push(redirectTo)
              }
            }
          } catch (profileError) {
            console.error('Error fetching profile:', profileError)
          }
          
          onSuccess(userData)
          toast.success(`Welcome ${userData.name || 'back'}!`)
          setError(null)
          onClose()
        }
      } else {
        // Register new user
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password,
          options: {
            data: {
              name: name || email.split('@')[0],
              role: role,
            },
          },
        })
        
        if (error) {
          console.error('Signup error:', error)
          
          if (error.message.includes('User already registered')) {
            setError('An account with this email already exists. Please login instead.')
          } else {
            setError(error.message || 'Registration failed. Please try again.')
          }
          setLoading(false)
          return
        }
        
        if (data.user) {
          toast.success('Account created successfully! Please check your email to confirm.')
          
          try {
            await supabase
              .from('users')
              .insert({
                id: data.user.id,
                email: data.user.email,
                name: name || data.user.email?.split('@')[0] || 'Customer',
                role: role,
              })
          } catch (insertError) {
            console.error('Error creating profile:', insertError)
          }
          
          onSuccess(data.user)
          setError(null)
          onClose()
        }
      }
    } catch (error: any) {
      console.error('Auth error:', error)
      setError(error.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setError(null)
    setPassword('')
  }

  const fillDemoAccount = (account: typeof demoAccounts[0]) => {
    setEmail(account.email)
    setPassword(account.password)
    if (!isLogin) {
      setRole(account.role)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
        onClick={onClose} 
      />
      
      {/* Modal Content */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto z-10 animate-in fade-in zoom-in duration-200">
        {/* Header with gradient */}
        <div className="sticky top-0 bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                {isLogin ? <LogIn className="w-5 h-5 text-white" /> : <UserPlus className="w-5 h-5 text-white" />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  {isLogin ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p className="text-xs text-white/80">
                  {isLogin ? 'Sign in to continue' : 'Join our restaurant community'}
                </p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-white/20 rounded-full transition-colors text-white"
              disabled={loading}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 animate-in slide-in-from-top duration-200">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-red-700">{error}</p>
                {error.includes('Invalid email or password') && (
                  <button 
                    onClick={() => setError(null)}
                    className="text-xs text-red-600 hover:underline mt-1"
                  >
                    Try again
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Full Name <span className="text-gray-400">(Optional)</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                      placeholder="Enter your name"
                      disabled={loading}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all bg-white"
                    disabled={loading}
                  >
                    <option value="customer">Customer</option>
                    <option value="staff">Staff</option>
                    <option value="kitchen">Kitchen</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  placeholder="your@email.com"
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  placeholder={isLogin ? 'Enter your password' : 'Min 6 characters'}
                  required
                  disabled={loading}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white py-2.5 rounded-xl font-medium transition-all shadow-lg hover:shadow-xl"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                  {isLogin ? 'Logging in...' : 'Creating account...'}
                </span>
              ) : (
                isLogin ? 'Sign In' : 'Create Account'
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={switchMode}
              className="text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors"
              disabled={loading}
            >
              {isLogin 
                ? "Don't have an account? Sign up" 
                : "Already have an account? Login"}
            </button>
          </div>

          {/* Demo Accounts */}
          {isLogin && (
            <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
              <p className="text-xs font-medium text-gray-500 text-center mb-3 uppercase tracking-wider">
                🚀 Quick Login
              </p>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((account) => {
                  const Icon = account.icon
                  return (
                    <button
                      key={account.label}
                      onClick={() => fillDemoAccount(account)}
                      className="px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-orange-300 transition-all flex items-center justify-center gap-2 group"
                    >
                      <Icon className="w-3 h-3 text-gray-500 group-hover:text-orange-500 transition-colors" />
                      <span className="font-medium text-gray-700 group-hover:text-orange-600 transition-colors">
                        {account.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}