import {
  Fragrance,
  SizeAvailabilityEntry,
  SizeAvailabilityStatus,
  StoreSettings,
  VolumeSize
} from '../types';
import { DEFAULT_STORE_SETTINGS } from '../config/storeDefaults';

// WhatsApp Assisted Ordering Utility for PERZAURA Sri Lanka
export const WHATSAPP_NUMBER = '94785791791'; // +94 78 579 1791 (078 579 1791)
export const WHATSAPP_DISPLAY = '078 579 1791';
export const COD_ELIGIBILITY_LIMIT_LKR = 2500;
export const COD_INELIGIBLE_MESSAGE =
  'Cash on Delivery is available for orders up to Rs. 2,500. Please select Bank Transfer.';

export type PaymentMethod = 'bank_transfer' | 'cod';
export type DeliveryZone = 'colombo' | 'colombo_suburbs' | 'outstation';

export const DELIVERY_ZONES: Record<
  DeliveryZone,
  { id: DeliveryZone; label: string; time: string; fee: number }
> = {
  colombo: {
    id: 'colombo',
    label: 'Colombo 1–15',
    time: '1–2 working days',
    fee: 350
  },
  colombo_suburbs: {
    id: 'colombo_suburbs',
    label: 'Colombo Suburbs',
    time: '1–2 working days',
    fee: 425
  },
  outstation: {
    id: 'outstation',
    label: 'Outstation',
    time: '2–4 working days',
    fee: 500
  }
};

export function getDeliveryZones(settings?: StoreSettings) {
  const s = settings || DEFAULT_STORE_SETTINGS;
  return {
    colombo: {
      id: 'colombo' as const,
      label: 'Colombo 1–15',
      time: s.colomboTimeline || '1–2 working days',
      fee: typeof s.colomboFeeLKR === 'number' ? s.colomboFeeLKR : 350
    },
    colombo_suburbs: {
      id: 'colombo_suburbs' as const,
      label: 'Colombo Suburbs',
      time: s.colomboSuburbsTimeline || s.colomboTimeline || '1–2 working days',
      fee: typeof s.colomboSuburbsFeeLKR === 'number' ? s.colomboSuburbsFeeLKR : 425
    },
    outstation: {
      id: 'outstation' as const,
      label: 'Outstation',
      time: s.islandwideTimeline || '2–4 working days',
      fee: typeof s.islandwideFeeLKR === 'number' ? s.islandwideFeeLKR : 500
    }
  };
}

export function getCodLimit(settings?: StoreSettings): number {
  return typeof settings?.codMaxSubtotalLKR === 'number'
    ? settings.codMaxSubtotalLKR
    : COD_ELIGIBILITY_LIMIT_LKR;
}

export function isCodEligible(subtotalLKR: number, settings?: StoreSettings): boolean {
  if (settings && !settings.codEnabled) return false;
  return subtotalLKR > 0 && subtotalLKR <= getCodLimit(settings);
}

export function getCodIneligibleMessage(settings?: StoreSettings): string {
  const limit = getCodLimit(settings);
  return `Cash on Delivery is available for orders up to Rs. ${limit.toLocaleString()}. Please select Bank Transfer.`;
}

export function getSizeAvailability(
  fragrance: Fragrance,
  size: VolumeSize
): SizeAvailabilityEntry {
  const explicit = fragrance.sizeAvailability?.[size];
  if (explicit && explicit.status) {
    return explicit;
  }
  const legacyQty = fragrance.stock?.[size];
  if (fragrance.isSoldOut) {
    return { status: 'out_of_stock', quantity: 0 };
  }
  if (typeof legacyQty === 'number') {
    if (legacyQty <= 0) return { status: 'out_of_stock', quantity: 0 };
    if (legacyQty <= 3) return { status: 'low_stock', quantity: legacyQty, lowStockThreshold: 3 };
    return { status: 'in_stock', quantity: legacyQty, lowStockThreshold: 3 };
  }
  return { status: 'in_stock' };
}

export function isSizeOrderable(fragrance: Fragrance, size: VolumeSize): boolean {
  if (fragrance.isInactive || fragrance.isSoldOut) return false;
  const entry = getSizeAvailability(fragrance, size);
  return entry.status === 'in_stock' || entry.status === 'low_stock';
}

