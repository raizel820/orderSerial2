"use client";

import { useState, useEffect, useCallback } from "react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Loader2,
  Search,
  Hash,
  Trash2,
  RefreshCw,
  Ban,
  CheckCircle,
  Clock,
  AlertCircle,
  Package,
  Calendar,
  FileText,
  Filter,
  BarChart3,
  List,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

interface SerialNumberEntry {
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
  manufacturingDate: string | null;
  reservedBy: string | null;
  reservedAt: string | null;
  createdAt: string;
  updatedAt: string;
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
}

interface SerialNumberStats {
  year: number;
  total: number;
  used: number;
  reserved: number;
  reusable: number;
  blocked: number;
  nextAvailable: number;
}

interface SerialNumberManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const stateColors: Record<string, string> = {
  USED: "default",
  RESERVED: "secondary",
  REUSABLE: "outline",
  BLOCKED: "destructive",
};

const stateIcons: Record<string, any> = {
  USED: CheckCircle,
  RESERVED: Clock,
  REUSABLE: RefreshCw,
  BLOCKED: Ban,
};

export default function SerialNumberManagementDialog({
  open,
  onOpenChange,
}: SerialNumberManagementDialogProps) {
  const { toast } = useToast();
  const [entries, setEntries] = useState<SerialNumberEntry[]>([]);
  const [stats, setStats] = useState<SerialNumberStats[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const entriesPerPage = 15;

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Action dialogs
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<"reusable" | "blocked" | "delete">("reusable");
  const [targetEntries, setTargetEntries] = useState<SerialNumberEntry[]>([]);
  const [processing, setProcessing] = useState(false);

  // Tab state
  const [activeTab, setActiveTab] = useState("list");

  const currentYear = new Date().getFullYear();

  // Fetch data when dialog opens or filters change
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedYear !== "all") params.append("year", selectedYear);
      if (selectedState !== "all") params.append("state", selectedState);
      if (search) params.append("search", search);

      const response = await fetch(`/api/admin/serial-numbers/list?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setEntries(data.entries || []);
        setStats(data.stats || []);
        setYears(data.years || []);
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to fetch serial numbers",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching serial numbers:", error);
      toast({
        title: "Error",
        description: "Failed to fetch serial numbers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedState, search, toast]);

  useEffect(() => {
    if (open) {
      fetchData();
      setPage(1);
      setSelectedIds(new Set());
    }
  }, [open, fetchData]);

  // Filter entries client-side for pagination
  const filteredEntries = entries.filter((entry) => {
    if (search) {
      const searchLower = search.toLowerCase();
      if (
        !entry.serialNumber?.toLowerCase().includes(searchLower) &&
        !entry.modelCode?.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
    }
    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredEntries.length / entriesPerPage);
  const startIndex = (page - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  const paginatedEntries = filteredEntries.slice(startIndex, endIndex);

  // Selection handlers
  const toggleSelectEntry = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    const allPaginatedIds = new Set(paginatedEntries.map((e) => e.id));
    const allSelected = paginatedEntries.every((e) => selectedIds.has(e.id));

    if (allSelected) {
      const newSelected = new Set(selectedIds);
      allPaginatedIds.forEach((id) => newSelected.delete(id));
      setSelectedIds(newSelected);
    } else {
      setSelectedIds(new Set([...selectedIds, ...allPaginatedIds]));
    }
  };

  const isAllSelected = paginatedEntries.length > 0 && paginatedEntries.every((e) => selectedIds.has(e.id));

  // Action handlers
  const handleAction = (action: "reusable" | "blocked" | "delete", entries: SerialNumberEntry[]) => {
    setActionType(action);
    setTargetEntries(entries);
    setActionDialogOpen(true);
  };

  const confirmAction = async () => {
    setProcessing(true);
    try {
      let successCount = 0;
      let failCount = 0;

      for (const entry of targetEntries) {
        try {
          const params = new URLSearchParams();
          params.append("year", entry.year.toString());
          if (actionType === "reusable") params.append("reusable", "true");
          if (actionType === "blocked") params.append("blocked", "true");

          const response = await fetch(`/api/admin/serial-numbers/${entry.seq}?${params.toString()}`, {
            method: "DELETE",
          });

          if (response.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch {
          failCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Success",
          description: `${successCount} serial number(s) ${actionType === "reusable" ? "marked as reusable" : actionType === "blocked" ? "blocked" : "deleted"}`,
        });
      }

      if (failCount > 0) {
        toast({
          title: "Warning",
          description: `${failCount} serial number(s) failed to process`,
          variant: "destructive",
        });
      }

      await fetchData();
      setSelectedIds(new Set());
      setActionDialogOpen(false);
    } catch (error) {
      console.error("Error processing action:", error);
      toast({
        title: "Error",
        description: "Failed to process action",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  // Stats display
  const currentYearStats = stats.find((s) => s.year === (selectedYear !== "all" ? parseInt(selectedYear) : currentYear));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[95vw] !w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Hash className="h-5 w-5" />
            Serial Number Management
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="list" className="flex items-center gap-2">
              <List className="h-4 w-4" />
              Serial Numbers
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Statistics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-4 items-start">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by serial number or model code..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10"
                  />
                </div>
              </div>

              <Select
                value={selectedYear}
                onValueChange={(v) => {
                  setSelectedYear(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {years.map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={selectedState}
                onValueChange={(v) => {
                  setSelectedState(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  <SelectItem value="USED">Used</SelectItem>
                  <SelectItem value="RESERVED">Reserved</SelectItem>
                  <SelectItem value="REUSABLE">Reusable</SelectItem>
                  <SelectItem value="BLOCKED">Blocked</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchData()}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>

            {/* Selection Actions Bar */}
            {selectedIds.size > 0 && (
              <div className="flex items-center justify-between bg-muted/50 p-3 rounded-md">
                <span className="text-sm font-medium">
                  {selectedIds.size} serial number{selectedIds.size > 1 ? "s" : ""} selected
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const entries = filteredEntries.filter((e) => selectedIds.has(e.id) && e.state === "USED");
                      if (entries.length > 0) {
                        handleAction("reusable", entries);
                      } else {
                        toast({
                          title: "No Action",
                          description: "Select USED serial numbers to mark as reusable",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={processing}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Mark Reusable
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const entries = filteredEntries.filter((e) => selectedIds.has(e.id) && e.state === "USED");
                      if (entries.length > 0) {
                        handleAction("blocked", entries);
                      } else {
                        toast({
                          title: "No Action",
                          description: "Select USED serial numbers to block",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={processing}
                  >
                    <Ban className="h-4 w-4 mr-2" />
                    Block
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const entries = filteredEntries.filter((e) => selectedIds.has(e.id) && e.state !== "USED");
                      if (entries.length > 0) {
                        handleAction("delete", entries);
                      } else {
                        toast({
                          title: "No Action",
                          description: "Cannot delete USED serial numbers. Mark as reusable or blocked first.",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={processing}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            )}

            {/* Entries Table */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2">Loading serial numbers...</span>
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {search || selectedState !== "all"
                  ? "No serial numbers found matching your filters"
                  : "No serial numbers found"}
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
                        <th className="text-left p-3 font-semibold">State</th>
                        <th className="text-left p-3 font-semibold">Model</th>
                        <th className="text-left p-3 font-semibold">Order</th>
                        <th className="text-left p-3 font-semibold">Customer</th>
                        <th className="text-left p-3 font-semibold">Mfg Date</th>
                        <th className="text-left p-3 font-semibold w-20">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedEntries.map((entry) => {
                        const StateIcon = stateIcons[entry.state] || AlertCircle;
                        return (
                          <tr key={entry.id} className="border-b last:border-b-0 hover:bg-muted/50">
                            <td className="p-3">
                              <Checkbox
                                checked={selectedIds.has(entry.id)}
                                onCheckedChange={() => toggleSelectEntry(entry.id)}
                                aria-label={`Select ${entry.serialNumber}`}
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <Hash className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <span className="font-mono font-semibold">{entry.serialNumber}</span>
                                  <div className="text-xs text-muted-foreground">
                                    #{entry.seq}/{entry.year}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <Badge variant={stateColors[entry.state] as any}>
                                <StateIcon className="h-3 w-3 mr-1" />
                                {entry.state}
                              </Badge>
                              {entry.isCustomized && (
                                <Badge variant="outline" className="ml-1">
                                  Custom v{entry.customizationVersion || 1}
                                </Badge>
                              )}
                            </td>
                            <td className="p-3">
                              {entry.model ? (
                                <div>
                                  <p className="font-medium">{entry.model.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {entry.model.family.name} • {entry.model.code}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">{entry.modelCode || "-"}</span>
                              )}
                            </td>
                            <td className="p-3">
                              {entry.orderItem?.order ? (
                                <Link
                                  href={`/orders/${entry.orderItem.order.id}`}
                                  className="flex items-center gap-2 hover:text-primary transition-colors"
                                >
                                  <FileText className="h-4 w-4 text-muted-foreground" />
                                  <Badge variant="outline">{entry.orderItem.order.fullNumber}</Badge>
                                </Link>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="p-3">
                              {entry.orderItem?.order?.customerName || (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="p-3">
                              {entry.manufacturingDate ? (
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4 text-muted-foreground" />
                                  <span>{new Date(entry.manufacturingDate).toLocaleDateString()}</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="p-3">
                              {entry.state === "USED" && (
                                <div className="flex gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleAction("reusable", [entry])}
                                    disabled={processing}
                                    title="Mark as reusable"
                                  >
                                    <RefreshCw className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleAction("blocked", [entry])}
                                    disabled={processing}
                                    className="text-destructive hover:text-destructive"
                                    title="Block"
                                  >
                                    <Ban className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                              {entry.state !== "USED" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleAction("delete", [entry])}
                                  disabled={processing}
                                  className="text-destructive hover:text-destructive"
                                  title="Delete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Showing {startIndex + 1}-{Math.min(endIndex, filteredEntries.length)} of{" "}
                      {filteredEntries.length} serial numbers
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="stats" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.length > 0 ? (
                stats.map((stat) => (
                  <Card key={stat.year}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Year {stat.year}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Total:</span>
                          <span className="ml-1 font-semibold">{stat.total}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Next:</span>
                          <span className="ml-1 font-semibold">{stat.nextAvailable}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3 text-green-500" />
                          <span>{stat.used} used</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-yellow-500" />
                          <span>{stat.reserved} reserved</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <RefreshCw className="h-3 w-3 text-blue-500" />
                          <span>{stat.reusable} reusable</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Ban className="h-3 w-3 text-red-500" />
                          <span>{stat.blocked} blocked</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  No statistics available
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const response = await fetch("/api/serial-numbers", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "cleanupExpired" }),
                        });
                        if (response.ok) {
                          const data = await response.json();
                          toast({
                            title: "Success",
                            description: data.message,
                          });
                          fetchData();
                        }
                      } catch (error) {
                        toast({
                          title: "Error",
                          description: "Failed to cleanup expired reservations",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Cleanup Expired Reservations
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Action Confirmation Dialog */}
        <AlertDialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {actionType === "reusable"
                  ? "Mark as Reusable"
                  : actionType === "blocked"
                  ? "Block Serial Numbers"
                  : "Delete Serial Numbers"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {actionType === "reusable"
                  ? `Are you sure you want to mark ${targetEntries.length} serial number(s) as reusable? They can be reassigned to new orders.`
                  : actionType === "blocked"
                  ? `Are you sure you want to block ${targetEntries.length} serial number(s)? They will not be available for reuse.`
                  : `Are you sure you want to delete ${targetEntries.length} serial number(s)? This action cannot be undone.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  confirmAction();
                }}
                disabled={processing}
                className={actionType === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : actionType === "reusable" ? (
                  "Mark Reusable"
                ) : actionType === "blocked" ? (
                  "Block"
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
