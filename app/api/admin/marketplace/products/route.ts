import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { requestAuditMetadata, writeAdminAudit } from '@/lib/admin-audit';

export const dynamic = 'force-dynamic';

type ProductPayload = {
  id?: string;
  name?: string;
  description?: string;
  category?: string;
  price?: number | string;
  stock?: number | string;
  imageUrl?: string;
  isActive?: boolean;
};

function normalise(body: ProductPayload) {
  const name = String(body.name ?? '').trim();
  const price = Number(body.price);
  const stock = Math.floor(Number(body.stock));
  return {
    name,
    description: String(body.description ?? '').trim() || null,
    category: String(body.category ?? 'general').trim().toLowerCase() || 'general',
    price,
    stock,
    imageUrl: String(body.imageUrl ?? '').trim() || null,
    isActive: body.isActive !== false,
  };
}

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const [products, orders] = await Promise.all([
    prisma.product.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { firstName: true, lastName: true, role: true } },
        items: { include: { product: { select: { name: true } } } },
      },
    }),
  ]);

  return NextResponse.json({
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description ?? '',
      category: product.category,
      price: Number(product.price),
      stock: product.stock,
      imageUrl: product.imageUrl ?? '',
      isActive: product.isActive,
    })),
    orders: orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      status: order.status,
      total: Number(order.total),
      createdAt: order.createdAt.toISOString(),
      customer: `${order.user.firstName} ${order.user.lastName}`.trim(),
      role: order.user.role,
      items: order.items.map((item) => `${item.quantity} × ${item.product.name}`),
    })),
  });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: ProductPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const data = normalise(body);
  if (!data.name) return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
  if (!Number.isFinite(data.price) || data.price < 0) {
    return NextResponse.json({ error: 'Enter a valid price' }, { status: 400 });
  }
  if (!Number.isFinite(data.stock) || data.stock < 0) {
    return NextResponse.json({ error: 'Enter a valid stock quantity' }, { status: 400 });
  }

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({ data });
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: 'product.create',
      entityType: 'Product',
      entityId: created.id,
      newValues: { name: created.name, price: Number(created.price), stock: created.stock },
      ...requestAuditMetadata(request),
    });
    return created;
  });

  return NextResponse.json({ success: true, id: product.id });
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: ProductPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: 'Product id is required' }, { status: 400 });

  const existing = await prisma.product.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const data = {
    name: String(body.name ?? existing.name).trim(),
    description: body.description === undefined ? existing.description : String(body.description).trim() || null,
    category: String(body.category ?? existing.category).trim().toLowerCase() || 'general',
    price: body.price === undefined ? Number(existing.price) : Number(body.price),
    stock: body.stock === undefined ? existing.stock : Math.floor(Number(body.stock)),
    imageUrl: body.imageUrl === undefined ? existing.imageUrl : String(body.imageUrl).trim() || null,
    isActive: body.isActive === undefined ? existing.isActive : body.isActive !== false,
  };
  if (!data.name) return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
  if (!Number.isFinite(data.price) || data.price < 0) {
    return NextResponse.json({ error: 'Enter a valid price' }, { status: 400 });
  }
  if (!Number.isFinite(data.stock) || data.stock < 0) {
    return NextResponse.json({ error: 'Enter a valid stock quantity' }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id: body.id }, data });
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: 'product.update',
      entityType: 'Product',
      entityId: body.id,
      oldValues: { name: existing.name, price: Number(existing.price), stock: existing.stock, isActive: existing.isActive },
      newValues: { name: data.name, price: data.price, stock: data.stock, isActive: data.isActive },
      ...requestAuditMetadata(request),
    });
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Product id is required' }, { status: 400 });

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    // Products referenced by past orders are retired rather than deleted, so order history stays intact.
    const used = await tx.orderItem.count({ where: { productId: id } });
    if (used > 0) {
      await tx.product.update({ where: { id }, data: { isActive: false } });
    } else {
      await tx.product.delete({ where: { id } });
    }
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: used > 0 ? 'product.retire' : 'product.delete',
      entityType: 'Product',
      entityId: id,
      oldValues: { name: existing.name, price: Number(existing.price), stock: existing.stock },
      ...requestAuditMetadata(request),
    });
  });

  return NextResponse.json({ success: true, retired: true });
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: { id?: string; status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const status = String(body.status ?? '');
  if (!['pending', 'paid', 'cancelled'].includes(status)) {
    return NextResponse.json({ error: 'Unknown order status' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: 'Order id is required' }, { status: 400 });

  const existing = await prisma.order.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: body.id }, data: { status } });
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: 'order.status',
      entityType: 'Order',
      entityId: body.id,
      oldValues: { status: existing.status },
      newValues: { status },
      ...requestAuditMetadata(request),
    });
  });

  return NextResponse.json({ success: true });
}
