/**
 * API Route: Reuse Serial Number
 * POST /api/serial-numbers/numbers/reuse
 *
 * Similar to /api/invoices/numbers/reuse, /api/proformas/numbers/reuse
 * Reserves a reusable serial number for a given year
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { year, seq, reservedBy } = body;

    if (!seq || seq < 1) {
      return NextResponse.json(
        { error: 'seq is required and must be a positive number' },
        { status: 400 }
      );
    }

    if (!year) {
      return NextResponse.json(
        { error: 'year is required' },
        { status: 400 }
      );
    }

    const service = getSerialNumberManagementService();
    const result = await service.reserveSpecificForYear(
      year,
      seq,
      reservedBy || `serial-reuse-${Date.now()}`
    );

    return NextResponse.json({
      success: true,
      seq: result.seq,
      year: result.year,
      serialNumber: result.serialNumber,
      reservationId: result.reservationId,
      expiresAt: result.expiresAt,
      fullNumber: result.serialNumber,
    });
  } catch (error) {
    console.error('Error reusing serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to reuse serial number' },
      { status: 500 }
    );
  }
}
