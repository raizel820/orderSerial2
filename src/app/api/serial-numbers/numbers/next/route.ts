/**
 * API Route: Reserve Next Serial Number
 * POST /api/serial-numbers/numbers/next
 *
 * Similar to /api/invoices/numbers/next, /api/proformas/numbers/next, etc.
 * Reserves the next available serial number for a given year
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { year, modelId, modelCode, isCustomized, customizationVersion, reservedBy } = body;

    if (!modelCode) {
      return NextResponse.json(
        { error: 'modelCode is required' },
        { status: 400 }
      );
    }

    const service = getSerialNumberManagementService();
    const targetYear = year || new Date().getFullYear();

    const result = await service.reserveNextForYear(
      targetYear,
      {
        modelId,
        modelCode,
        isCustomized: isCustomized || false,
        customizationVersion,
      },
      reservedBy || `serial-reservation-${Date.now()}`
    );

    return NextResponse.json({
      success: true,
      seq: result.seq,
      year: result.year,
      serialNumber: result.serialNumber,
      reservationId: result.reservationId,
      expiresAt: result.expiresAt,
      fullNumber: result.serialNumber, // For consistency with document numbering
    });
  } catch (error) {
    console.error('Error reserving next serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to reserve serial number' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const targetYear = year ? parseInt(year) : new Date().getFullYear();

    const service = getSerialNumberManagementService();
    const result = await service.getNextForYear(targetYear);

    return NextResponse.json({
      success: true,
      seq: result.seq,
      year: result.year,
    });
  } catch (error) {
    console.error('Error getting next serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get next serial number' },
      { status: 500 }
    );
  }
}
