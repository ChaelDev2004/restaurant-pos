'use client'

import React from 'react'
import { ScrollAnimation } from './scroll-animation'
import { Utensils, Coffee, Pizza, Cake, Salad, Wine } from 'lucide-react'

const features = [
  {
    icon: Utensils,
    title: 'Premium Quality',
    description: 'We source the finest ingredients from trusted suppliers.',
    color: 'from-orange-500 to-red-500',
  },
  {
    icon: Coffee,
    title: 'Expertly Crafted',
    description: 'Our chefs bring years of experience to every dish.',
    color: 'from-blue-500 to-purple-500',
  },
  {
    icon: Pizza,
    title: 'Fresh Daily',
    description: 'All our ingredients are prepared fresh every morning.',
    color: 'from-green-500 to-emerald-500',
  },
  {
    icon: Cake,
    title: 'Perfect Desserts',
    description: 'End your meal with our signature sweet creations.',
    color: 'from-pink-500 to-rose-500',
  },
  {
    icon: Salad,
    title: 'Healthy Options',
    description: 'We offer a variety of nutritious and delicious choices.',
    color: 'from-green-500 to-teal-500',
  },
  {
    icon: Wine,
    title: 'Perfect Pairings',
    description: 'Our sommeliers curate the perfect drink for your meal.',
    color: 'from-purple-500 to-indigo-500',
  },
]

const foodItems = [
  {
    name: 'Grilled Salmon',
    price: '$24.99',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&h=300&fit=crop',
    category: 'Seafood',
    delay: 0,
  },
  {
    name: 'Margherita Pizza',
    price: '$18.99',
    image: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400&h=300&fit=crop',
    category: 'Italian',
    delay: 100,
  },
  {
    name: 'Classic Burger',
    price: '$16.99',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
    category: 'American',
    delay: 200,
  },
  {
    name: 'Pasta Carbonara',
    price: '$19.99',
    image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=400&h=300&fit=crop',
    category: 'Italian',
    delay: 300,
  },
]

export default function ScrollAnimationDemo() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section with Scroll Animation */}
      <section className="relative py-20 px-4 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-blue-500/10"></div>
        <div className="container mx-auto max-w-6xl relative">
          <ScrollAnimation animation="fade-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6">
                Discover Our <span className="text-orange-500">Exquisite</span> Cuisine
              </h1>
              <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Experience the finest dining with our carefully crafted menu, featuring the best local and international flavors.
              </p>
            </div>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={200}>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <button className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors shadow-lg hover:shadow-xl">
                View Full Menu
              </button>
              <button className="px-6 py-3 bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-lg border border-gray-200 dark:border-gray-700 hover:border-orange-500 dark:hover:border-orange-500 transition-colors">
                Book a Table
              </button>
            </div>
          </ScrollAnimation>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <ScrollAnimation animation="fade-up">
            <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 dark:text-white mb-4">
              Why Choose Us
            </h2>
            <p className="text-center text-gray-600 dark:text-gray-300 mb-12 max-w-2xl mx-auto">
              We're committed to providing an unforgettable dining experience
            </p>
          </ScrollAnimation>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <ScrollAnimation
                  key={index}
                  animation="fade-up"
                  delay={index * 100}
                >
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow border border-gray-100 dark:border-gray-700 group">
                    <div className={`w-14 h-14 rounded-lg bg-gradient-to-r ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {feature.description}
                    </p>
                  </div>
                </ScrollAnimation>
              )
            })}
          </div>
        </div>
      </section>

      {/* Featured Menu Items */}
      <section className="py-16 px-4 bg-gray-50 dark:bg-gray-800/50">
        <div className="container mx-auto max-w-6xl">
          <ScrollAnimation animation="fade-up">
            <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 dark:text-white mb-4">
              Featured Dishes
            </h2>
            <p className="text-center text-gray-600 dark:text-gray-300 mb-12 max-w-2xl mx-auto">
              Our most popular and loved dishes
            </p>
          </ScrollAnimation>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {foodItems.map((item, index) => (
              <ScrollAnimation
                key={index}
                animation="zoom-in"
                delay={item.delay}
              >
                <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all group">
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute top-2 right-2 bg-orange-500 text-white px-2 py-1 rounded-lg text-xs font-bold">
                      {item.category}
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-1">
                      {item.name}
                    </h3>
                    <p className="text-orange-500 font-bold text-xl">
                      {item.price}
                    </p>
                    <button className="mt-3 w-full px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors text-sm font-medium">
                      Order Now
                    </button>
                  </div>
                </div>
              </ScrollAnimation>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-600"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-10"></div>
        <div className="container mx-auto max-w-4xl relative">
          <ScrollAnimation animation="scale-up">
            <div className="text-center text-white">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
                Ready to Experience Fine Dining?
              </h2>
              <p className="text-lg md:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                Join us today and discover why we're the preferred choice for food lovers.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <button className="px-8 py-3 bg-white text-orange-600 rounded-lg hover:bg-gray-100 transition-colors font-medium shadow-lg hover:shadow-xl">
                  Reserve a Table
                </button>
                <button className="px-8 py-3 bg-orange-600 text-white rounded-lg border-2 border-white/30 hover:bg-orange-700 transition-colors font-medium">
                  View Menu
                </button>
              </div>
            </div>
          </ScrollAnimation>
        </div>
      </section>
    </div>
  )
}