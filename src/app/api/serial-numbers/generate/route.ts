/**
 * API Route: Generate Serial Number for an Order Item
 * POST /api/serial-numbers/generate
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateSerialNumber } from '@/server/utils/serialGenerator';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderItemId, modelId, orderId } = body;

    if (!orderItemId || !modelId || !orderId) {
      return NextResponse.json(
        { error: 'orderItemId, modelId, and orderId are required' },
        { status: 400 }
      );
    }

    // Fetch the order item and its current serial numbers
    const orderItem = await db.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        model: true,
        order: true,
      },
    });

    if (!orderItem) {
      return NextResponse.json(
        { error: 'Order item not found' },
        { status: 404 }
      );
    }

    if (!orderItem.model?.isManufactured) {
      return NextResponse.json(
        { error: 'This model is not manufactured and does not generate serial numbers' },
        { status: 400 }
      );
    }

    // Parse existing serial numbers
    const existingSerials = orderItem.serialNumbers
      ? JSON.parse(orderItem.serialNumbers)
      : [];

    // Check if already have serial numbers for all units
    if (existingSerials.length >= orderItem.quantity) {
      return NextResponse.json(
        { error: `Serial numbers have already been generated for all ${orderItem.quantity} unit(s)` },
        { status: 400 }
      );
    }

    // Determine the next unit index to generate serial for
    const nextUnitIndex = existingSerials.length;

    // Find the manufactured unit record for this specific unit
    let manufacturedUnit = await db.manufacturedUnit.findFirst({
      where: {
        orderItemId: orderItemId,
        unitIndex: nextUnitIndex
      }
    });

    // Check if this unit has a manufacturing date
    // First check the unit-specific date, then fall back to the order item's date
    const unitManufacturingDate = manufacturedUnit?.manufacturingDate || orderItem.manufacturingDate;

    if (!unitManufacturingDate) {
      return NextResponse.json(
        { error: 'Manufacturing date must be set for this unit before generating a serial number' },
        { status: 400 }
      );
    }

    // Get or create the serial number counter for the manufacturing year
    const manufacturingDate = new Date(unitManufacturingDate);
    const year = manufacturingDate.getFullYear();
    const month = manufacturingDate.getMonth() + 1;
    let counter = await db.serialNumberCounter.findUnique({
      where: { year },
    });

    if (!counter) {
      counter = await db.serialNumberCounter.create({
        data: { year, lastCounter: 0 },
      });
    }

    // Determine customization status (check if OrderItem has customization fields)
    const isCustomized = (orderItem as any).isCustomized || false;
    const customizationVersion = (orderItem as any).customizationVersion || 1;

    // Generate new serial number using manufacturing date
    const newSerial = generateSerialNumber({
      globalCounter: counter.lastCounter + 1,
      year,
      month,
      modelCode: orderItem.model.code,
      isCustomized,
      version: isCustomized ? customizationVersion : undefined,
    });

    // Add new serial to the list
    const updatedSerials = [...existingSerials, newSerial];

    // Update order item with new serial numbers
    const updatedOrderItem = await db.orderItem.update({
      where: { id: orderItemId },
      data: {
        serialNumbers: JSON.stringify(updatedSerials),
      },
    });

    // Update the serial number counter
    await db.serialNumberCounter.update({
      where: { year },
      data: { lastCounter: counter.lastCounter + 1 },
    });

    // Create or update the manufactured unit record with the serial number
    if (manufacturedUnit) {
      manufacturedUnit = await db.manufacturedUnit.update({
        where: { id: manufacturedUnit.id },
        data: {
          serialNumber: newSerial,
        }
      });
    } else {
      manufacturedUnit = await db.manufacturedUnit.create({
        data: {
          orderItemId: orderItemId,
          unitIndex: nextUnitIndex,
          serialNumber: newSerial,
          manufacturingDate: unitManufacturingDate,
        }
      });
    }

    // Also update SerialSearch table for global search
    await db.serialSearch.create({
      data: {
        orderItemId,
        serialNumber: newSerial,
        orderId,
        description: `${orderItem.model?.family?.code || ''} ${orderItem.model?.name || orderItem.description}`,
      },
    });

    return NextResponse.json({
      success: true,
      serialNumber: newSerial,
      allSerialNumbers: updatedSerials,
    });
  } catch (error) {
    console.error('Error generating serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate serial number' },
      { status: 500 }
    );
  }
}