export function getVisibleSizes(fragrance: Fragrance): VolumeSize[] {
  const order: VolumeSize[] = ['10ml', '30ml', '50ml'];
  return order.filter((sz) => getSizeAvailability(fragrance, sz).status !== 'hidden');
}

export function getFirstOrderableSize(fragrance: Fragrance): VolumeSize | null {
  const preferredOrder: VolumeSize[] = ['30ml', '10ml', '50ml'];
  for (const sz of preferredOrder) {
    if (isSizeOrderable(fragrance, sz)) return sz;
  }
  return null;
}

export function getSizeStatusLabel(status: SizeAvailabilityStatus): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock';
    case 'low_stock':
      return 'Low Stock';
    case 'out_of_stock':
      return 'Out of Stock';
    case 'coming_soon':
      return 'Coming Soon';
    case 'hidden':
      return 'Unavailable';
    default:
      return 'In Stock';
  }
}

export function formatLKR(amount: number): string {
  return `Rs. ${amount.toLocaleString()}`;
}

export function getEffectiveCompareAtPrice(
  fragrance: Fragrance,
  size: VolumeSize
): number | null {
  const currentPrice = Number(fragrance.prices?.[size] ?? 0);
  const compareAt = fragrance.compareAtPrices?.[size];
  if (
    typeof compareAt === 'number' &&
    Number.isFinite(compareAt) &&
    currentPrice > 0 &&
    compareAt > currentPrice
  ) {
    return Math.round(compareAt);
  }
  return null;
}

export function getLowestVisiblePricing(fragrance: Fragrance): {
  size: VolumeSize;
  price: number;
  compareAt: number | null;
} {
  const visibleSizes = getVisibleSizes(fragrance);
  const candidates =
    visibleSizes.length > 0 ? visibleSizes : (['10ml', '30ml', '50ml'] as VolumeSize[]);
  let bestSize = candidates[0];
  let bestPrice = Number(fragrance.prices?.[bestSize] ?? 0);
  for (const sz of candidates.slice(1)) {
    const p = Number(fragrance.prices?.[sz] ?? 0);
    if (p < bestPrice) {
      bestPrice = p;
      bestSize = sz;
    }
  }
  return {
    size: bestSize,
    price: bestPrice,
    compareAt: getEffectiveCompareAtPrice(fragrance, bestSize)
  };
}

export function getPaymentMethodLabel(method?: PaymentMethod | string): string {
  switch (method) {
    case 'cod':
      return 'Cash on delivery';
    case 'bank_transfer':
      return 'Bank transfer';
    default:
      return method || 'Bank transfer';
  }
}

export function launchWhatsAppUrl(url: string): void {
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } catch {
    window.location.href = url;
  }
}

export interface WhatsAppOrderParams {
  zCode?: string;
  brand?: string;
  editionName: string;
  gender?: string;
  volume?: string;
  quantity?: number;
  price?: number;
  deliveryZone?: DeliveryZone;
  paymentMethod?: PaymentMethod | string;
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  storeSettings?: StoreSettings;
}

