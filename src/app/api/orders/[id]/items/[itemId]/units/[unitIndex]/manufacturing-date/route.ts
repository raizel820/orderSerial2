import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string; unitIndex: string }> }
) {
  try {
    const { manufacturingDate } = await request.json();

    if (!manufacturingDate) {
      return NextResponse.json(
        { error: 'Manufacturing date is required' },
        { status: 400 }
      );
    }

    const { id, itemId, unitIndex: unitIndexStr } = await params;
    const unitIndex = parseInt(unitIndexStr, 10);

    if (isNaN(unitIndex) || unitIndex < 0) {
      return NextResponse.json(
        { error: 'Invalid unit index' },
        { status: 400 }
      );
    }

    // Find or create the manufactured unit record
    let manufacturedUnit = await db.manufacturedUnit.findFirst({
      where: {
        orderItemId: itemId,
        unitIndex
      }
    });

    if (manufacturedUnit) {
      // Update existing record
      manufacturedUnit = await db.manufacturedUnit.update({
        where: { id: manufacturedUnit.id },
        data: {
          manufacturingDate: new Date(manufacturingDate),
        }
      });
    } else {
      // Create new record
      manufacturedUnit = await db.manufacturedUnit.create({
        data: {
          orderItemId: params.itemId,
          unitIndex,
          manufacturingDate: new Date(manufacturingDate),
        }
      });
    }

    return NextResponse.json({
      success: true,
      unit: {
        ...manufacturedUnit,
        manufacturingDate: manufacturedUnit.manufacturingDate?.toISOString()
      }
    });
  } catch (error) {
    console.error('Error updating unit manufacturing date:', error);
    return NextResponse.json(
      { error: 'Failed to update unit manufacturing date' },
      { status: 500 }
    );
  }
}
