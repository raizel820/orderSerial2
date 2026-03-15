/**
 * Admin API Route: Cleanup Blocked Serial Numbers
 * POST /api/admin/serial-numbers/cleanup-blocked - Clean up blocked serial numbers
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { year, action } = body;

    const service = getSerialNumberManagementService();

    if (action === 'cleanupBlocked') {
      // Delete all BLOCKED entries for the year
      const currentYear = year || new Date().getFullYear();
      const result = await db.serialNumberLedger.deleteMany({
        where: {
          year: currentYear,
          state: 'BLOCKED',
        },
      });

      return NextResponse.json({
        success: true,
        message: `Deleted ${result.count} blocked serial numbers`,
        count: result.count,
      });
    }

    if (action === 'cleanupExpired') {
      const count = await service.cleanupExpiredReservations();

      return NextResponse.json({
        success: true,
        message: `Cleaned up ${count} expired reservations`,
        count,
      });
    }

    if (action === 'resetYear') {
      // Delete all entries for the year (dangerous!)
      const currentYear = year || new Date().getFullYear();
      const count = await service.deleteAllForYear(currentYear);

      return NextResponse.json({
        success: true,
        message: `Deleted ${count} serial numbers for year ${currentYear}`,
        count,
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Supported: cleanupBlocked, cleanupExpired, resetYear' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in cleanup:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to cleanup' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const currentYear = year ? parseInt(year) : new Date().getFullYear();

    const service = getSerialNumberManagementService();
    const stats = await service.getStats(currentYear);

    return NextResponse.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
