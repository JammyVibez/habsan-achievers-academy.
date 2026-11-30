'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Minus, Package, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Product = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  stock: number;
  imageUrl: string | null;
};

type Order = {
  id: string;
  reference: string;
  status: string;
  total: number;
  createdAt: string;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
};

type CartLine = { productId: string; quantity: number };

const CART_KEY = 'haa_marketplace_cart';

function readCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CART_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed
          .map((line) => ({ productId: String(line.productId), quantity: Math.max(1, Number(line.quantity) || 1) }))
          .filter((line) => line.productId)
      : [];
  } catch {
    return [];
  }
}

const money = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });

export function MarketplaceStore({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [receipt, setReceipt] = useState<{ reference: string; total: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productRes, orderRes] = await Promise.all([
        fetch('/api/marketplace/products'),
        fetch('/api/marketplace/orders', { credentials: 'include' }),
      ]);
      const productData = await productRes.json();
      setProducts(Array.isArray(productData.products) ? productData.products : []);
      if (orderRes.ok) {
        const orderData = await orderRes.json();
        setOrders(Array.isArray(orderData.orders) ? orderData.orders : []);
      } else {
        setOrders([]);
      }
      setError('');
    } catch {
      setError('The marketplace could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCart(readCart());
    void load();
  }, [load]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }
  }, [cart]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = useMemo(
    () =>
      cart.reduce((sum, line) => {
        const product = products.find((item) => item.id === line.productId);
        return sum + (product ? product.price * line.quantity : 0);
      }, 0),
    [cart, products],
  );

  function add(product: Product) {
    setReceipt(null);
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return current;
        return current.map((line) =>
          line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, { productId: product.id, quantity: 1 }];
    });
  }

  function decrement(productId: string) {
    setCart((current) =>
      current
        .map((line) => (line.productId === productId ? { ...line, quantity: line.quantity - 1 } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  async function checkout() {
    setPlacing(true);
    setError('');
    try {
      const res = await fetch('/api/marketplace/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Order could not be placed');
        return;
      }
      setCart([]);
      setReceipt({ reference: data.order.reference, total: data.order.total });
      setCartOpen(false);
      await load();
    } catch {
      setError('Order could not be placed');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">{eyebrow}</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">{description}</p>
        </div>
        <Button onClick={() => setCartOpen(true)} className="bg-forest text-white hover:bg-forest-soft">
          <ShoppingBag className="mr-2 h-4 w-4" />
          Cart ({cartCount})
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {error}
        </div>
      )}

      {receipt && (
        <div className="rounded-md border border-gold/40 bg-cream px-4 py-3 text-[13px] text-forest">
          Order placed. Reference <span className="font-mono font-semibold">{receipt.reference}</span> ·{' '}
          {money.format(receipt.total)}. The school office confirms payment when you collect.
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-[13px] text-muted-foreground">Loading the catalogue…</p>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Package className="h-6 w-6 text-gold-deep" strokeWidth={1.6} aria-hidden="true" />
            <p className="font-heading text-[16px] text-forest">No items listed yet</p>
            <p className="max-w-sm text-[12.5px] text-muted-foreground">
              The school office has not published any items. Please check back later.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const inCart = cart.find((line) => line.productId === product.id)?.quantity ?? 0;
            return (
              <Card key={product.id} className="overflow-hidden">
                <div className="flex h-36 items-center justify-center bg-cream">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <ShoppingBag className="h-8 w-8 text-forest/30" strokeWidth={1.4} aria-hidden="true" />
                  )}
                </div>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-heading text-[15px] font-semibold text-forest">{product.name}</p>
                    <Badge variant="outline" className="border-gold/40 bg-cream text-[10px] uppercase tracking-[0.12em] text-forest">
                      {product.category}
                    </Badge>
                  </div>
                  {product.description && (
                    <p className="line-clamp-2 text-[12px] text-muted-foreground">{product.description}</p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-forest">{money.format(product.price)}</span>
                    <span className="text-[11.5px] text-muted-foreground">
                      {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                    </span>
                  </div>
                  {inCart > 0 ? (
                    <div className="flex items-center justify-between rounded-md border border-border px-2 py-1.5">
                      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => decrement(product.id)} aria-label={`Remove one ${product.name}`}>
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="text-[13px] font-medium">{inCart} in cart</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => add(product)}
                        disabled={inCart >= product.stock}
                        aria-label={`Add another ${product.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      className="w-full bg-forest text-white hover:bg-forest-soft"
                      onClick={() => add(product)}
                      disabled={product.stock === 0}
                    >
                      {product.stock === 0 ? 'Out of stock' : 'Add to cart'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {orders.length > 0 && (
        <Card>
          <div className="border-b border-border px-4 py-3.5">
            <h2 className="font-heading text-[15px] font-semibold text-forest">Your orders</h2>
            <p className="text-[11.5px] text-muted-foreground">Orders you have placed, newest first.</p>
          </div>
          <ul className="divide-y divide-border">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[12px] font-medium text-forest">{order.reference}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] uppercase tracking-[0.12em] ${
                    order.status === 'paid'
                      ? 'border-forest/30 bg-secondary text-forest'
                      : order.status === 'cancelled'
                        ? 'border-destructive/30 bg-destructive/5 text-destructive'
                        : 'border-gold/40 bg-cream text-forest'
                  }`}
                >
                  {order.status}
                </Badge>
                <span className="text-[12.5px] font-semibold text-forest">{money.format(order.total)}</span>
                <span className="text-[11px] text-muted-foreground">
                  {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">Your cart</DialogTitle>
            <DialogDescription>Orders are collected and paid for at the school office.</DialogDescription>
          </DialogHeader>
          {cart.length === 0 ? (
            <p className="py-4 text-[13px] text-muted-foreground">Your cart is empty.</p>
          ) : (
            <div className="space-y-2">
              {cart.map((line) => {
                const product = products.find((item) => item.id === line.productId);
                if (!product) return null;
                return (
                  <div key={line.productId} className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-forest">{product.name}</p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {money.format(product.price)} × {line.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => decrement(line.productId)} aria-label="Decrease quantity">
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="w-6 text-center text-[13px]">{line.quantity}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => add(product)}
                        disabled={line.quantity >= product.stock}
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => setCart((current) => current.filter((item) => item.productId !== line.productId))}
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <DialogFooter className="items-center justify-between gap-2 sm:justify-between">
            <span className="text-[13px] font-semibold text-forest">Total {money.format(cartTotal)}</span>
            <Button
              type="button"
              onClick={() => void checkout()}
              disabled={cart.length === 0 || placing}
              className="bg-forest text-white hover:bg-forest-soft"
            >
              {placing ? 'Placing order…' : 'Place order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
