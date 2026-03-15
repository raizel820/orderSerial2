/**
 * API Route: Get Manufacturing History
 * GET /api/machines/manufacturing-history?modelId=xxx
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const modelId = url.searchParams.get('modelId');
    const all = url.searchParams.get('all') === 'true';

    if (!modelId && !all) {
      return NextResponse.json(
        { error: 'modelId is required' },
        { status: 400 }
      );
    }

    let orderItems;

    if (all) {
      // Fetch all order items for all manufactured models
      orderItems = await db.orderItem.findMany({
        where: {
          model: {
            isManufactured: true,
          },
          serialNumbers: {
            not: null,
          },
        },
        include: {
          model: true,
          units: true, // Include per-unit manufacturing information
          order: {
            select: {
              id: true,
              fullNumber: true,
              type: true,
              customerId: true,
              customerName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    } else {
      // Fetch order items for a specific model
      orderItems = await db.orderItem.findMany({
        where: {
          modelId: modelId,
          model: {
            isManufactured: true,
          },
        },
        include: {
          model: true,
          units: true, // Include per-unit manufacturing information
          order: {
            select: {
              id: true,
              fullNumber: true,
              type: true,
              customerId: true,
              customerName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    }

    // Flatten the data to show individual units
    const units = orderItems.flatMap((item) => {
      const serialNumbers = item.serialNumbers
        ? JSON.parse(item.serialNumbers)
        : [];

      // Create one record per serial number (unit)
      return serialNumbers.map((serialNumber: string, index: number) => {
        // Find the unit-specific manufacturing date
        const unit = item.units?.find(u => u.unitIndex === index);
        
        // Use unit-specific manufacturing date, fall back to order item date
        const unitManufacturingDate = unit?.manufacturingDate || item.manufacturingDate;
        
        return {
          id: `${item.id}-${index}`, // Unique ID for React key
          name: item.model?.name || item.description,
          code: item.model?.code || '-',
          manufacturingDate: unitManufacturingDate,
          serialNumber: serialNumber,
          orderNumber: item.order?.fullNumber || '-',
          orderType: item.order?.type,
          orderId: item.order?.id,
          customerId: item.order?.customerId,
          customerName: item.order?.customerName || '-',
        };
      });
    });

    return NextResponse.json({
      success: true,
      units,
      total: units.length,
    });
  } catch (error) {
    console.error('Error fetching manufacturing history:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch manufacturing history' },
      { status: 500 }
    );
  }
}
