import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { unitId, unitIds, deleteAll } = body;

    // Validate input
    if (!unitId && !unitIds && !deleteAll) {
      return NextResponse.json(
        { error: 'Either unitId, unitIds, or deleteAll must be provided' },
        { status: 400 }
      );
    }

    if (deleteAll) {
      // Delete all manufacturing history
      // Get all order items with serial numbers or manufacturing dates
      const orderItems = await db.orderItem.findMany({
        where: {
          OR: [
            { serialNumbers: { not: null } },
            { manufacturingDate: { not: null } }
          ]
        },
        include: {
          model: {
            select: {
              isManufactured: true
            }
          }
        }
      });

      // Filter only manufactured models
      const manufacturedItems = orderItems.filter(item => item.model?.isManufactured);

      // Update all items to clear manufacturing data
      await Promise.all(
        manufacturedItems.map(item =>
          db.orderItem.update({
            where: { id: item.id },
            data: {
              serialNumbers: null,
              manufacturingDate: null
            }
          })
        )
      );

      // Delete all ManufacturedUnit records
      await db.manufacturedUnit.deleteMany({});

      // Delete all SerialSearch records
      await db.serialSearch.deleteMany({});

      // Reset all SerialNumberCounter records to 0
      await db.serialNumberCounter.updateMany({
        data: {
          lastCounter: 0
        }
      });

      return NextResponse.json({
        success: true,
        message: `Deleted all manufacturing history, cleared ${manufacturedItems.length} items, deleted all unit records, reset all counters`,
        deletedCount: manufacturedItems.length
      });
    }

    if (unitIds && Array.isArray(unitIds)) {
      // Delete multiple units by their IDs
      // unitId format: orderItemId-index
      const updates = unitIds.map(async (id: string) => {
        const [orderItemId, index] = id.split('-');

        if (!orderItemId || index === undefined) {
          console.error('Invalid unit ID format:', id);
          return null;
        }

        const orderItem = await db.orderItem.findUnique({
          where: { id: orderItemId },
          include: {
            model: {
              select: {
                isManufactured: true
              }
            }
          }
        });

        if (!orderItem || !orderItem.model?.isManufactured) {
          console.error('Order item not found or not manufactured:', orderItemId);
          return null;
        }

        const serialNumbers = orderItem.serialNumbers ? JSON.parse(orderItem.serialNumbers) : [];
        const serialIndex = parseInt(index, 10);
        const serialNumber = serialNumbers[serialIndex];

        if (serialIndex >= 0 && serialIndex < serialNumbers.length) {
          // Remove the serial number at the specified index
          serialNumbers.splice(serialIndex, 1);

          // Delete the ManufacturedUnit record for this unit
          await db.manufacturedUnit.deleteMany({
            where: {
              orderItemId: orderItemId,
              unitIndex: serialIndex
            }
          });

          // Delete from SerialSearch if serial number exists
          if (serialNumber) {
            await db.serialSearch.deleteMany({
              where: {
                orderItemId: orderItemId,
                serialNumber: serialNumber
              }
            });
          }

          // If no more serial numbers, also clear manufacturing date
          const updateData: any = {
            serialNumbers: serialNumbers.length > 0 ? JSON.stringify(serialNumbers) : null,
          };

          if (serialNumbers.length === 0 && orderItem.quantity === 1) {
            // If this was the last serial number and it's a single quantity item, clear manufacturing date too
            updateData.manufacturingDate = null;
          }

          return db.orderItem.update({
            where: { id: orderItemId },
            data: updateData
          });
        }

        return null;
      });

      const results = await Promise.all(updates);
      const successfulUpdates = results.filter(r => r !== null);

      return NextResponse.json({
        success: true,
        message: `Deleted ${successfulUpdates.length} unit(s)`,
        deletedCount: successfulUpdates.length
      });
    }

    if (unitId) {
      // Delete single unit
      // unitId format: orderItemId-index
      const [orderItemId, index] = unitId.split('-');

      if (!orderItemId || index === undefined) {
        return NextResponse.json(
          { error: 'Invalid unit ID format' },
          { status: 400 }
        );
      }

      const orderItem = await db.orderItem.findUnique({
        where: { id: orderItemId },
        include: {
          model: {
            select: {
              isManufactured: true
            }
          }
        }
      });

      if (!orderItem) {
        return NextResponse.json(
          { error: 'Order item not found' },
          { status: 404 }
        );
      }

      if (!orderItem.model?.isManufactured) {
        return NextResponse.json(
          { error: 'This item is not a manufactured model' },
          { status: 400 }
        );
      }

      const serialNumbers = orderItem.serialNumbers ? JSON.parse(orderItem.serialNumbers) : [];
      const serialIndex = parseInt(index, 10);
      const serialNumber = serialNumbers[serialIndex];

      if (serialIndex < 0 || serialIndex >= serialNumbers.length) {
        return NextResponse.json(
          { error: 'Invalid serial number index' },
          { status: 400 }
        );
      }

      // Remove the serial number at the specified index
      serialNumbers.splice(serialIndex, 1);

      // Delete the ManufacturedUnit record for this unit
      await db.manufacturedUnit.deleteMany({
        where: {
          orderItemId: orderItemId,
          unitIndex: serialIndex
        }
      });

      // Delete from SerialSearch if serial number exists
      if (serialNumber) {
        await db.serialSearch.deleteMany({
          where: {
            orderItemId: orderItemId,
            serialNumber: serialNumber
          }
        });
      }

      // If no more serial numbers, also clear manufacturing date
      const updateData: any = {
        serialNumbers: serialNumbers.length > 0 ? JSON.stringify(serialNumbers) : null,
      };

      if (serialNumbers.length === 0 && orderItem.quantity === 1) {
        // If this was the last serial number and it's a single quantity item, clear manufacturing date too
        updateData.manufacturingDate = null;
      }

      const updatedItem = await db.orderItem.update({
        where: { id: orderItemId },
        data: updateData
      });

      return NextResponse.json({
        success: true,
        message: 'Unit deleted successfully',
        deletedItem: updatedItem
      });
    }

    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error deleting manufacturing history:', error);
    return NextResponse.json(
      { error: 'Failed to delete manufacturing history' },
      { status: 500 }
    );
  }
}
