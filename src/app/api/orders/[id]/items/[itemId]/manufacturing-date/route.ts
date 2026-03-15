/**
 * API Route: Update Manufacturing Date for an Order Item
 * POST /api/orders/[id]/items/[itemId]/manufacturing-date
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
) {
  try {
    const body = await request.json();
    const { manufacturingDate } = body;

    if (!manufacturingDate) {
      return NextResponse.json(
        { error: 'manufacturingDate is required' },
        { status: 400 }
      );
    }

    // Verify the order item belongs to the order
    const orderItem = await db.orderItem.findFirst({
      where: {
        id: params.itemId,
        orderId: params.id,
      },
    });

    if (!orderItem) {
      return NextResponse.json(
        { error: 'Order item not found in this order' },
        { status: 404 }
      );
    }

    // Update the manufacturing date
    const updatedItem = await db.orderItem.update({
      where: { id: params.itemId },
      data: {
        manufacturingDate: new Date(manufacturingDate),
      },
    });

    return NextResponse.json({
      success: true,
      manufacturingDate,
      orderItem: updatedItem,
    });
  } catch (error) {
    console.error('Error updating manufacturing date:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update manufacturing date' },
      { status: 500 }
    );
  }
}
