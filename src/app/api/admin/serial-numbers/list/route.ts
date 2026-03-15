/**
 * Admin API Route: Serial Number Management
 * GET /api/admin/serial-numbers/list - List all serial numbers with full details
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSerialNumberManagementService } from '@/server/services/serialNumberManagementService';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const state = url.searchParams.get('state');
    const modelId = url.searchParams.get('modelId');
    const search = url.searchParams.get('search');

    const service = getSerialNumberManagementService();

    const filters: any = {};
    if (year) filters.year = parseInt(year);
    if (state) filters.state = state;
    if (modelId) filters.modelId = modelId;
    if (search) filters.search = search;

    const entries = await service.getAllWithDetails(filters);

    // Get stats for each year
    const years = await service.getYears();
    const stats = await Promise.all(
      years.map(async (y) => ({
        year: y,
        ...(await service.getStats(y)),
      }))
    );

    return NextResponse.json({
      success: true,
      entries,
      stats,
      years,
    });
  } catch (error) {
    console.error('Error fetching serial numbers:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch serial numbers' },
      { status: 500 }
    );
  }
}
