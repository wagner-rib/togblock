import type { CartItem } from './types';
import { track } from '../scripts/track';
import { priceLetters, addonCost, SIZE_LABELS, SIZE_MM, ADDON_PRICES } from './themes';

const CART_KEY = 'togblocks_cart';

export function loadCart(): CartItem[] {
  try {
    const items = (JSON.parse(localStorage.getItem(CART_KEY) ?? 'null') as CartItem[]) || [];
    if (upgradeRetiredSizes(items)) localStorage.setItem(CART_KEY, JSON.stringify(items));
    return items;
  } catch {
    return [];
  }
}

/** Small letters were retired; a name saved in Small moves up to Standard at the
 *  Standard price, and the basket line says so (the server would refuse 'small'). */
function upgradeRetiredSizes(items: CartItem[]): boolean {
  let changed = false;
  for (const i of items) {
    if (i.type !== 'custom-name' || (i.size as string | undefined) !== 'small') continue;
    i.size = 'standard';
    i.sizeLabel = `${SIZE_LABELS.standard} (${SIZE_MM.standard}cm) · upgraded from Small`;
    const addons = { dots: !!i.addons?.dots, giftBox: !!i.addons?.giftBox };
    i.price = Math.round((priceLetters(i.name.length, 'standard') + addonCost(addons)) * 100) / 100;
    changed = true;
  }
  return changed;
}

export function saveCart(items: CartItem[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  document.dispatchEvent(new CustomEvent('cart:update'));
}

export function addToCart(item: CartItem): void {
  const cart = loadCart();
  cart.push(item);
  saveCart(cart);
  track('AddToCart', { value: item.price * (item.qty || 1), items: [trackItem(item)] });
}

export function trackItem(item: CartItem) {
  return {
    id:       item.type === 'door-sign' ? 'DOOR-SIGN' : 'BRICK-LETTERS',
    name:     item.type === 'door-sign' ? 'Door / Room Sign' : 'Brick Name Letters',
    price:    item.price,
    quantity: item.qty || 1,
  };
}

/** Take Decorative Dots or the Gift Box off one basket line, and its price with it. */
export function removeAddon(id: string, key: keyof typeof ADDON_PRICES): void {
  const cart = loadCart();
  const item = cart.find((i) => i.id === id);
  if (!item?.addons?.[key]) return;
  item.addons[key] = false;
  item.price = Math.round((item.price - ADDON_PRICES[key]) * 100) / 100;
  saveCart(cart);
}

export function removeFromCart(id: string): void {
  const cart = loadCart().filter((i) => i.id !== id);
  saveCart(cart);
}

export function cartCount(): number {
  return loadCart().reduce((s, i) => s + (i.qty || 1), 0);
}
