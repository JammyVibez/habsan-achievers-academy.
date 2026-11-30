import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserFromRequest } from '@/lib/require-user-api';

export const dynamic = 'force-dynamic';

type CartLine = { productId: string; quantity: number };

function orderReference() {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `HAA-ORD-${stamp}-${suffix}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;

  const orders = await prisma.order.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      items: {
        include: { product: { select: { name: true } } },
      },
    },
  });

  return NextResponse.json({
    orders: orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      status: order.status,
      total: Number(order.total),
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        name: item.product.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;

  let payload: { items?: CartLine[] };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const lines = Array.isArray(payload.items) ? payload.items : [];
  const cleaned = lines
    .map((line) => ({
      productId: String(line.productId ?? ''),
      quantity: Math.max(1, Math.min(20, Math.floor(Number(line.quantity) || 0))),
    }))
    .filter((line) => line.productId);

  if (cleaned.length === 0) {
    return NextResponse.json({ error: 'Your cart is empty' }, { status: 400 });
  }
  if (cleaned.length > 20) {
    return NextResponse.json({ error: 'Too many different items in one order' }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: cleaned.map((line) => line.productId) }, isActive: true },
      });

      let total = 0;
      const items = cleaned.map((line) => {
        const product = products.find((item) => item.id === line.productId);
        if (!product) throw new Error('One of the items is no longer available');
        if (product.stock < line.quantity) {
          throw new Error(`${product.name} has only ${product.stock} left in stock`);
        }
        const unitPrice = Number(product.price);
        total += unitPrice * line.quantity;
        return { productId: product.id, quantity: line.quantity, unitPrice };
      });

      for (const item of items) {
        const updated = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) throw new Error('Stock changed while you were checking out. Please try again.');
      }

      return tx.order.create({
        data: {
          userId: auth.user.id,
          reference: orderReference(),
          status: 'pending',
          total,
          items: { create: items },
        },
        select: { id: true, reference: true, total: true, createdAt: true },
      });
    });

    return NextResponse.json({
      success: true,
      order: {
        id: result.id,
        reference: result.reference,
        total: Number(result.total),
        createdAt: result.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Order could not be placed' },
      { status: 400 },
    );
  }
}
