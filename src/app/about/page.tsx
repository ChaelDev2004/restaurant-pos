'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  Award, 
  Clock, 
  Users, 
  ChefHat, 
  Truck, 
  Star, 
  Heart, 
  Leaf, 
  Coffee,
  Utensils,
  Wine,
  Sparkles,
  ThumbsUp,
  Globe,
  Shield
} from 'lucide-react'
import { NotchNavbar } from '@/components/ui/notch-navbar'
import { ScrollAnimation } from '@/components/ui/scroll-animation'
import { useEffect, useState } from 'react'

export default function AboutPage() {
  const router = useRouter()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setTimeout(() => setIsVisible(true), 100)
  }, [])

  const stats = [
    { icon: Users, label: 'Happy Customers', value: '10K+' },
    { icon: Utensils, label: 'Dishes Served', value: '50K+' },
    { icon: Star, label: '5-Star Reviews', value: '4.9' },
    { icon: ChefHat, label: 'Expert Chefs', value: '15+' },
  ]

  const features = [
    { icon: Leaf, title: 'Fresh Ingredients', description: 'We source the finest, freshest ingredients from local farms and trusted suppliers.' },
    { icon: ChefHat, title: 'Expert Chefs', description: 'Our culinary team brings years of experience and passion to every dish.' },
    { icon: Heart, title: 'Made with Love', description: 'Every meal is prepared with care and dedication to ensure your satisfaction.' },
    { icon: Clock, title: 'Quick Service', description: 'We value your time and ensure prompt service without compromising quality.' },
    { icon: Truck, title: 'Fast Delivery', description: 'Enjoy our delicious meals delivered hot and fresh right to your doorstep.' },
    { icon: Shield, title: 'Quality Guaranteed', description: 'We stand behind the quality of our food and service with 100% satisfaction.' },
  ]

  const values = [
    { icon: Globe, title: 'Sustainability', description: 'Committed to eco-friendly practices and sustainable sourcing.' },
    { icon: Users, title: 'Community First', description: 'Building strong relationships with our local community.' },
    { icon: Sparkles, title: 'Innovation', description: 'Continuously innovating to bring you new and exciting flavors.' },
  ]

  return (
    <main className="min-h-screen bg-white dark:bg-neutral-950 transition-colors duration-300 overflow-x-hidden">
      {/* Notch Navbar */}
      <NotchNavbar />

      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 30 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative bg-gradient-to-r from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10 py-20 md:py-28"
      >
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="inline-block bg-orange-100 dark:bg-orange-900/30 rounded-full px-4 py-1 text-sm font-medium text-orange-600 dark:text-orange-400 mb-4"
            >
              About Us
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6"
            >
              Our <span className="text-orange-500 dark:text-orange-400">Story</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="text-lg md:text-xl text-gray-600 dark:text-gray-400 leading-relaxed"
            >
              Passionate about food, dedicated to excellence. We've been serving delicious meals 
              and creating memorable dining experiences for over a decade.
            </motion.p>
          </div>
        </div>
      </motion.div>

      {/* Stats Section */}
      <section className="py-16 px-4 bg-white dark:bg-neutral-950">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <ScrollAnimation key={index} animation="fade-up" delay={index * 100}>
                <div className="text-center p-6 rounded-xl bg-gray-50 dark:bg-neutral-900 border border-gray-100 dark:border-gray-800">
                  <stat.icon className="w-8 h-8 text-orange-500 dark:text-orange-400 mx-auto mb-3" />
                  <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {stat.label}
                  </div>
                </div>
              </ScrollAnimation>
            ))}
          </div>
        </div>
      </section>

      {/* Main About Section - Text Left, Image Right */}
      <section className="py-16 md:py-24 px-4 bg-gray-50 dark:bg-neutral-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col lg:flex-row gap-12 items-center">
            {/* Left - Text Content */}
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: isVisible ? 1 : 0, x: isVisible ? 0 : -30 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="lg:w-1/2"
            >
              <div className="inline-block bg-orange-100 dark:bg-orange-900/30 rounded-full px-4 py-1 text-sm font-medium text-orange-600 dark:text-orange-400 mb-4">
                Our Story
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6">
                A Passion for <span className="text-orange-500 dark:text-orange-400">Great Food</span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed mb-4">
                Founded with a simple mission to bring people together through exceptional food, 
                our restaurant has become a beloved destination for food lovers.
              </p>
              <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed mb-6">
                From our humble beginnings to becoming a culinary landmark, we've stayed true to 
                our values: quality ingredients, creative recipes, and warm hospitality.
              </p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-full">
                    <Leaf className="w-4 h-4 text-green-600 dark:text-green-400" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Fresh Ingredients</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Family Owned</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <Coffee className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Handcrafted</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-full">
                    <Wine className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300">Premium Quality</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => router.push('/online-order')}
                  className="px-6 py-3 bg-orange-500 dark:bg-orange-600 text-white rounded-lg hover:bg-orange-600 dark:hover:bg-orange-700 transition-colors shadow-lg hover:shadow-xl"
                >
                  Order Now
                </button>
                <button 
                  onClick={() => router.push('/dine-in')}
                  className="px-6 py-3 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-300 rounded-lg border border-gray-300 dark:border-gray-700 hover:border-orange-500 dark:hover:border-orange-500 transition-colors"
                >
                  Visit Us
                </button>
              </div>
            </motion.div>

            {/* Right - Image */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: isVisible ? 1 : 0, x: isVisible ? 0 : 30 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="lg:w-1/2"
            >
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 to-orange-600/20 dark:from-orange-500/10 dark:to-orange-600/10 rounded-3xl blur-2xl"></div>
                <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                  <img 
                    src="https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&q=80&w=800&h=600"
                    alt="Our Restaurant Interior"
                    className="w-full h-80 md:h-96 object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-6">
                    <p className="text-white font-medium">Modern, Welcoming Atmosphere</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 px-4 bg-white dark:bg-neutral-950">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <ScrollAnimation animation="fade-up">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                What Makes Us <span className="text-orange-500 dark:text-orange-400">Special</span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                We go above and beyond to ensure every meal is an unforgettable experience.
              </p>
            </ScrollAnimation>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <ScrollAnimation key={index} animation="fade-up" delay={index * 100}>
                <div className="group bg-gray-50 dark:bg-neutral-900 p-6 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-orange-300 dark:hover:border-orange-700 transition-all hover:shadow-xl hover:-translate-y-1">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg w-fit group-hover:bg-orange-200 dark:group-hover:bg-orange-800/50 transition-colors mb-4">
                    <feature.icon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </ScrollAnimation>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 md:py-24 px-4 bg-gray-50 dark:bg-neutral-900/50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <ScrollAnimation animation="fade-up">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
                Our <span className="text-orange-500 dark:text-orange-400">Values</span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                The principles that guide everything we do.
              </p>
            </ScrollAnimation>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => (
              <ScrollAnimation key={index} animation="scale-up" delay={index * 100}>
                <div className="text-center p-8 bg-white dark:bg-neutral-900 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-800 hover:shadow-xl transition-all">
                  <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <value.icon className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {value.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {value.description}
                  </p>
                </div>
              </ScrollAnimation>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 px-4 bg-gradient-to-r from-orange-500 to-orange-600 dark:from-orange-600 dark:to-orange-700">
        <div className="container mx-auto max-w-4xl text-center">
          <ScrollAnimation animation="fade-up">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Taste the Difference?
            </h2>
            <p className="text-white/90 text-lg mb-8 max-w-2xl mx-auto">
              Join us today and experience the finest dining our restaurant has to offer.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={() => router.push('/online-order')}
                className="px-8 py-3 bg-white text-orange-600 rounded-lg hover:bg-gray-100 transition-colors shadow-lg hover:shadow-xl font-medium"
              >
                Order Now
              </button>
              <button 
                onClick={() => router.push('/dine-in')}
                className="px-8 py-3 bg-orange-700/30 text-white rounded-lg hover:bg-orange-700/50 transition-colors border border-white/30 font-medium"
              >
                Reserve a Table
              </button>
            </div>
          </ScrollAnimation>
        </div>
      </section>
    </main>
  )
}