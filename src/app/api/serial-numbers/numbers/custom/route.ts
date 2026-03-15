/**
 * API Route: Reserve Custom Serial Number
 * POST /api/serial-numbers/numbers/custom
 *
 * Similar to /api/invoices/numbers/custom, /api/proformas/numbers/custom
 * Reserves a specific custom serial number for a given year
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { year, seq, modelId, modelCode, isCustomized, customizationVersion, reservedBy } = body;

    if (!seq || seq < 1) {
      return NextResponse.json(
        { error: 'seq is required and must be a positive number' },
        { status: 400 }
      );
    }

    if (!modelCode) {
      return NextResponse.json(
        { error: 'modelCode is required' },
        { status: 400 }
      );
    }

    const service = getSerialNumberManagementService();
    const targetYear = year || new Date().getFullYear();

    // Validate availability first
    const validation = await service.validateAvailableForYear(targetYear, seq);
    if (!validation.available) {
      return NextResponse.json(
        { error: validation.reason },
        { status: 400 }
      );
    }

    const result = await service.reserveCustomForYear(
      targetYear,
      seq,
      {
        modelId,
        modelCode,
        isCustomized: isCustomized || false,
        customizationVersion,
      },
      reservedBy || `serial-custom-${Date.now()}`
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
    console.error('Error reserving custom serial number:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to reserve custom serial number' },
      { status: 500 }
    );
  }
}
