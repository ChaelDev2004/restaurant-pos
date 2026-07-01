"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  Home, 
  User, 
  Calendar, 
  Zap, 
  CreditCard, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  Utensils, 
  ChefHat, 
  ShoppingBag, 
  LogOut, 
  UserCircle,
  Info
} from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import toast from "react-hot-toast"

// Helper component for navigation links
const NavLink = ({ href, icon: Icon, label, onClick }: { href?: string; icon: React.ComponentType<{ className?: string }>; label: string; onClick?: () => void }) => {
  const content = (
    <span className="group flex items-center gap-1.5 text-sm font-medium text-foreground/70 hover:text-foreground transition-colors whitespace-nowrap">
      <Icon className="w-4 h-4 opacity-70 group-hover:opacity-100" />
      <span>{label}</span>
    </span>
  )

  if (onClick) {
    return <button onClick={onClick} className="cursor-pointer">{content}</button>
  }

  return <Link href={href || "#"}>{content}</Link>
}

// Simple Theme Toggle for Mobile
const MobileThemeToggle = () => {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="w-9 h-9" />

  const isDark = (theme === 'dark' || resolvedTheme === 'dark')

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-foreground/5 transition-colors text-foreground/70 hover:text-foreground"
      aria-label="Toggle theme"
    >
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  )
}

