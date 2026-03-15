/**
 * Admin API Route: Serial Number [seq] Management
 * GET /api/admin/serial-numbers/[seq] - Get specific serial number details
 * DELETE /api/admin/serial-numbers/[seq] - Delete a serial number entry
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ seq: string }> }
) {
  try {
    const { seq } = await params;
    const url = new URL(request.url);
    const year = url.searchParams.get('year');

    if (!year) {
      return NextResponse.json(
        { error: 'year parameter is required' },
        { status: 400 }
      );
    }

    const entry = await db.serialNumberLedger.findFirst({
      where: {
        seq: parseInt(seq),
        year: parseInt(year),
      },
      include: {
        orderItem: {
          include: {
            order: {
              select: {
                id: true,
                fullNumber: true,
                type: true,
                customerName: true,
              },
            },
          },
        },
      },
    });

    if (!entry) {
      return NextResponse.json(
        { error: 'Serial number not found' },
        { status: 404 }
      );
    }

    // Get model details if available
    let model = null;
    if (entry.modelId) {
      model = await db.machineModel.findUnique({
        where: { id: entry.modelId },
        include: { family: true },
      });
    }

    return NextResponse.json({
      success: true,
      entry: {
        ...entry,
        model,
      },
    });
  } catch (error) {
    console.error('Error fetching serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch serial number' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ seq: string }> }
) {
  try {
    const { seq } = await params;
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const markAsReusable = url.searchParams.get('reusable') === 'true';
    const markAsBlocked = url.searchParams.get('blocked') === 'true';

    if (!year) {
      return NextResponse.json(
        { error: 'year parameter is required' },
        { status: 400 }
      );
    }

    const service = getSerialNumberManagementService();
    const seqNum = parseInt(seq);
    const yearNum = parseInt(year);

    // Find the entry first
    const entry = await db.serialNumberLedger.findFirst({
      where: {
        seq: seqNum,
        year: yearNum,
      },
    });

    if (!entry) {
      return NextResponse.json(
        { error: 'Serial number not found' },
        { status: 404 }
      );
    }

    if (markAsReusable && entry.state === 'USED') {
      // Mark as reusable instead of deleting
      await service.markNumberReusable(seqNum, yearNum);
      return NextResponse.json({
        success: true,
        message: 'Serial number marked as reusable',
      });
    }

    if (markAsBlocked && entry.state === 'USED') {
      // Mark as blocked instead of deleting
      await service.blockNumber(seqNum, yearNum);
      return NextResponse.json({
        success: true,
        message: 'Serial number blocked',
      });
    }

    // Only allow deletion of RESERVED, REUSABLE, or BLOCKED entries
    if (entry.state === 'USED') {
      return NextResponse.json(
        { error: 'Cannot delete a USED serial number. Mark it as reusable or blocked first.' },
        { status: 400 }
      );
    }

    await service.deleteEntry(entry.id);

    return NextResponse.json({
      success: true,
      message: 'Serial number deleted',
    });
  } catch (error) {
    console.error('Error deleting serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete serial number' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ seq: string }> }
) {
  try {
    const { seq } = await params;
    const body = await request.json();
    const { year, state, manufacturingDate, notes } = body;

    if (!year) {
      return NextResponse.json(
        { error: 'year is required' },
        { status: 400 }
      );
    }

    const seqNum = parseInt(seq);
    const yearNum = parseInt(year);

    // Find the entry
    const entry = await db.serialNumberLedger.findFirst({
      where: {
        seq: seqNum,
        year: yearNum,
      },
    });

    if (!entry) {
      return NextResponse.json(
        { error: 'Serial number not found' },
        { status: 404 }
      );
    }

    // Update the entry
    const updateData: any = {};
    if (state) updateData.state = state;
    if (manufacturingDate !== undefined) updateData.manufacturingDate = manufacturingDate ? new Date(manufacturingDate) : null;

    const updated = await db.serialNumberLedger.update({
      where: { id: entry.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      entry: updated,
    });
  } catch (error) {
    console.error('Error updating serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update serial number' },
      { status: 500 }
    );
  }
}
