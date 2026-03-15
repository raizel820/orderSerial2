"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Search, Package, Calendar, Hash, FileText, Trash2, CheckSquare2, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

interface ManufacturingUnit {
  id: string;
  name: string;
  code: string;
  manufacturingDate: string | null;
  serialNumber: string;
  orderNumber: string;
  orderType: string;
  orderId: string;
  customerId: string | null;
  customerName: string;
}

interface ManufacturingHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ManufacturingHistoryDialog({
  open,
  onOpenChange,
}: ManufacturingHistoryDialogProps) {
  const { toast } = useToast();
  const [units, setUnits] = useState<ManufacturingUnit[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const unitsPerPage = 10;

  // Selection state
  const [selectedUnitIds, setSelectedUnitIds] = useState<Set<string>>(new Set());

  // Delete confirmation dialogs
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteAllConfirmOpen, setDeleteAllConfirmOpen] = useState(false);
  const [unitToDelete, setUnitToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredUnits = units.filter((unit) => {
    const searchLower = search.toLowerCase();
    return (
      unit.serialNumber.toLowerCase().includes(searchLower) ||
      unit.code.toLowerCase().includes(searchLower) ||
      unit.name.toLowerCase().includes(searchLower) ||
      unit.orderNumber.toLowerCase().includes(searchLower) ||
      unit.customerName.toLowerCase().includes(searchLower)
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredUnits.length / unitsPerPage);
  const startIndex = (page - 1) * unitsPerPage;
  const endIndex = startIndex + unitsPerPage;
  const paginatedUnits = filteredUnits.slice(startIndex, endIndex);

  const getOrderTypeColor = (type: string) => {
    switch (type) {
      case 'INVOICE':
        return 'default';
      case 'PROFORMA':
        return 'secondary';
      case 'PURCHASE_ORDER':
        return 'outline';
      case 'DELIVERY_NOTE':
        return 'default';
      default:
        return 'secondary';
    }
  };

  // Fetch all manufacturing history when dialog opens
  useEffect(() => {
    if (open) {
      fetchAllManufacturingHistory();
      setPage(1); // Reset to first page
      setSearch(""); // Reset search
    }
  }, [open]);

  const fetchAllManufacturingHistory = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/machines/manufacturing-history?all=true');
      if (response.ok) {
        const data = await response.json();
        setUnits(data.units || []);
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to fetch manufacturing history",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching manufacturing history:", error);
      toast({
        title: "Error",
        description: "Failed to fetch manufacturing history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Selection handlers
  const toggleSelectUnit = (unitId: string) => {
    const newSelected = new Set(selectedUnitIds);
    if (newSelected.has(unitId)) {
      newSelected.delete(unitId);
    } else {
      newSelected.add(unitId);
    }
    setSelectedUnitIds(newSelected);
  };

  const toggleSelectAll = () => {
    const allPaginatedIds = new Set(paginatedUnits.map(u => u.id));
    const allSelected = paginatedUnits.every(unit => selectedUnitIds.has(unit.id));

    if (allSelected) {
      // Deselect all paginated units
      const newSelected = new Set(selectedUnitIds);
      allPaginatedIds.forEach(id => newSelected.delete(id));
      setSelectedUnitIds(newSelected);
    } else {
      // Select all paginated units
      setSelectedUnitIds(new Set([...selectedUnitIds, ...allPaginatedIds]));
    }
  };

  const isAllSelected = paginatedUnits.length > 0 && paginatedUnits.every(unit => selectedUnitIds.has(unit.id));
  const isSomeSelected = paginatedUnits.some(unit => selectedUnitIds.has(unit.id));

  // Delete handlers
  const handleDeleteUnit = (unitId: string) => {
    setUnitToDelete(unitId);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteSelected = () => {
    setDeleteConfirmOpen(true);
    setUnitToDelete(null);
  };

  const handleDeleteAll = () => {
    setDeleteAllConfirmOpen(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const body: any = {};

      if (unitToDelete) {
        body.unitId = unitToDelete;
      } else if (selectedUnitIds.size > 0) {
        body.unitIds = Array.from(selectedUnitIds);
      } else {
        return;
      }

      const response = await fetch('/api/machines/manufacturing-history/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Success",
          description: data.message,
        });

        // Refresh data
        await fetchAllManufacturingHistory();
        setSelectedUnitIds(new Set());
        setDeleteConfirmOpen(false);
        setUnitToDelete(null);
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to delete units",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting units:", error);
      toast({
        title: "Error",
        description: "Failed to delete units",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteAll = async () => {
    setDeleting(true);
    try {
      const response = await fetch('/api/machines/manufacturing-history/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deleteAll: true }),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Success",
          description: data.message,
        });

        // Refresh data
        await fetchAllManufacturingHistory();
        setSelectedUnitIds(new Set());
        setDeleteAllConfirmOpen(false);
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to delete all manufacturing history",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting all manufacturing history:", error);
      toast({
        title: "Error",
        description: "Failed to delete all manufacturing history",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[95vw] !sm:max-w-[95vw] !w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Manufacturing History
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex gap-4 items-start">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by serial number, code, name, order number, or customer..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1); // Reset to first page on search
                }}
                className="pl-10"
              />
            </div>
            {units.length > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteAll}
                disabled={loading || deleting}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete All
              </Button>
            )}
          </div>

          {/* Selection Actions Bar */}
          {selectedUnitIds.size > 0 && (
            <div className="flex items-center justify-between bg-muted/50 p-3 rounded-md">
              <span className="text-sm font-medium">
                {selectedUnitIds.size} unit{selectedUnitIds.size > 1 ? 's' : ''} selected
              </span>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteSelected}
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Delete Selected
              </Button>
            </div>
          )}

          {/* Units Table */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading manufacturing history...</span>
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {search ? "No units found matching your search" : "No manufactured units found"}
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3 font-semibold w-10">
                        <Checkbox
                          checked={isAllSelected}
                          onCheckedChange={toggleSelectAll}
                          aria-label="Select all"
                        />
                      </th>
                      <th className="text-left p-3 font-semibold">Serial Number</th>
                      <th className="text-left p-3 font-semibold">Code</th>
                      <th className="text-left p-3 font-semibold">Name</th>
                      <th className="text-left p-3 font-semibold">Manufacturing Date</th>
                      <th className="text-left p-3 font-semibold">Order Number</th>
                      <th className="text-left p-3 font-semibold w-20">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedUnits.map((unit) => (
                      <tr key={unit.id} className="border-b last:border-b-0 hover:bg-muted/50">
                        <td className="p-3">
                          <Checkbox
                            checked={selectedUnitIds.has(unit.id)}
                            onCheckedChange={() => toggleSelectUnit(unit.id)}
                            aria-label={`Select unit ${unit.serialNumber}`}
                          />
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Hash className="h-4 w-4 text-muted-foreground" />
                            <span className="font-mono font-semibold">{unit.serialNumber}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-sm">{unit.code}</span>
                        </td>
                        <td className="p-3">
                          <div>
                            <p className="font-medium">{unit.name}</p>
                            <p className="text-xs text-muted-foreground">{unit.customerName}</p>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            {unit.manufacturingDate ? (
                              <span>{new Date(unit.manufacturingDate).toLocaleDateString()}</span>
                            ) : (
                              <span className="text-muted-foreground">Not set</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <Link
                            href={`/orders/${unit.orderId}`}
                            className="flex items-center gap-2 hover:text-primary transition-colors"
                          >
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <Badge variant={getOrderTypeColor(unit.orderType) as any}>
                              {unit.orderNumber}
                            </Badge>
                          </Link>
                        </td>
                        <td className="p-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteUnit(unit.id)}
                            disabled={deleting}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredUnits.length)} of {filteredUnits.length} units
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <span className="text-sm">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {unitToDelete ? 'Delete Unit' : `Delete ${selectedUnitIds.size} Unit${selectedUnitIds.size > 1 ? 's' : ''}`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {unitToDelete
                  ? 'Are you sure you want to delete this manufactured unit? This will remove the serial number from the order item. This action cannot be undone.'
                  : `Are you sure you want to delete ${selectedUnitIds.size} selected unit${selectedUnitIds.size > 1 ? 's' : ''}? This will remove the serial numbers from the order items. This action cannot be undone.`
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  confirmDelete();
                }}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete All Confirmation Dialog */}
        <AlertDialog open={deleteAllConfirmOpen} onOpenChange={setDeleteAllConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete All Manufacturing History</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete ALL manufacturing history? This will:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Remove all serial numbers from all order items</li>
                  <li>Delete all unit-specific manufacturing dates</li>
                  <li>Delete all ManufacturedUnit records</li>
                  <li>Delete all SerialSearch records</li>
                  <li>Reset all serial number counters to 0</li>
                </ul>
                <p className="mt-2 font-semibold text-destructive">This action cannot be undone.</p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  confirmDeleteAll();
                }}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deleting All...
                  </>
                ) : (
                  'Delete All'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
