/**
 * Serial Number Management Service
 * Provides year-based sequence number generation and management for serial numbers
 * Similar to InvoiceNumberingService but adapted for serial number tracking
 *
 * Serial Number Format: XXXXXX-YYYYMM-MODEL[-Cv#]
 * - XXXXXX: 6-digit sequence number (year-based)
 * - YYYYMM: Year and month
 * - MODEL: Machine model code
 * - -Cv#: Optional customization suffix
 *
 * Custom Number Logic:
 * - AUTO- prefix: Auto-generated numbers (tracked separately)
 * - CUSTOM- prefix: Custom numbers (don't affect auto-numbering)
 * - REUSE- prefix: Reused numbers (don't affect auto-numbering)
 */

import { db } from '@/lib/db';
import { generateSerialNumber, parseSerialNumber } from '../utils/serialGenerator';

export interface ReserveSerialResult {
  seq: number;
  year: number;
  serialNumber: string;
  reservationId: string;
  expiresAt: string; // ISO date string
}

export interface GetNextSerialResult {
  seq: number;
  year: number;
}

export interface SerialNumberOptions {
  modelId?: string;
  modelCode: string;
  isCustomized?: boolean;
  customizationVersion?: number;
}

export class SerialNumberManagementService {
  /**
   * Get the highest auto-generated seq for a year
   * Looks for entries with AUTO- prefix in reservedBy
   */
  private async getHighestAutoSeq(year: number): Promise<number> {
    const autoNumbers = await db.serialNumberLedger.findMany({
      where: {
        year,
        reservedBy: {
          startsWith: 'AUTO-',
        },
      },
      orderBy: {
        seq: 'desc',
      },
      select: {
        seq: true,
      },
      take: 1,
    });

    return autoNumbers[0]?.seq || 0;
  }

  /**
   * Reserve the next serial number for a specific year
   * This creates an entry in SerialNumberLedger table with RESERVED state
   *
   * Logic:
   * 1. Start from the highest auto-generated seq + 1
   * 2. Skip any used/reserved numbers
   * 3. Continue until find an available number
   */
  async reserveNextForYear(
    year: number,
    options: SerialNumberOptions,
    reservedBy: string
  ): Promise<ReserveSerialResult> {
    // Get the highest auto-generated seq
    let candidateSeq = await this.getHighestAutoSeq(year) + 1;

    // Find the next available number, skipping any used/reserved ones
    while (true) {
      // Check if this number already exists in SerialNumberLedger
      const existingNumber = await db.serialNumberLedger.findFirst({
        where: {
          year,
          seq: candidateSeq,
          state: {
            in: ['USED', 'RESERVED'], // Skip used and reserved numbers
          },
        },
        select: { seq: true },
      });

      if (!existingNumber) {
        // This number is available
        break;
      }

      // Number is already used or reserved, try the next one
      candidateSeq++;

      // Safety check: prevent infinite loop
      if (candidateSeq > 999999) {
        throw new Error(`Unable to find an available serial number. Tried ${candidateSeq} numbers.`);
      }
    }

    // Create the full reservation ID with AUTO prefix
    const reservationId = `AUTO-${reservedBy}-${year}-${candidateSeq}-${Date.now()}`;

    // Generate the serial number
    const now = new Date();
    const serialNumber = generateSerialNumber({
      globalCounter: candidateSeq,
      year: year,
      month: now.getMonth() + 1,
      modelCode: options.modelCode,
      isCustomized: options.isCustomized,
      version: options.customizationVersion,
    });

    // Create SerialNumberLedger entry with RESERVED state directly
    const ledgerEntry = await db.serialNumberLedger.create({
      data: {
        year,
        seq: candidateSeq,
        state: 'RESERVED',
        reservedBy: reservationId,  // Save with AUTO prefix
        reservedAt: now,
        serialNumber,
        modelId: options.modelId,
        modelCode: options.modelCode,
        isCustomized: options.isCustomized || false,
        customizationVersion: options.customizationVersion,
      },
    });

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    return {
      seq: ledgerEntry.seq,
      year,
      serialNumber: ledgerEntry.serialNumber!,
      reservationId,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /**
   * Reserve multiple serial numbers for an order item
   */
  async reserveSerialNumbersForOrderItem(
    year: number,
    quantity: number,
    options: SerialNumberOptions,
    orderItemId: string
  ): Promise<ReserveSerialResult[]> {
    const results: ReserveSerialResult[] = [];

    for (let i = 0; i < quantity; i++) {
      const result = await this.reserveNextForYear(
        year,
        options,
        `${orderItemId}-unit-${i}`
      );
      results.push(result);
    }

    return results;
  }

  /**
   * Finalize a reservation (convert to USED state)
   * Called when a serial number is assigned to an order item
   *
   * Only updates internal tracking for AUTO- prefix numbers
   */
  async finalizeReservation(
    year: number,
    seq: number,
    reservationId: string,
    orderItemId?: string,
    manufacturingDate?: Date
  ): Promise<void> {
    // Find the reservation by year and seq, filtering by state
    const ledgerEntry = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
        state: 'RESERVED',
      },
    });

