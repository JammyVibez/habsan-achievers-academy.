'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  isActive: boolean;
};

type Order = {
  id: string;
  reference: string;
  status: string;
  total: number;
  createdAt: string;
  customer: string;
  role: string;
  items: string[];
};

const money = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });

const blank = { name: '', description: '', category: 'general', price: '', stock: '', imageUrl: '' };

export function AdminMarketplace() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ ...blank });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/marketplace/products', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Catalogue could not be loaded');
      setProducts(Array.isArray(data.products) ? data.products : []);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Catalogue could not be loaded');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const active = products.filter((product) => product.isActive);
    const low = active.filter((product) => product.stock <= 5);
    const pending = orders.filter((order) => order.status === 'pending');
    return [
      { label: 'Live products', value: active.length, hint: `${products.length} total on record` },
      { label: 'Low stock', value: low.length, hint: 'Five items or fewer' },
      { label: 'Pending orders', value: pending.length, hint: 'Awaiting confirmation' },
      { label: 'Order value', value: money.format(orders.reduce((sum, order) => sum + order.total, 0)), hint: 'All time' },
    ];
  }, [products, orders]);

  function openCreate() {
    setEditing(null);
    setForm({ ...blank });
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      imageUrl: product.imageUrl,
    });
    setDialogOpen(true);
  }

  async function save() {
    setSaving(true);
    setStatus('');
    try {
      const res = await fetch('/api/admin/marketplace/products', {
        method: editing ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          name: form.name,
          description: form.description,
          category: form.category,
          price: Number(form.price),
          stock: Number(form.stock),
          imageUrl: form.imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error ?? 'Product could not be saved');
        return;
      }
      setDialogOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(product: Product) {
    setStatus('');
    const res = await fetch(`/api/admin/marketplace/products?id=${encodeURIComponent(product.id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? 'Product could not be removed');
      return;
    }
    await load();
  }

  async function setOrderStatus(order: Order, next: string) {
    setStatus('');
    const res = await fetch('/api/admin/marketplace/products', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: order.id, status: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? 'Order could not be updated');
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">School shop</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            Marketplace
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
            Publish what the school sells and track the orders students and parents place.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-forest text-white hover:bg-forest-soft">
          <Plus className="mr-2 h-4 w-4" /> Add product
        </Button>
      </div>

      {(error || status) && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {error || status}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((card) => (
          <div key={card.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{card.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-forest">{card.value}</p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Catalogue</CardTitle>
          <CardDescription>{loading ? 'Loading…' : `${products.length} products on record`}</CardDescription>
        </CardHeader>
        {products.length === 0 && !loading ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Package className="h-6 w-6 text-gold-deep" strokeWidth={1.6} aria-hidden="true" />
            <p className="font-heading text-[15px] text-forest">Nothing listed yet</p>
            <p className="max-w-sm text-[12.5px] text-muted-foreground">
              Add the first item and it appears in the public and student marketplace immediately.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="bg-muted/60 text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Product</th>
                  <th className="px-4 py-2.5 font-medium">Category</th>
                  <th className="px-4 py-2.5 font-medium">Price</th>
                  <th className="px-4 py-2.5 font-medium">Stock</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-forest">{product.name}</span>
                      {product.description && (
                        <span className="block max-w-xs truncate text-[11.5px] text-muted-foreground">{product.description}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-muted-foreground">{product.category}</td>
                    <td className="px-4 py-2.5 font-medium">{money.format(product.price)}</td>
                    <td className="px-4 py-2.5">
                      <span className={product.stock <= 5 ? 'font-medium text-gold-deep' : ''}>{product.stock}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant="outline"
                        className={
                          product.isActive
                            ? 'border-forest/30 bg-secondary text-forest'
                            : 'border-border bg-muted text-muted-foreground'
                        }
                      >
                        {product.isActive ? 'Live' : 'Retired'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(product)} aria-label={`Edit ${product.name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => void remove(product)}
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Orders</CardTitle>
          <CardDescription>Confirm or cancel orders placed through the shop.</CardDescription>
        </CardHeader>
        {orders.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No orders have been placed yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[12px] font-medium text-forest">{order.reference}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {order.customer} ({order.role}) · {order.items.join(', ')}
                  </p>
                </div>
                <span className="text-[12.5px] font-semibold text-forest">{money.format(order.total)}</span>
                <span className="text-[11px] text-muted-foreground">
                  {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                </span>
                <Select value={order.status} onValueChange={(value) => void setOrderStatus(order, value)}>
                  <SelectTrigger className="h-8 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">{editing ? 'Edit product' : 'Add product'}</DialogTitle>
            <DialogDescription>Saved items appear in the public and student marketplace.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="product-name">Name</Label>
              <Input id="product-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="School uniform — junior" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-description">Description</Label>
              <Textarea id="product-description" rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="product-category">Category</Label>
                <Input id="product-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="uniforms" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="product-price">Price (₦)</Label>
                <Input id="product-price" type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="product-stock">Stock</Label>
                <Input id="product-stock" type="number" min="0" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-image">Image URL (optional)</Label>
              <Input id="product-image" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="https://…" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="button" onClick={() => void save()} disabled={saving || !form.name.trim()} className="bg-forest text-white hover:bg-forest-soft">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