export function NotchNavbar({ className, ...props }: React.HTMLAttributes<HTMLElement> & { logo?: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        setUser(profile || user)
      }
    } catch (error) {
      console.error('Error checking user:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      toast.success('Logged out successfully')
      router.push('/')
    } catch (error) {
      console.error('Error logging out:', error)
      toast.error('Failed to logout')
    }
  }

  const isStaff = user && (user.role === 'staff' || user.role === 'admin' || user.role === 'cashier')
  const isKitchen = user && user.role === 'kitchen'

  // Navigation items configuration based on user role
  const getNavItems = () => {
    const baseItems = {
      left: [
        { label: "Home", href: "/", icon: Home },
        { label: "Dine-In", href: "/dine-in", icon: Utensils },
        { label: "Online Order", href: "/online-order", icon: ShoppingBag },
        { label: "About   ", href: "/about", icon: Info },
      ],
      right: [] as { label: string; href: string; icon: any }[]
    }

    // Add Kitchen link for kitchen users and staff
    if (isKitchen || isStaff) {
      baseItems.right.push({ label: "Kitchen", href: "/kitchen", icon: ChefHat })
    }

    // Add Cashier link for staff/admin/cashier
    if (isStaff) {
      baseItems.right.push({ label: "Cashier", href: "/cashier", icon: CreditCard })
    }

    return baseItems
  }

  const items = getNavItems()

  return (
    <>
      <header className={cn("fixed top-0 inset-x-0 z-50 h-16 flex px-0", className)} {...props}>
        
        {/* Left Side Bar - Flexible width with logo */}
        <div className="flex-1 h-10 bg-zinc-50 dark:bg-black z-20 relative min-w-0 flex items-end pb-2 px-4">
          {/* Logo - Top Left */}
          <Link href="/" className="flex items-center gap-2 group shrink-0 ">
            <img
              src="https://cdn.corenexis.com/f/qRPm0OnXnzX.png"
              alt="Blanc Blanc Cafe"
              className="object-contain transition-transform duration-300 group-hover:scale-105"
              style={{ width: '28px', height: '28px' }}
            />
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-bold text-gray-900 dark:text-white tracking-tight" style={{ fontFamily: 'var(--font-playfair)' }}>
                Blanc 
              </span>
              <span className="text-[8px] text-gray-500 dark:text-gray-400 tracking-widest uppercase font-medium">
                Cafe
              </span>
            </div>
          </Link>
          
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
          </svg>
        </div>

        {/* Responsive Notch Container - 3 Slices */}
        <div className="flex h-16 relative z-10 shrink-0 -ml-px">
          
          {/* Left Slice (Corner) */}
          <div className="w-[50px] h-full relative shrink-0">
            <div className="absolute inset-0 bg-zinc-50 dark:bg-black" style={{ clipPath: "path('M0 0 H50 V64 C25 64 25 40 0 40 Z')" }} />
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 50 64">
              <path d="M0 39.5 C25 39.5 25 63.5 50 63.5" fill="none" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
              <path d="M0 36.5 C25 36.5 25 60.5 50 60.5" fill="none" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
            </svg>
          </div>

          {/* Center Slice (Flexible Content Area) */}
          <div className="flex-1 h-full relative min-w-0 -ml-px">
             <div className="absolute inset-0 bg-zinc-50 dark:bg-black">
                 <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                   <line x1="0" y1="63.5" x2="100%" y2="63.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
                   <line x1="0" y1="60.5" x2="100%" y2="60.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
                 </svg>
             </div>

             <div className="relative w-full h-full flex items-end justify-between pb-2 px-4 md:px-8">
               
               {/* Desktop Left Nav - evenly spaced */}
               <nav className="hidden md:flex gap-6 lg:gap-8 mb-1 shrink-0 ml-4">
                {items.left.map(item => (
                  <NavLink key={item.label} {...item} />
                ))}
              </nav>

              {/* Mobile Menu Button (Left) */}
              <button 
                className="md:hidden mb-1 p-1 text-foreground/70 hover:text-foreground transition-colors"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Center spacer - pushes nav items apart */}
              <div className="flex-1 hidden md:block" />

              {/* Desktop Right Nav - evenly spaced */}
              <nav className="hidden md:flex gap-6 lg:gap-8 items-center shrink-0">
                {items.right.map(item => (
                  <NavLink key={item.label} {...item} />
                ))}
                
                <div className="flex gap-4 pl-4 border-l border-foreground/10 shrink-0 items-center">
                  {!loading && (
                    <>
                      {user ? (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <UserCircle className="w-4 h-4 text-foreground/70" />
                            <span className="text-sm font-medium text-foreground/70 hidden sm:block">
                              {user.name || user.email?.split('@')[0]}
                            </span>
                          </div>
                          <button
                            onClick={handleLogout}
                            className="text-sm font-medium text-red-500 hover:text-red-600 transition-colors flex items-center gap-1"
                          >
                            <LogOut className="w-3 h-3" />
                            <span className="hidden sm:inline">Logout</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => router.push('/online-order')}
                            className="text-sm font-medium text-foreground/70 hover:text-foreground transition-colors whitespace-nowrap"
                          >
                            Login
                          </button>
                          <button
                            onClick={() => router.push('/online-order')}
                            className="px-3 py-1.5 text-sm font-medium text-background bg-foreground rounded-2xl hover:bg-foreground/90 transition-colors shadow-sm shadow-foreground/10 whitespace-nowrap"
                          >
                            Sign up
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </nav>

              {/* Mobile Right Actions */}
              <div className="md:hidden flex items-center gap-2 mb-1">
                <MobileThemeToggle />
              </div>

             </div>
          </div>

          {/* Right Slice (Corner) */}
          <div className="w-[50px] h-full relative shrink-0 -ml-px">
            <div className="absolute inset-0 bg-zinc-50 dark:bg-black" style={{ clipPath: "path('M0 0 H50 V40 C25 40 25 64 0 64 Z')" }} />
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 50 64">
              <path d="M0 63.5 C25 63.5 25 39.5 50 39.5" fill="none" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
              <path d="M0 60.5 C25 60.5 25 36.5 50 36.5" fill="none" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
            </svg>
          </div>

        </div>

        {/* Right Side Bar - Flexible width */}
        <div className="flex-1 h-10 bg-zinc-50 dark:bg-black z-20 relative min-w-0 -ml-px">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="currentColor" strokeOpacity={0.05} strokeWidth={0.5} className="text-foreground" />
          </svg>
        </div>

      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-16 z-40 bg-zinc-50 dark:bg-black border-b border-foreground/5 p-4 md:hidden shadow-lg max-h-[80vh] overflow-y-auto"
          >
             <nav className="flex flex-col gap-2">
               {/* Logo in Mobile Menu */}
               <div className="flex items-center gap-2 p-3 border-b border-foreground/10 mb-2">
                 <img
                   src="https://cdn.corenexis.com/f/qRPm0OnXnzX.png"
                   alt="Blanc Blanc Cafe"
                   style={{ width: '28px', height: '28px' }}
                   className="object-contain"
                 />
                 <div className="flex flex-col leading-tight">
                   <span className="text-sm font-bold text-gray-900 dark:text-white" style={{ fontFamily: 'var(--font-playfair)' }}>
                     Blanc Blanc
                   </span>
                   <span className="text-[10px] text-gray-500 dark:text-gray-400 tracking-widest uppercase font-medium">
                     Cafe
                   </span>
                 </div>
               </div>
               
               {[...items.left, ...items.right].map(item => (
                 <Link 
                   key={item.label} 
                   href={item.href}
                   className="flex items-center gap-3 p-3 rounded-lg hover:bg-foreground/5 transition-colors"
                   onClick={() => setIsMobileMenuOpen(false)}
                 >
                   <item.icon className="w-5 h-5 opacity-70" />
                   <span className="font-medium text-foreground/90">{item.label}</span>
                 </Link>
               ))}
               <div className="h-px bg-foreground/10 my-2" />
               
               {!loading && (
                 <div className="flex flex-col gap-2">
                   {user ? (
                     <>
                       <div className="flex items-center gap-3 p-3 text-foreground/70">
                         <UserCircle className="w-5 h-5" />
                         <span className="font-medium">{user.name || user.email?.split('@')[0]}</span>
                       </div>
                       <button 
                         onClick={() => {
                           setIsMobileMenuOpen(false)
                           handleLogout()
                         }}
                         className="flex items-center gap-3 p-3 rounded-lg hover:bg-red-50 transition-colors font-medium text-red-500 text-left"
                       >
                         <LogOut className="w-5 h-5" />
                         Logout
                       </button>
                     </>
                   ) : (
                     <>
                       <button 
                         onClick={() => {
                           setIsMobileMenuOpen(false)
                           router.push('/online-order')
                         }}
                         className="flex items-center gap-3 p-3 rounded-lg hover:bg-foreground/5 transition-colors font-medium text-foreground/90 text-left"
                       >
                         <User className="w-5 h-5" />
                         Login
                       </button>
                       <button 
                         onClick={() => {
                           setIsMobileMenuOpen(false)
                           router.push('/online-order')
                         }}
                         className="flex items-center justify-center gap-2 p-3 rounded-lg bg-foreground text-background font-medium mt-2"
                       >
                         Sign up
                       </button>
                     </>
                   )}
                 </div>
               )}
             </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}