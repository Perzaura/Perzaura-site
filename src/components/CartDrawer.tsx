import React, { useState, useEffect } from 'react';
import { CartItem, Coupon, StoreSettings } from '../types';
import {
  X,
  Trash2,
  ShoppingBag,
  MessageCircle,
  Truck,
  Landmark,
  Banknote,
  Minus,
  Plus,
  Check,
  Tag,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  buildCartWhatsAppUrl,
  launchWhatsAppUrl,
  formatLKR,
  PaymentMethod,
  DeliveryZone,
  getDeliveryZones,
  isCodEligible,
  getCodLimit,
  getCodIneligibleMessage
} from '../utils/whatsapp';
import { normalizeCouponCode, validateCouponForCart } from '../services/supabaseService';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onClearCart?: () => void;
  storeSettings?: StoreSettings;
  coupons?: Coupon[];
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onUpdateQuantity,
  onClearCart,
  storeSettings,
  coupons = []
}) => {
  // Delivery, Coupon & Payment state (strictly transient in-memory, never persisted)
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('colombo');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('bank_transfer');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [handoffNotice, setHandoffNotice] = useState(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountAmount = appliedCoupon ? Math.min(subtotal, Math.max(0, appliedDiscount)) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const codCheckAmount = discountedSubtotal > 0 ? discountedSubtotal : subtotal > 0 ? 1 : 0;
  const codLimit = getCodLimit(storeSettings);
  const codEligible = isCodEligible(codCheckAmount, storeSettings);
  const bankEnabled = storeSettings ? storeSettings.bankTransferEnabled : true;
  const zones = getDeliveryZones(storeSettings);
  const zoneInfo = zones[deliveryZone];
  const deliveryFee = cartItems.length > 0 ? zoneInfo.fee : 0;
  const estimatedTotal = discountedSubtotal + deliveryFee;

  // Enforce COD strictly up to codLimit on net merchandise subtotal
  useEffect(() => {
    if (!codEligible && selectedPayment === 'cod') {
      setSelectedPayment('bank_transfer');
    }
  }, [codEligible, selectedPayment]);

  // Re-validate applied coupon whenever subtotal or local coupons cache updates
  useEffect(() => {
    if (!appliedCoupon) return;
    if (cartItems.length === 0 || subtotal <= 0) {
      setAppliedCoupon(null);
      setAppliedDiscount(0);
      setCouponFeedback(null);
      return;
    }

    let cancelled = false;
    validateCouponForCart(appliedCoupon.code, subtotal, coupons).then((res) => {
      if (cancelled) return;
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        setAppliedDiscount(res.discountAmount);
        setCouponFeedback({ type: 'success', text: res.message });
      } else {
        setAppliedCoupon(null);
        setAppliedDiscount(0);
        setCouponFeedback({ type: 'error', text: res.message });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [subtotal, cartItems.length, coupons]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleApplyCoupon = async () => {
    const normalized = normalizeCouponCode(couponInput);
    if (!normalized) {
      setCouponFeedback({
        type: 'error',
        text: 'Enter a promo code before applying.'
      });
      return;
    }

    setApplyingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await validateCouponForCart(normalized, subtotal, coupons);
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        setAppliedDiscount(res.discountAmount);
        setCouponInput(res.coupon.code);
        setCouponFeedback({ type: 'success', text: res.message });
      } else {
        setAppliedCoupon(null);
        setAppliedDiscount(0);
        setCouponFeedback({ type: 'error', text: res.message });
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setAppliedDiscount(0);
    setCouponInput('');
    setCouponFeedback(null);
  };

  const clearTransientCheckoutFields = () => {
    setCustomerName('');
    setCustomerAddress('');
    setCustomerPhone('');
    setSelectedPayment('bank_transfer');
    setDeliveryZone('colombo');
    setFormError('');
    setCouponInput('');
    setAppliedCoupon(null);
    setAppliedDiscount(0);
    setCouponFeedback(null);
  };

  const handleContinueOnWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (selectedPayment === 'cod' && !codEligible) {
      setSelectedPayment('bank_transfer');
      setFormError(getCodIneligibleMessage(storeSettings));
      return;
    }

    if (!customerName.trim() || !customerAddress.trim() || !customerPhone.trim()) {
      setFormError('Please enter your name, delivery address, and contact number to prepare your order.');
      return;
    }

    const url = buildCartWhatsAppUrl({
      cartItems: cartItems.map((item) => ({
        zCode: item.fragrance.editionNumber || item.fragrance.batch,
        brand: item.fragrance.brand,
        editionName: item.fragrance.name,
        gender: item.fragrance.gender,
        volume: item.selectedVolume || '30ml',
        quantity: item.quantity,
        price: item.price
      })),
      subtotal,
      couponCode: appliedCoupon?.code,
      discountAmount,
      deliveryZone,
      paymentMethod: codEligible ? selectedPayment : 'bank_transfer',
      customerName: customerName.trim(),
      customerAddress: customerAddress.trim(),
      customerPhone: customerPhone.trim(),
      storeSettings
    });

    launchWhatsAppUrl(url);

    // Clear all transient PII & payment state immediately after handoff
    clearTransientCheckoutFields();
    if (onClearCart) {
      onClearCart();
    }
    setHandoffNotice(true);
    setTimeout(() => setHandoffNotice(false), 5000);
  };

  if (!isOpen) return null;

  return (
    <div
      id="cart-drawer-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="PERZAURA Order Bag"
      className="fixed inset-0 z-50 bg-[#0B0B0C]/75 flex justify-end"
    >
      <div className="w-full max-w-md h-full bg-[#FFFFFF] text-[#0B0B0C] border-l border-[#D8D8D6] p-5 sm:p-6 flex flex-col justify-between overflow-y-auto text-left">
        {/* Top Section: Header & Cart Items */}
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#D8D8D6]">
            <div className="flex items-center space-x-2.5">
              <ShoppingBag className="w-4 h-4 text-[#0B0B0C]" />
              <h2 className="font-cinzel text-lg font-semibold text-[#0B0B0C]">
                Order Bag ({cartItems.reduce((sum, i) => sum + i.quantity, 0)})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order bag"
              className="p-2 rounded-lg bg-[#F8F8F7] border border-[#D8D8D6] text-[#0B0B0C] hover:border-[#C5A059] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {handoffNotice && (
            <div className="p-4 rounded-xl bg-[#F8F8F7] border border-[#C5A059] text-xs text-[#0B0B0C] space-y-1">
              <div className="flex items-center space-x-2 text-[#0B0B0C] font-medium">
                <Check className="w-4 h-4 text-[#9A742B]" />
                <span>WhatsApp Order Prepared</span>
              </div>
              <p className="text-[#5C5F66] text-[11px] leading-relaxed">
                Your order summary has been opened in WhatsApp and your delivery details have been cleared from browser memory.
              </p>
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#F8F8F7] border border-[#D8D8D6] flex items-center justify-center mx-auto text-[#0B0B0C]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-cinzel text-base font-semibold text-[#0B0B0C]">
                  Your order bag is empty
                </p>
                <p className="font-sans-clean text-xs text-[#5C5F66] max-w-xs mx-auto">
                  Select a fragrance from the Z Collection and pick your 10 ml, 30 ml, or 50 ml bottle.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-[34vh] overflow-y-auto pr-1">
              {cartItems.map((item) => {
                const zCode = item.fragrance.editionNumber || item.fragrance.batch;
                const thumb =
                  item.fragrance.imagesByVolume?.[item.selectedVolume] ||
                  item.fragrance.image ||
                  '/images/bottle_30ml_signature.jpg';
                const resolvedThumb = resolveAssetUrl(thumb);

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] flex items-center justify-between gap-3"
                  >
                    <div className="w-14 h-14 bg-[#FFFFFF] rounded-lg overflow-hidden border border-[#D8D8D6] flex-shrink-0">
                      <img
                        src={resolvedThumb}
                        alt={item.fragrance.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="font-sans-clean text-[10px] font-semibold text-[#9A742B] uppercase tracking-wider block">
                        {zCode} • {(item.selectedVolume || '30ml').replace('ml', ' ml')}
                      </span>
                      <h3 className="font-cinzel text-xs font-semibold text-[#0B0B0C] truncate">
                        {item.fragrance.name}
                      </h3>
                      <div className="flex items-center space-x-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label={`Decrease quantity for ${item.fragrance.name}`}
                          className="w-6 h-6 rounded bg-[#FFFFFF] border border-[#D8D8D6] text-[#0B0B0C] hover:border-[#C5A059] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-sans-clean text-xs font-medium tabular-nums text-[#0B0B0C] min-w-[16px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label={`Increase quantity for ${item.fragrance.name}`}
                          className="w-6 h-6 rounded bg-[#FFFFFF] border border-[#D8D8D6] text-[#0B0B0C] hover:border-[#C5A059] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right flex flex-col justify-between items-end self-stretch">
                      <span className="font-cinzel text-xs font-semibold text-[#0B0B0C] tabular-nums">
                        {formatLKR(item.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.fragrance.name}`}
                        className="text-[#5C5F66] hover:text-[#0B0B0C] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Checkout Form (Transient In-Memory State Only) */}
        {cartItems.length > 0 && (
          <form onSubmit={handleContinueOnWhatsApp} className="pt-5 border-t border-[#D8D8D6] space-y-5 mt-5">
            {/* 1. Delivery Area Selector */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-[11px] font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66]">
                <Truck className="w-3.5 h-3.5 text-[#0B0B0C]" />
                <span>Delivery Area</span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {(['colombo', 'colombo_suburbs', 'outstation'] as DeliveryZone[]).map((zoneKey) => {
                  const z = zones[zoneKey];
                  const active = deliveryZone === zoneKey;
                  return (
                    <button
                      key={zoneKey}
                      type="button"
                      onClick={() => setDeliveryZone(zoneKey)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFFFFF] border-2 border-[#C5A059] text-[#0B0B0C]'
                          : 'bg-[#F8F8F7] border-[#D8D8D6] text-[#5C5F66] hover:border-[#0B0B0C]'
                      }`}
                    >
                      <div>
                        <span className="font-sans-clean text-xs font-medium block text-[#0B0B0C]">
                          {z.label}
                        </span>
                        <span className="font-sans-clean text-[11px] text-[#5C5F66]">
                          {z.time}
                        </span>
                      </div>
                      <span
                        className={`font-cinzel text-xs font-semibold tabular-nums ${
                          active ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                        }`}
                      >
                        {formatLKR(z.fee)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Promo / Coupon Code Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-[11px] font-sans-clean uppercase tracking-[0.16em] text-[#5C5F66]">
                  <Tag className="w-3.5 h-3.5 text-[#0B0B0C]" />
                  <span>Promo Code</span>
                </div>
                {appliedCoupon && (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="font-sans-clean text-[10px] uppercase tracking-wider text-[#5C5F66] hover:text-[#0B0B0C] underline underline-offset-2 transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              {appliedCoupon ? (
                <div className="p-3 rounded-xl bg-[#F8F8F7] border-2 border-[#C5A059] flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-[#0B0B0C] flex items-center justify-center text-[#C5A059] flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-sans-clean text-xs font-semibold tracking-wider text-[#0B0B0C] block truncate">
                        {appliedCoupon.code}
                      </span>
                      <span className="font-sans-clean text-[10px] text-[#5C5F66] block">
                        {appliedCoupon.type === 'percentage'
                          ? `${appliedCoupon.value}% off`
                          : `${formatLKR(appliedCoupon.value)} off`}
                      </span>
                    </div>
                  </div>
                  <span className="font-cinzel text-xs font-semibold text-[#9A742B] tabular-nums flex-shrink-0">
                    −{formatLKR(discountAmount)}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoComplete="off"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponFeedback) setCouponFeedback(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCoupon();
                      }
                    }}
                    placeholder="Enter promo code (e.g. PERZAURA10)"
                    aria-label="Promo code"
                    className="flex-1 min-w-0 bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] uppercase tracking-wider focus:border-[#C5A059] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon || !couponInput.trim()}
                    className="px-4 py-2 rounded-lg bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center space-x-1.5 flex-shrink-0"
                  >
                    {applyingCoupon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    <span>Apply</span>
                  </button>
                </div>
              )}

              {couponFeedback && couponFeedback.type === 'error' && (
                <p
                  role="alert"
                  className="text-[11px] font-sans-clean text-[#0B0B0C] bg-[#F8F8F7] border border-[#9A742B] rounded-lg px-2.5 py-1.5 flex items-start space-x-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-[#9A742B]" />
                  <span>{couponFeedback.text}</span>
                </p>
              )}
            </div>

            {/* 3. Payment Method Selector */}
            <div className="space-y-2">
              <span className="font-sans-clean text-[11px] uppercase tracking-[0.16em] text-[#5C5F66] block">
                Preferred Payment Method
              </span>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!bankEnabled}
                  onClick={() => bankEnabled && setSelectedPayment('bank_transfer')}
                  className={`p-3 rounded-xl border text-left space-y-1 transition-colors cursor-pointer ${
                    selectedPayment === 'bank_transfer'
                      ? 'bg-[#FFFFFF] border-2 border-[#C5A059] text-[#0B0B0C]'
                      : 'bg-[#F8F8F7] border-[#D8D8D6] text-[#5C5F66] hover:border-[#0B0B0C]'
                  }`}
                >
                  <Landmark
                    className={`w-3.5 h-3.5 ${
                      selectedPayment === 'bank_transfer' ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                    }`}
                  />
                  <span className="font-sans-clean text-xs font-medium block text-[#0B0B0C]">
                    Bank Transfer
                  </span>
                  <span className="font-sans-clean text-[10px] block text-[#5C5F66]">
                    All orders
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!codEligible}
                  onClick={() => codEligible && setSelectedPayment('cod')}
                  className={`p-3 rounded-xl border text-left space-y-1 transition-colors ${
                    selectedPayment === 'cod'
                      ? 'bg-[#FFFFFF] border-2 border-[#C5A059] text-[#0B0B0C]'
                      : codEligible
                      ? 'bg-[#F8F8F7] border-[#D8D8D6] text-[#5C5F66] hover:border-[#0B0B0C] cursor-pointer'
                      : 'bg-[#F8F8F7]/60 border-[#D8D8D6] text-[#5C5F66]/60 cursor-not-allowed'
                  }`}
                >
                  <Banknote
                    className={`w-3.5 h-3.5 ${
                      selectedPayment === 'cod' ? 'text-[#9A742B]' : 'text-[#0B0B0C]'
                    }`}
                  />
                  <span className="font-sans-clean text-xs font-medium block text-[#0B0B0C]">
                    Cash on Delivery
                  </span>
                  <span className="font-sans-clean text-[10px] block text-[#5C5F66]">
                    Up to {formatLKR(codLimit)}
                  </span>
                </button>
              </div>

              {discountedSubtotal > codLimit && (
                <p
                  role="note"
                  className="text-[11px] font-sans-clean text-[#0B0B0C] bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 leading-relaxed"
                >
                  {getCodIneligibleMessage(storeSettings)}
                </p>
              )}
            </div>

            {/* 4. Transient Delivery Inputs */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-sans-clean text-[11px] uppercase tracking-[0.16em] text-[#5C5F66]">
                  Delivery Details
                </span>
                <span className="font-sans-clean text-[10px] text-[#5C5F66]">
                  Not stored by browser
                </span>
              </div>

              <input
                type="text"
                autoComplete="off"
                placeholder="Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                aria-label="Customer name"
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
              <input
                type="text"
                autoComplete="off"
                placeholder="Delivery Address *"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                aria-label="Delivery address"
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
              <input
                type="tel"
                autoComplete="off"
                placeholder="Contact Number (e.g. 077 123 4567) *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                aria-label="Contact number"
                className="w-full bg-[#F8F8F7] border border-[#D8D8D6] rounded-lg px-3 py-2 text-xs text-[#0B0B0C] placeholder-[#5C5F66] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs text-[#0B0B0C] bg-[#F8F8F7] border border-[#9A742B] rounded-lg px-3 py-2 font-sans-clean"
              >
                {formError}
              </p>
            )}

            {/* Totals Breakdown */}
            <div className="space-y-1.5 text-xs pt-2 border-t border-[#D8D8D6]">
              <div className="flex justify-between text-[#5C5F66]">
                <span>Item Subtotal</span>
                <span className="text-[#0B0B0C] tabular-nums">{formatLKR(subtotal)}</span>
              </div>
              {discountAmount > 0 && appliedCoupon && (
                <div className="flex justify-between text-[#9A742B] font-medium">
                  <span>Promo ({appliedCoupon.code})</span>
                  <span className="tabular-nums">−{formatLKR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5F66]">
                <span>Delivery ({zoneInfo.label})</span>
                <span className="text-[#0B0B0C] tabular-nums">{formatLKR(deliveryFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#D8D8D6] text-sm font-semibold">
                <span className="font-cinzel text-[#0B0B0C]">Estimated Total</span>
                <span className="font-cinzel text-[#0B0B0C] tabular-nums">
                  {formatLKR(estimatedTotal)}
                </span>
              </div>
            </div>

            {/* Compact Steps & Policy Notice */}
            <div className="p-3 rounded-xl bg-[#F8F8F7] border border-[#D8D8D6] space-y-1 text-[11px] text-[#5C5F66]">
              <p className="text-[#0B0B0C] font-medium">
                01 Select • 02 Confirm on WhatsApp • 03 Track &amp; Receive
              </p>
              <p>
                {storeSettings?.exchangePolicySummary ||
                  'Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days.'}
              </p>
            </div>

            {/* Primary Checkout Button (Black + White Text + Subtle Gold Hover Detail) */}
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-[#0B0B0C] hover:bg-[#17171A] border border-transparent hover:border-[#C5A059] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center space-x-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#FFFFFF] shrink-0" />
              <span>Continue Order on WhatsApp ({formatLKR(estimatedTotal)})</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
