/**
 * API Route: Serial Number Management
 * GET /api/serial-numbers - Get all serial numbers with optional filters
 * POST /api/serial-numbers/next - Reserve next serial number
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const state = url.searchParams.get('state');
    const modelId = url.searchParams.get('modelId');
    const search = url.searchParams.get('search');
    const statsOnly = url.searchParams.get('statsOnly') === 'true';
    const yearsOnly = url.searchParams.get('yearsOnly') === 'true';

    const service = getSerialNumberManagementService();

    // Get all years that have serial numbers
    if (yearsOnly) {
      const years = await service.getYears();
      return NextResponse.json({
        success: true,
        years,
      });
    }

    // Get statistics only
    if (statsOnly && year) {
      const stats = await service.getStats(parseInt(year));
      return NextResponse.json({
        success: true,
        stats,
      });
    }

    // Get all entries with details
    const filters: any = {};
    if (year) filters.year = parseInt(year);
    if (state) filters.state = state;
    if (modelId) filters.modelId = modelId;
    if (search) filters.search = search;

    const entries = await service.getAllWithDetails(filters);

    return NextResponse.json({
      success: true,
      entries,
      total: entries.length,
    });
  } catch (error) {
    console.error('Error fetching serial numbers:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch serial numbers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, year, seq, modelId, modelCode, isCustomized, customizationVersion, reservedBy, reservationId, orderItemId, manufacturingDate } = body;

    const service = getSerialNumberManagementService();
    const currentYear = year || new Date().getFullYear();

    switch (action) {
      case 'reserveNext': {
        if (!modelCode) {
          return NextResponse.json(
            { error: 'modelCode is required for reserveNext' },
            { status: 400 }
          );
        }

        const result = await service.reserveNextForYear(
          currentYear,
          { modelId, modelCode, isCustomized, customizationVersion },
          reservedBy || `api-${Date.now()}`
        );

        return NextResponse.json({
          success: true,
          ...result,
        });
      }

      case 'reserveReuse': {
        if (!year || !seq) {
          return NextResponse.json(
            { error: 'year and seq are required for reserveReuse' },
            { status: 400 }
          );
        }

        const result = await service.reserveSpecificForYear(
          year,
          seq,
          reservedBy || `api-${Date.now()}`
        );

        return NextResponse.json({
          success: true,
          ...result,
        });
      }

      case 'reserveCustom': {
        if (!seq || !modelCode) {
          return NextResponse.json(
            { error: 'seq and modelCode are required for reserveCustom' },
            { status: 400 }
          );
        }

        const result = await service.reserveCustomForYear(
          currentYear,
          seq,
          { modelId, modelCode, isCustomized, customizationVersion },
          reservedBy || `api-${Date.now()}`
        );

        return NextResponse.json({
          success: true,
          ...result,
        });
      }

      case 'finalize': {
        if (!year || !seq || !reservationId) {
          return NextResponse.json(
            { error: 'year, seq, and reservationId are required for finalize' },
            { status: 400 }
          );
        }

        await service.finalizeReservation(
          year,
          seq,
          reservationId,
          orderItemId,
          manufacturingDate ? new Date(manufacturingDate) : undefined
        );

        return NextResponse.json({
          success: true,
          message: 'Serial number reservation finalized',
        });
      }

      case 'release': {
        if (!year || !seq) {
          return NextResponse.json(
            { error: 'year and seq are required for release' },
            { status: 400 }
          );
        }

        await service.releaseReservation(year, seq);

        return NextResponse.json({
          success: true,
          message: 'Serial number reservation released',
        });
      }

      case 'markReusable': {
        if (!year || !seq) {
          return NextResponse.json(
            { error: 'year and seq are required for markReusable' },
            { status: 400 }
          );
        }

        await service.markNumberReusable(seq, year);

        return NextResponse.json({
          success: true,
          message: 'Serial number marked as reusable',
        });
      }

      case 'block': {
        if (!year || !seq) {
          return NextResponse.json(
            { error: 'year and seq are required for block' },
            { status: 400 }
          );
        }

        await service.blockNumber(seq, year);

        return NextResponse.json({
          success: true,
          message: 'Serial number blocked',
        });
      }

      case 'cleanupExpired': {
        const count = await service.cleanupExpiredReservations();

        return NextResponse.json({
          success: true,
          message: `Cleaned up ${count} expired reservations`,
          count,
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action. Supported: reserveNext, reserveReuse, reserveCustom, finalize, release, markReusable, block, cleanupExpired' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error processing serial number request:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