export function buildSingleOrderWhatsAppUrl({
  zCode,
  brand,
  editionName,
  gender,
  volume = '30ml',
  quantity = 1,
  price = 0,
  deliveryZone = 'colombo',
  paymentMethod = 'bank_transfer',
  customerName = '',
  customerAddress = '',
  customerPhone = '',
  storeSettings
}: WhatsAppOrderParams): string {
  const zones = getDeliveryZones(storeSettings);
  const zoneInfo = zones[deliveryZone];
  const unitPrice = price;
  const itemTotal = unitPrice * quantity;
  const estimatedTotal = itemTotal + zoneInfo.fee;

  // Guard COD payment method if subtotal > COD limit
  const safePaymentMethod =
    paymentMethod === 'cod' && !isCodEligible(itemTotal, storeSettings)
      ? 'bank_transfer'
      : paymentMethod;

  const formattedSize = volume.replace('ml', ' ml');
  const titleLine = zCode ? `${zCode} — ${editionName}` : editionName;
  const targetNumber = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');

  let text = `Hello PERZAURA, I would like to place an order.\n\n`;
  text += `ORDER SUMMARY\n\n`;
  text += `${titleLine}\n`;
  if (brand) text += `Brand: ${brand}\n`;
  if (gender) text += `Gender: ${gender}\n`;
  text += `Size: ${formattedSize}\n`;
  text += `Quantity: ${quantity}\n`;
  text += `Unit price: ${formatLKR(unitPrice)}\n`;
  text += `Item total: ${formatLKR(itemTotal)}\n\n`;
  text += `Delivery area: ${zoneInfo.label}\n`;
  text += `Delivery fee: ${formatLKR(zoneInfo.fee)}\n\n`;
  text += `Estimated total: ${formatLKR(estimatedTotal)}\n\n`;
  if (customerName) text += `Name: ${customerName}\n`;
  if (customerAddress) text += `Delivery address: ${customerAddress}\n`;
  if (customerPhone) text += `Contact number: ${customerPhone}\n`;
  text += `Preferred payment method: ${getPaymentMethodLabel(safePaymentMethod)}\n\n`;
  text += `Please confirm availability and share the next steps.`;

  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(text)}`;
}

export function openWhatsAppOrder(params: WhatsAppOrderParams): void {
  launchWhatsAppUrl(buildSingleOrderWhatsAppUrl(params));
}

export interface CartWhatsAppOrderParams {
  cartItems: {
    zCode?: string;
    brand?: string;
    editionName: string;
    gender?: string;
    volume: string;
    quantity: number;
    price: number;
  }[];
  subtotal: number;
  couponCode?: string;
  discountAmount?: number;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod | string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  storeSettings?: StoreSettings;
}

export function buildCartWhatsAppUrl({
  cartItems,
  subtotal,
  couponCode,
  discountAmount = 0,
  deliveryZone,
  paymentMethod,
  customerName,
  customerAddress,
  customerPhone,
  storeSettings
}: CartWhatsAppOrderParams): string {
  const zones = getDeliveryZones(storeSettings);
  const zoneInfo = zones[deliveryZone];
  const safeDiscount = Math.min(subtotal, Math.max(0, Math.round(discountAmount || 0)));
  const netSubtotal = Math.max(0, subtotal - safeDiscount);
  const estimatedTotal = netSubtotal + zoneInfo.fee;

  const codCheckAmount = netSubtotal > 0 ? netSubtotal : subtotal > 0 ? 1 : 0;
  const safePaymentMethod =
    paymentMethod === 'cod' && !isCodEligible(codCheckAmount, storeSettings)
      ? 'bank_transfer'
      : paymentMethod;

  const targetNumber = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');

  let text = `Hello PERZAURA, I would like to place an order.\n\n`;
  text += `ORDER SUMMARY\n\n`;

  cartItems.forEach((item) => {
    const titleLine = item.zCode ? `${item.zCode} — ${item.editionName}` : item.editionName;
    const formattedSize = item.volume.replace('ml', ' ml');
    text += `${titleLine}\n`;
    if (item.brand) text += `Brand: ${item.brand}\n`;
    if (item.gender) text += `Gender: ${item.gender}\n`;
    text += `Size: ${formattedSize}\n`;
    text += `Quantity: ${item.quantity}\n`;
    text += `Unit price: ${formatLKR(item.price)}\n`;
    text += `Item total: ${formatLKR(item.price * item.quantity)}\n\n`;
  });

  if (cartItems.length > 1 || safeDiscount > 0) {
    text += `Subtotal: ${formatLKR(subtotal)}\n`;
  }
  if (couponCode && safeDiscount > 0) {
    text += `Promo code (${couponCode}): -${formatLKR(safeDiscount)}\n`;
    text += `Discounted subtotal: ${formatLKR(netSubtotal)}\n`;
  }
  text += `Delivery area: ${zoneInfo.label}\n`;
  text += `Delivery fee: ${formatLKR(zoneInfo.fee)}\n\n`;
  text += `Estimated total: ${formatLKR(estimatedTotal)}\n\n`;
  text += `Name: ${customerName}\n`;
  text += `Delivery address: ${customerAddress}\n`;
  text += `Contact number: ${customerPhone}\n`;
  text += `Preferred payment method: ${getPaymentMethodLabel(safePaymentMethod)}\n\n`;
  text += `Please confirm availability and share the next steps.`;

  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(text)}`;
}

export function openWhatsAppCartOrder(params: CartWhatsAppOrderParams): void {
  launchWhatsAppUrl(buildCartWhatsAppUrl(params));
}
