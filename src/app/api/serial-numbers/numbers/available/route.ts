/**
 * API Route: Get Available/Reusable Serial Numbers
 * GET /api/serial-numbers/numbers/available
 *
 * Similar to /api/invoices/numbers/available, /api/proformas/numbers/available
 * Returns serial numbers that are available for reuse (REUSABLE state)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const targetYear = year ? parseInt(year) : new Date().getFullYear();

    const service = getSerialNumberManagementService();
    const numbers = await service.getReusableNumbers(targetYear);

    return NextResponse.json({
      success: true,
      numbers: numbers.map(n => ({
        seq: n.seq,
        year: n.year,
        serialNumber: n.serialNumber,
        modelCode: n.modelCode,
        reservedAt: n.reservedAt,
        deletedAt: n.reservedAt, // For consistency with document API
        notes: null,
      })),
      total: numbers.length,
    });
  } catch (error) {
    console.error('Error fetching available serial numbers:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch available serial numbers' },
      { status: 500 }
    );
  }
}

