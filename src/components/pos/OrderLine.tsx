'use client'

import { useRef, useState } from 'react'
import { Trash2, Plus, Minus, ShoppingCart, X, Users, Hash, ChevronRight, ChevronLeft, CreditCard, Wallet, Smartphone, CheckCircle, Printer } from 'lucide-react'
import { formatPrice } from '@/lib/utils'

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  category?: string
}

interface RecentOrder {
  id: string
  orderNumber?: string
  tableNumber?: number
  itemCount: number
  status: string
  createdAt: string
}

interface OrderLineProps {
  items: CartItem[]
  onUpdateQuantity: (itemId: string, quantity: number) => void
  onRemoveItem: (itemId: string) => void
  onClear: () => void
  onPlaceOrder: (paymentMethod: string) => void
  onPrint?: () => void
  tableNumber?: number
  orderNumber?: string
  peopleCount?: number
  recentOrders?: RecentOrder[]
  selectedPaymentMethod?: string | null
  onSelectPaymentMethod?: (method: string) => void
  isPlacingOrder?: boolean
  orderId?: string
  orderDate?: string
  orderTime?: string
  customerName?: string
  theme?: 'dark' | 'light'
}

// Status pill styles, split by theme.
const STATUS_STYLES_DARK: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: 'bg-yellow-500/10', text: 'text-yellow-400', label: 'Wait List' },
  confirmed: { bg: 'bg-sky-500/10',    text: 'text-sky-400',    label: 'Confirmed' },
  preparing: { bg: 'bg-orange-500/10', text: 'text-orange-400', label: 'In Kitchen' },
  ready:     { bg: 'bg-[#CCFF00]/10',  text: 'text-[#CCFF00]',  label: 'Ready' },
  completed: { bg: 'bg-white/5',       text: 'text-white/50',   label: 'Done' },
  cancelled: { bg: 'bg-red-500/10',    text: 'text-red-400',    label: 'Cancelled' },
}

const STATUS_STYLES_LIGHT: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: 'bg-yellow-50', text: 'text-yellow-700', label: 'Wait List' },
  confirmed: { bg: 'bg-sky-50',    text: 'text-sky-700',    label: 'Confirmed' },
  preparing: { bg: 'bg-orange-50', text: 'text-orange-700', label: 'In Kitchen' },
  ready:     { bg: 'bg-lime-50',   text: 'text-lime-700',   label: 'Ready' },
  completed: { bg: 'bg-gray-100',  text: 'text-gray-600',   label: 'Done' },
  cancelled: { bg: 'bg-red-50',    text: 'text-red-700',    label: 'Cancelled' },
}