    if (!ledgerEntry) {
      throw new Error(`Serial number reservation ${year}-${seq} not found`);
    }

    if (ledgerEntry.reservedBy !== reservationId) {
      throw new Error(`Serial number reservation ${year}-${seq} ownership mismatch`);
    }

    // Check if reservation has expired
    if (ledgerEntry.reservedAt) {
      const now = new Date();
      const expiresAt = new Date(
        ledgerEntry.reservedAt.getTime() + 10 * 60 * 1000
      );

      if (now > expiresAt) {
        throw new Error(`Serial number reservation ${year}-${seq} has expired`);
      }
    }

    // Update to USED state
    await db.serialNumberLedger.update({
      where: {
        id: ledgerEntry.id,
      },
      data: {
        state: 'USED',
        reservedBy: null,
        reservedAt: null,
        orderItemId: orderItemId || null,
        manufacturingDate: manufacturingDate || null,
      },
    });
  }

  /**
   * Validate if a specific seq is available for a given year
   */
  async validateAvailableForYear(
    year: number,
    seq: number
  ): Promise<{ available: boolean; reason: string }> {
    const existing = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
      },
    });

    if (!existing) {
      return { available: true, reason: 'Serial number is available' };
    }

    if (existing.state === 'USED') {
      return { available: false, reason: 'Serial number is currently in use' };
    }

    if (existing.state === 'RESERVED') {
      return { available: false, reason: 'Serial number is reserved' };
    }

    // REUSABLE and BLOCKED states
    if (existing.state === 'BLOCKED') {
      return { available: false, reason: 'Serial number is blocked' };
    }

    return { available: true, reason: 'Serial number is available for reuse' };
  }

  /**
   * Get reusable serial numbers for a specific year
   */
  async getReusableNumbers(year: number): Promise<Array<{
    seq: number;
    year: number;
    serialNumber: string;
    modelCode: string;
    reservedAt: Date | null;
  }>> {
    const reusableNumbers = await db.serialNumberLedger.findMany({
      where: {
        year,
        state: 'REUSABLE',
      },
      orderBy: {
        seq: 'asc',
      },
      select: {
        seq: true,
        year: true,
        serialNumber: true,
        modelCode: true,
        reservedAt: true,
      },
    });

    return reusableNumbers.map(n => ({
      seq: n.seq,
      year: n.year,
      serialNumber: n.serialNumber!,
      modelCode: n.modelCode!,
      reservedAt: n.reservedAt,
    }));
  }

  /**
   * Reserve a specific serial number for reuse
   * This updates an existing REUSABLE entry to RESERVED state
   *
   * Note: Uses REUSE- prefix to mark this as reused
   */
  async reserveSpecificForYear(
    year: number,
    seq: number,
    reservedBy: string
  ): Promise<ReserveSerialResult> {
    const reservedAt = new Date();
    const expiresAt = new Date(reservedAt.getTime() + 10 * 60 * 1000); // 10 minutes TTL
    const reservationId = `REUSE-${reservedBy}-${year}-${seq}-${reservedAt.getTime()}`;

    // Find the existing entry
    const existingEntry = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
        state: 'REUSABLE',
      },
    });

    if (!existingEntry) {
      throw new Error(`Serial number ${seq}/${year} is not available for reuse`);
    }

    // Update SerialNumberLedger entry to RESERVED state
    await db.serialNumberLedger.update({
      where: {
        id: existingEntry.id,
      },
      data: {
        state: 'RESERVED',
        reservedBy: reservationId,  // Save with REUSE prefix
        reservedAt,
      },
    });

    return {
      seq,
      year,
      serialNumber: existingEntry.serialNumber!,
      reservationId,  // Return the same reservationId that was saved
      expiresAt: expiresAt.toISOString(),  // 10 minutes from now
    };
  }

  /**
   * Reserve a specific custom serial number for a year
   * Handles new numbers and REUSABLE entries
   *
   * Note: Uses CUSTOM- prefix to mark this as custom
   */
  async reserveCustomForYear(
    year: number,
    seq: number,
    options: SerialNumberOptions,
    reservedBy: string
  ): Promise<ReserveSerialResult> {
    const reservedAt = new Date();
    const expiresAt = new Date(reservedAt.getTime() + 10 * 60 * 1000); // 10 minutes TTL
    const reservationId = `CUSTOM-${reservedBy}-${year}-${seq}-${reservedAt.getTime()}`;

    // Generate the serial number
    const now = new Date();
    const serialNumber = generateSerialNumber({
      globalCounter: seq,
      year: year,
      month: now.getMonth() + 1,
      modelCode: options.modelCode,
      isCustomized: options.isCustomized,
      version: options.customizationVersion,
    });

    // Check if number already exists
    const existingNumber = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
      },
    });

    if (!existingNumber) {
      // Case 1: Number doesn't exist - create it as RESERVED (new custom number)
      const ledgerEntry = await db.serialNumberLedger.create({
        data: {
          year,
          seq,
          state: 'RESERVED',
          reservedBy: reservationId,
          reservedAt,
          serialNumber,
          modelId: options.modelId,
          modelCode: options.modelCode,
          isCustomized: options.isCustomized || false,
          customizationVersion: options.customizationVersion,
        },
      });

      return {
        seq: ledgerEntry.seq,
        year,
        serialNumber: ledgerEntry.serialNumber!,
        reservationId,
        expiresAt: expiresAt.toISOString(),
      };
    }

    // Case 2: Number exists - check state
    if (existingNumber.state === 'USED') {
      throw new Error(`Serial number ${seq}/${year} is already in use`);
    }

    if (existingNumber.state === 'RESERVED') {
      // Check if reservation is expired
      if (existingNumber.reservedAt) {
        const now = new Date();
        const expiredAt = new Date(
          existingNumber.reservedAt.getTime() + 10 * 60 * 1000
        );
        if (now <= expiredAt) {
          throw new Error(`Serial number ${seq}/${year} is currently reserved`);
        }
        // Reservation expired - can reclaim it
      }
    }

    if (existingNumber.state === 'BLOCKED') {
      throw new Error(`Serial number ${seq}/${year} is blocked and cannot be used`);
    }

    // Case 3: Number is REUSABLE (or has expired reservation) - update to RESERVED
    await db.serialNumberLedger.update({
      where: {
        id: existingNumber.id,
      },
      data: {
        state: 'RESERVED',
        reservedBy: reservationId,
        reservedAt,
        serialNumber, // Update serial number with new model code if needed
        modelId: options.modelId,
        modelCode: options.modelCode,
        isCustomized: options.isCustomized || false,
        customizationVersion: options.customizationVersion,
      },
    });

    return {
      seq,
      year,
      serialNumber,
      reservationId,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /**
   * Get the next sequence for a year (without reserving)
   */
  async getNextForYear(year: number): Promise<GetNextSerialResult> {
    // Find the highest seq for this year from SerialNumberLedger table
    const maxSerial = await db.serialNumberLedger.findFirst({
      where: {
        year,
      },
      orderBy: {
        seq: 'desc',
      },
      select: {
        seq: true,
      },
    });

    const nextSeq = (maxSerial?.seq || 0) + 1;

    return {
      seq: nextSeq,
      year,
    };
  }

  /**
   * Release an expired reservation
   */
  async releaseReservation(year: number, seq: number): Promise<void> {
    await db.serialNumberLedger.deleteMany({
      where: {
        year,
        seq,
        state: 'RESERVED',
      },
    });
  }

  /**
   * Mark a serial number as blocked (used and cannot be reused)
   * Called when deleting an order without serial number reuse permission
   */
  async blockNumber(seq: number, year: number): Promise<void> {
    const ledgerEntry = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
      },
    });

    if (!ledgerEntry) {
      throw new Error(`Serial number ${year}-${seq} not found`);
    }

    if (ledgerEntry.state !== 'USED') {
      throw new Error(`Serial number ${year}-${seq} is not in used state`);
    }

    await db.serialNumberLedger.update({
      where: {
        id: ledgerEntry.id,
      },
      data: {
        state: 'BLOCKED',
      },
    });
  }

  /**
   * Mark a serial number as reusable (used but can be reused)
   * Called when deleting an order with serial number reuse permission
   */
  async markNumberReusable(seq: number, year: number): Promise<void> {
    const ledgerEntry = await db.serialNumberLedger.findFirst({
      where: {
        year,
        seq,
      },
    });

    if (!ledgerEntry) {
      throw new Error(`Serial number ${year}-${seq} not found`);
    }

    if (ledgerEntry.state !== 'USED') {
      throw new Error(`Serial number ${year}-${seq} is not in used state`);
    }

    await db.serialNumberLedger.update({
      where: {
        id: ledgerEntry.id,
      },
      data: {
        state: 'REUSABLE',
        orderItemId: null,
        manufacturingDate: null,
      },
    });
  }

  /**
   * Get all serial numbers for a specific year with optional filtering
   */
  async getNumbersForYear(
    year: number,
    state?: 'USED' | 'RESERVED' | 'REUSABLE' | 'BLOCKED'
  ): Promise<Array<{
    id: string;
    seq: number;
    year: number;
    state: string;
    serialNumber: string | null;
    modelCode: string | null;
    modelId: string | null;
    isCustomized: boolean;
    customizationVersion: number | null;
    orderItemId: string | null;
    manufacturingDate: Date | null;
    reservedBy: string | null;
    reservedAt: Date | null;
    createdAt: Date;
  }>> {
    const where: any = { year };
    if (state) {
      where.state = state;
    }

    return db.serialNumberLedger.findMany({
      where,
      orderBy: {
        seq: 'asc',
      },
    });
  }

  /**
   * Get statistics for serial number management
   */
  async getStats(year: number): Promise<{
    total: number;
    used: number;
    reserved: number;
    reusable: number;
    blocked: number;
    nextAvailable: number;
  }> {
    const [total, used, reserved, reusable, blocked] = await Promise.all([
      db.serialNumberLedger.count({ where: { year } }),
      db.serialNumberLedger.count({ where: { year, state: 'USED' } }),
      db.serialNumberLedger.count({ where: { year, state: 'RESERVED' } }),
      db.serialNumberLedger.count({ where: { year, state: 'REUSABLE' } }),
      db.serialNumberLedger.count({ where: { year, state: 'BLOCKED' } }),
    ]);

    const nextAvailable = await this.getNextForYear(year);

    return {
      total,
      used,
      reserved,
      reusable,
      blocked,
      nextAvailable: nextAvailable.seq,
    };
  }

  /**
   * Get all years that have serial number records
   */
  async getYears(): Promise<number[]> {
    const years = await db.serialNumberLedger.findMany({
      select: {
        year: true,
      },
      distinct: ['year'],
      orderBy: {
        year: 'desc',
      },
    });

    return years.map(y => y.year);
  }

  /**
   * Clean up expired reservations
   */
  async cleanupExpiredReservations(): Promise<number> {
    const now = new Date();
    const expiredThreshold = new Date(now.getTime() - 10 * 60 * 1000); // 10 minutes ago

    const result = await db.serialNumberLedger.deleteMany({
      where: {
        state: 'RESERVED',
        reservedAt: {
          lt: expiredThreshold,
        },
      },
    });

    return result.count;
  }

  /**
   * Get all serial number entries with full details (for management UI)
   */
  async getAllWithDetails(filters?: {
    year?: number;
    state?: string;
    modelId?: string;
    search?: string;
  }): Promise<Array<{
    id: string;
    seq: number;
    year: number;
    state: string;
    serialNumber: string | null;
    modelCode: string | null;
    modelId: string | null;
    isCustomized: boolean;
    customizationVersion: number | null;
    orderItemId: string | null;
    manufacturingDate: Date | null;
    reservedBy: string | null;
    reservedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    orderItem?: {
      id: string;
      description: string;
      order: {
        id: string;
        fullNumber: string;
        type: string;
        customerName: string;
      };
    } | null;
    model?: {
      id: string;
      name: string;
      code: string;
      family: {
        name: string;
      };
    } | null;
  }>> {
    const where: any = {};

    if (filters?.year) {
      where.year = filters.year;
    }
    if (filters?.state) {
      where.state = filters.state;
    }
    if (filters?.modelId) {
      where.modelId = filters.modelId;
    }
    if (filters?.search) {
      where.serialNumber = {
        contains: filters.search,
      };
    }

    const entries = await db.serialNumberLedger.findMany({
      where,
      orderBy: [
        { year: 'desc' },
        { seq: 'desc' },
      ],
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

    // Get model details for entries with modelId
    const modelIds = entries.filter(e => e.modelId).map(e => e.modelId!);
    const models = modelIds.length > 0 ? await db.machineModel.findMany({
      where: { id: { in: modelIds } },
      include: { family: true },
    }) : [];

    const modelMap = new Map(models.map(m => [m.id, m]));

    return entries.map(entry => ({
      ...entry,
      model: entry.modelId ? modelMap.get(entry.modelId) || null : null,
    }));
  }

  /**
   * Delete a serial number entry (admin only - use with caution)
   */
  async deleteEntry(id: string): Promise<void> {
    await db.serialNumberLedger.delete({
      where: { id },
    });
  }

  /**
   * Delete all entries for a year (admin only - use with caution)
   */
  async deleteAllForYear(year: number): Promise<number> {
    const result = await db.serialNumberLedger.deleteMany({
      where: { year },
    });
    return result.count;
  }
}

// Singleton instance
let serviceInstance: SerialNumberManagementService | null = null;

export function getSerialNumberManagementService(): SerialNumberManagementService {
  if (!serviceInstance) {
    serviceInstance = new SerialNumberManagementService();
  }
  return serviceInstance;
}
