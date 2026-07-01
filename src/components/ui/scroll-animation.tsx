'use client'

import React, { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface ScrollAnimationProps {
  children: React.ReactNode
  className?: string
  animation?: 'fade-up' | 'fade-down' | 'fade-left' | 'fade-right' | 'zoom-in' | 'scale-up'
  delay?: number
  duration?: number
  threshold?: number
  once?: boolean
}

export function ScrollAnimation({
  children,
  className,
  animation = 'fade-up',
  delay = 0,
  duration = 600,
  threshold = 0.1,
  once = true,
}: ScrollAnimationProps) {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          if (once && ref.current) {
            observer.unobserve(ref.current)
          }
        } else if (!once) {
          setIsVisible(false)
        }
      },
      { threshold }
    )

    const currentRef = ref.current
    if (currentRef) {
      observer.observe(currentRef)
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef)
      }
    }
  }, [threshold, once])

  const getAnimationClasses = () => {
    if (!isVisible) {
      switch (animation) {
        case 'fade-up':
          return 'opacity-0 translate-y-10'
        case 'fade-down':
          return 'opacity-0 -translate-y-10'
        case 'fade-left':
          return 'opacity-0 translate-x-10'
        case 'fade-right':
          return 'opacity-0 -translate-x-10'
        case 'zoom-in':
          return 'opacity-0 scale-75'
        case 'scale-up':
          return 'opacity-0 scale-50'
        default:
          return 'opacity-0'
      }
    }
    return 'opacity-100 translate-x-0 translate-y-0 scale-100'
  }

  return (
    <div
      ref={ref}
      className={cn(
        'transition-all ease-out',
        getAnimationClasses(),
        className
      )}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}