function timeAgo(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return 'Just Now'
  if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`
  return `${Math.floor(diff / 3600)}h ago`
}

export default function OrderLine({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClear,
  onPlaceOrder,
  onPrint,
  tableNumber,
  orderNumber,
  peopleCount,
  recentOrders = [],
  selectedPaymentMethod = null,
  onSelectPaymentMethod,
  isPlacingOrder = false,
  orderId,
  orderDate,
  orderTime,
  customerName,
  theme = 'dark',
}: OrderLineProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  const isDark = theme === 'dark'
  const STATUS_STYLES = isDark ? STATUS_STYLES_DARK : STATUS_STYLES_LIGHT

  // Theme-derived class tokens, mirroring CashierPage's approach.
  const accent = isDark ? 'text-[#CCFF00]' : 'text-lime-600'
  const accentBg = isDark ? 'bg-[#CCFF00]' : 'bg-lime-500'
  const accentBgHover = isDark ? 'hover:bg-[#b8e600]' : 'hover:bg-lime-600'
  const accentText = isDark ? 'text-black' : 'text-white'
  const accentSoftBg = isDark ? 'bg-[#CCFF00]/10' : 'bg-lime-100'
  const accentSoftBorder = isDark ? 'border-[#CCFF00]/20' : 'border-lime-300'
  const pageText = isDark ? 'text-white' : 'text-[#15150F]'
  const borderColor = isDark ? 'border-white/10' : 'border-gray-200'
  const cardBg = isDark ? 'bg-white/[0.03]' : 'bg-gray-50'
  const subtleText = isDark ? 'text-white/40' : 'text-gray-500'
  const dimText = isDark ? 'text-white/60' : 'text-gray-600'
  const fadeText = isDark ? 'text-white/30' : 'text-gray-400'
  const chipBg = isDark ? 'bg-white/5' : 'bg-gray-100'
  const chipText = isDark ? 'text-white/60' : 'text-gray-600'
  const emptyIconColor = isDark ? 'text-white/10' : 'text-gray-200'
  const btnSurfaceBg = isDark ? 'bg-white/5' : 'bg-white'
  const btnSurfaceBorder = isDark ? 'border-white/15' : 'border-gray-200'

  const PAYMENT_METHODS = [
    { id: 'cash',  label: 'Cash',  icon: Wallet,     color: accent, activeBg: `${accentSoftBg} ${accentSoftBorder}` },
    { id: 'card',  label: 'Card',  icon: CreditCard, color: accent, activeBg: `${accentSoftBg} ${accentSoftBorder}` },
    { id: 'gcash', label: 'GCash', icon: Smartphone, color: accent, activeBg: `${accentSoftBg} ${accentSoftBorder}` },
    { id: 'maya',  label: 'Maya',  icon: Smartphone, color: accent, activeBg: `${accentSoftBg} ${accentSoftBorder}` },
  ]

  const scroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({ left: dir === 'right' ? 180 : -180, behavior: 'smooth' })
  }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)

  const handlePlaceOrder = () => {
    if (items.length === 0) {
      setPaymentError('Add items to the order first')
      return
    }

    if (!selectedPaymentMethod) {
      setPaymentError('Please select a payment method')
      return
    }

    setPaymentError(null)
    onPlaceOrder(selectedPaymentMethod)
  }

  // Print receipt function (unchanged logic — receipt HTML kept light/printer-friendly on purpose)
  const handlePrint = () => {
    if (onPrint) {
      onPrint()
    } else {
      // Default print functionality
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt #${orderNumber || 'Order'}</title>
              <style>
                body { font-family: 'Courier New', monospace; padding: 20px; max-width: 300px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 1px dashed #333; padding-bottom: 10px; margin-bottom: 10px; }
                .items { margin: 10px 0; }
                .item { display: flex; justify-content: space-between; padding: 3px 0; }
                .total { border-top: 1px solid #333; padding-top: 10px; margin-top: 10px; font-weight: bold; }
                .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
                .order-info { font-size: 12px; color: #666; margin: 5px 0; }
              </style>
            </head>
            <body>
              <div class="header">
                <h2>🍽️ Restaurant POS</h2>
                <p>Receipt #${orderNumber || 'N/A'}</p>
                ${orderDate ? `<p class="order-info">Date: ${orderDate}</p>` : ''}
                ${orderTime ? `<p class="order-info">Time: ${orderTime}</p>` : ''}
                ${customerName ? `<p class="order-info">Customer: ${customerName}</p>` : ''}
                ${tableNumber ? `<p class="order-info">Table: ${tableNumber}</p>` : ''}
              </div>
              <div class="items">
                ${items.map(item => `
                  <div class="item">
                    <span>${item.quantity}x ${item.name}</span>
                    <span>${formatPrice(item.price * item.quantity)}</span>
                  </div>
                `).join('')}
              </div>
              <div class="total">
                <div class="item">
                  <span>Total</span>
                  <span>${formatPrice(total)}</span>
                </div>
                ${selectedPaymentMethod ? `<div class="item" style="font-size: 12px; color: #666;">
                  <span>Payment</span>
                  <span>${PAYMENT_METHODS.find(m => m.id === selectedPaymentMethod)?.label || selectedPaymentMethod}</span>
                </div>` : ''}
              </div>
              <div class="footer">
                <p>Thank you for dining with us!</p>
                <p>Please come again</p>
              </div>
            </body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
      }
    }
  }

  return (
    <div className={`flex flex-col h-full gap-3 font-mono ${pageText}`}>

      {/* ── Recent Orders Carousel ── */}
      {recentOrders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className={`text-xs font-semibold uppercase tracking-wide ${subtleText}`}>Recent Orders</p>
            <div className="flex gap-1">
              <button onClick={() => scroll('left')}  className={`p-1 rounded transition-colors ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}>
                <ChevronLeft  className={`w-3 h-3 ${fadeText}`} />
              </button>
              <button onClick={() => scroll('right')} className={`p-1 rounded transition-colors ${isDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}>
                <ChevronRight className={`w-3 h-3 ${fadeText}`} />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto pb-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {recentOrders.map((order, i) => {
              const s = STATUS_STYLES[order.status] ?? STATUS_STYLES.pending
              return (
                <div
                  key={order.id}
                  className={`shrink-0 w-40 rounded-xl border p-3 flex flex-col gap-1 ${cardBg} ${borderColor}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold truncate ${isDark ? 'text-white/80' : 'text-gray-700'}`}>
                      {order.orderNumber ?? `#${order.id.slice(0, 6).toUpperCase()}`}
                    </span>
                    {order.tableNumber && (
                      <span className={`text-xs shrink-0 ml-1 ${fadeText}`}>T{order.tableNumber}</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold">
                    Item: {order.itemCount}X
                  </p>
                  <div className="flex items-center justify-between mt-1 flex-wrap gap-1">
                    <span className={`text-xs ${fadeText}`}>{timeAgo(order.createdAt)}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                      {s.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Order Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className={`w-4 h-4 ${accent}`} />
          <h2 className="font-bold text-sm">Current Order</h2>
          {totalItems > 0 && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${accentSoftBg} ${accent}`}>
              {totalItems}
            </span>
          )}
        </div>
        {items.length > 0 && (
          <button
            onClick={onClear}
            className={`text-xs flex items-center gap-1 transition-colors ${isDark ? 'text-red-400/70 hover:text-red-400' : 'text-red-400 hover:text-red-600'}`}
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {/* Meta Chips */}
      <div className="flex flex-wrap gap-1">
        {orderNumber && (
          <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border ${chipBg} ${chipText} ${borderColor}`}>
            <Hash className="w-3 h-3" />{orderNumber}
          </span>
        )}
        {tableNumber && (
          <span className={`text-xs px-2 py-0.5 rounded-md font-medium border ${accentSoftBg} ${accent} ${accentSoftBorder}`}>
            Table {tableNumber}
          </span>
        )}
        {peopleCount && (
          <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border ${chipBg} ${chipText} ${borderColor}`}>
            <Users className="w-3 h-3" />{peopleCount} pax
          </span>
        )}
      </div>

      <div className={`border-t ${borderColor}`} />

      {/* ── Empty State ── */}
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
          <ShoppingCart className={`w-10 h-10 mb-2 ${emptyIconColor}`} />
          <p className={`text-sm font-medium ${subtleText}`}>No items yet</p>
          <p className={`text-xs mt-0.5 ${fadeText}`}>Click menu items to add them</p>
        </div>
      ) : (
        <>
          {/* ── Item List ── */}
          <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0" style={{ scrollbarWidth: 'thin' }}>
            {items.map((item) => (
              <div key={item.id} className={`flex items-center gap-2 rounded-lg p-2 group border ${cardBg} ${borderColor}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{item.name}</p>
                  <p className={`text-xs ${accent}`}>{formatPrice(item.price)}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                    className={`w-5 h-5 flex items-center justify-center rounded-full border transition-colors ${btnSurfaceBg} ${btnSurfaceBorder} ${isDark ? 'hover:border-red-400/50 hover:bg-red-500/10' : 'hover:border-red-300 hover:bg-red-50'}`}
                  >
                    <Minus className={`w-2.5 h-2.5 ${dimText}`} />
                  </button>
                  <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                  <button
                    onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    className={`w-5 h-5 flex items-center justify-center rounded-full border transition-colors ${btnSurfaceBg} ${btnSurfaceBorder} ${isDark ? 'hover:border-[#CCFF00]/50 hover:bg-[#CCFF00]/10' : 'hover:border-lime-300 hover:bg-lime-50'}`}
                  >
                    <Plus className={`w-2.5 h-2.5 ${dimText}`} />
                  </button>
                </div>

                <span className="w-14 text-right text-xs font-bold shrink-0">
                  {formatPrice(item.price * item.quantity)}
                </span>

                <button
                  onClick={() => onRemoveItem(item.id)}
                  className={`opacity-0 group-hover:opacity-100 transition-all shrink-0 ${isDark ? 'text-white/20 hover:text-red-400' : 'text-gray-300 hover:text-red-500'}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* ── Payment Method ── */}
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wide mb-1.5 ${subtleText}`}>
              Payment Method
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon
                const active = selectedPaymentMethod === m.id
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      if (onSelectPaymentMethod) {
                        onSelectPaymentMethod(m.id)
                        setPaymentError(null)
                      }
                    }}
                    className={`flex items-center gap-2 px-2 py-2 rounded-lg border text-xs font-medium transition-all ${
                      active
                        ? `${m.activeBg} ${m.color}`
                        : `${isDark ? 'bg-white/[0.02] border-white/10 text-white/50 hover:bg-white/5' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? m.color : fadeText}`} />
                    {m.label}
                  </button>
                )
              })}
            </div>
            {paymentError && (
              <p className={`text-xs mt-1 flex items-center gap-1 ${isDark ? 'text-red-400' : 'text-red-500'}`}>
                <X className="w-3 h-3" />
                {paymentError}
              </p>
            )}
          </div>

          {/* ── Total & Action Buttons ── */}
          <div className={`border-t pt-2 space-y-2 ${borderColor}`}>
            <div className="flex justify-between items-center">
              <div>
                <p className={`text-xs ${fadeText}`}>
                  {totalItems} {totalItems === 1 ? 'item' : 'items'}
                </p>
                <p className={`text-sm font-semibold ${dimText}`}>Total</p>
              </div>
              <p className={`text-xl font-bold ${accent}`}>{formatPrice(total)}</p>
            </div>

            {/* Action Buttons - Side by Side */}
            <div className="flex gap-2">
              {/* Print Button */}
              <button
                onClick={handlePrint}
                disabled={items.length === 0}
                className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  items.length === 0
                    ? `${isDark ? 'bg-white/5 text-white/20' : 'bg-gray-100 text-gray-300'} cursor-not-allowed`
                    : `${isDark ? 'bg-white/10 hover:bg-white/15 text-white border border-white/10' : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200'}`
                }`}
              >
                <Printer className="w-4 h-4" />
                Print
              </button>

              {/* Place Order Button */}
              <button
                onClick={handlePlaceOrder}
                disabled={items.length === 0 || !selectedPaymentMethod || isPlacingOrder}
                className={`flex-[2] py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  items.length === 0 || !selectedPaymentMethod || isPlacingOrder
                    ? `${isDark ? 'bg-white/5 text-white/20' : 'bg-gray-100 text-gray-300'} cursor-not-allowed`
                    : `${accentBg} ${accentBgHover} ${accentText} shadow-lg ${isDark ? 'shadow-[#CCFF00]/20' : 'shadow-lime-500/20'}`
                }`}
              >
                {isPlacingOrder ? (
                  <>
                    <div className={`animate-spin rounded-full h-4 w-4 border-2 ${isDark ? 'border-black/30 border-t-black' : 'border-white/40 border-t-white'}`} />
                    Placing Order...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Place Order
                  </>
                )}
              </button>
            </div>

            {selectedPaymentMethod && items.length > 0 && (
              <p className={`text-xs text-center flex items-center justify-center gap-1 ${accent}`}>
                <CheckCircle className="w-3 h-3" />
                Payment: {PAYMENT_METHODS.find(m => m.id === selectedPaymentMethod)?.label} selected
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}