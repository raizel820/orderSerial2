"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Eye, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import NameplatePreviewDialog from "@/components/nameplate/NameplatePreviewDialog";

// Font style settings component
function FontStyleSettings({
  title,
  config,
  prefix,
  updateConfig,
}: {
  title: string;
  config: any;
  prefix: string;
  updateConfig: (key: string, value: any) => void;
}) {
  const handleNumberChange = (key: string, value: string, defaultValue: number) => {
    const numValue = parseFloat(value);
    updateConfig(key, isNaN(numValue) ? defaultValue : numValue);
  };

  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <h4 className="font-semibold">{title}</h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Font Family</Label>
          <Select
            value={config[`${prefix}FontFamily`] || "HELVETICA"}
            onValueChange={(value) => updateConfig(`${prefix}FontFamily`, value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HELVETICA">Helvetica</SelectItem>
              <SelectItem value="TIMES_ROMAN">Times Roman</SelectItem>
              <SelectItem value="COURIER">Courier</SelectItem>
              <SelectItem value="ARIAL">Arial</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Font Size (px)</Label>
          <Input
            type="number"
            value={config[`${prefix}FontSize`] ?? 12}
            onChange={(e) => handleNumberChange(`${prefix}FontSize`, e.target.value, 12)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Text Color</Label>
          <div className="flex gap-2">
            <Input
              type="color"
              value={config[`${prefix}TextColor`] || "#000000"}
              onChange={(e) => updateConfig(`${prefix}TextColor`, e.target.value)}
              className="w-12"
            />
            <Input
              type="text"
              value={config[`${prefix}TextColor`] || "#000000"}
              onChange={(e) => updateConfig(`${prefix}TextColor`, e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-end gap-4 pb-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`${prefix}Bold`}
              checked={config[`${prefix}Bold`] ?? false}
              onCheckedChange={(checked) => updateConfig(`${prefix}Bold`, checked)}
            />
            <Label htmlFor={`${prefix}Bold`} className="cursor-pointer">Bold</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`${prefix}Underline`}
              checked={config[`${prefix}Underline`] ?? false}
              onCheckedChange={(checked) => updateConfig(`${prefix}Underline`, checked)}
            />
            <Label htmlFor={`${prefix}Underline`} className="cursor-pointer">Underline</Label>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Line Spacing</Label>
          <Input
            type="number"
            step="0.1"
            value={config[`${prefix}LineSpacing`] ?? 1.0}
            onChange={(e) => handleNumberChange(`${prefix}LineSpacing`, e.target.value, 1.0)}
          />
        </div>
        <div>
          <Label>Letter Spacing</Label>
          <Input
            type="number"
            step="0.5"
            value={config[`${prefix}LetterSpacing`] ?? 0}
            onChange={(e) => handleNumberChange(`${prefix}LetterSpacing`, e.target.value, 0)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Margin (px)</Label>
          <Input
            type="number"
            value={config[`${prefix}Margin`] ?? 0}
            onChange={(e) => handleNumberChange(`${prefix}Margin`, e.target.value, 0)}
          />
        </div>
        <div>
          <Label>Padding (px)</Label>
          <Input
            type="number"
            value={config[`${prefix}Padding`] ?? 8}
            onChange={(e) => handleNumberChange(`${prefix}Padding`, e.target.value, 8)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Position</Label>
          <Select
            value={config[`${prefix}Position`] || "left"}
            onValueChange={(value) => updateConfig(`${prefix}Position`, value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Writing Direction</Label>
          <Select
            value={config[`${prefix}Direction`] || "LTR"}
            onValueChange={(value) => updateConfig(`${prefix}Direction`, value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LTR">Left to Right (LTR)</SelectItem>
              <SelectItem value="RTL">Right to Left (RTL)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export default function NameplateSettingsSection() {
  const { toast } = useToast();

  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [models, setModels] = useState<any[]>([]);

  // Helper function to safely parse numbers
  const handleNumberChange = (key: string, value: string, defaultValue: number) => {
    const numValue = parseFloat(value);
    updateConfig(key, isNaN(numValue) ? defaultValue : numValue);
  };

  // Fetch initial data
  useEffect(() => {
    fetchConfig();
    fetchModels();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/pdf-configuration");
      if (response.ok) {
        const data = await response.json();
        
        if (!data) {
          await createDefaultConfig();
          return;
        }
        
        setConfig(data);
      } else {
        throw new Error("Failed to fetch PDF configuration");
      }
    } catch (error: any) {
      console.error("Error fetching config:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load configuration",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createDefaultConfig = async () => {
    try {
      const defaultConfig = {
        // Global settings
        descriptionLanguage: "ENGLISH",
        useInInvoice: true,
        useInProforma: true,
        useInDeliveryNote: true,
        useInPurchaseOrder: true,
        useInNameplate: true,
        useInTechnicalFile: true,
        
        // Nameplate Layout
        nameplateLanguage: "FR",
        nameplatePadding: 20,
        nameplateBorderWidth: 2,
        nameplateBorderColor: "#14598d",
        nameplateBackgroundColor: "#FFFFFF",
        nameplateThemeColor: "#14598d",
        
        // Logo
        nameplateLogoScaling: 1.5,
        nameplateLogoOffsetX: 0,
        nameplateLogoOffsetY: 25,
        
        // Company Name defaults
        nameplateCompanyNameFontFamily: "HELVETICA",
        nameplateCompanyNameFontSize: 22,
        nameplateCompanyNameTextColor: "#000000",
        nameplateCompanyNameBold: true,
        nameplateCompanyNameUnderline: false,
        nameplateCompanyNameLineSpacing: 1.0,
        nameplateCompanyNameLetterSpacing: 0.0,
        nameplateCompanyNameMargin: 0,
        nameplateCompanyNamePadding: 5,
        nameplateCompanyNamePosition: "center",
        nameplateCompanyNameDirection: "LTR",
        
        // Description defaults
        nameplateDescriptionFontFamily: "HELVETICA",
        nameplateDescriptionFontSize: 14,
        nameplateDescriptionTextColor: "#666666",
        nameplateDescriptionBold: false,
        nameplateDescriptionUnderline: false,
        nameplateDescriptionLineSpacing: 1.0,
        nameplateDescriptionLetterSpacing: 0.0,
        nameplateDescriptionMargin: 0,
        nameplateDescriptionPadding: 5,
        nameplateDescriptionPosition: "center",
        nameplateDescriptionDirection: "LTR",
        
        // Labels defaults
        nameplateLabelsFontFamily: "HELVETICA",
        nameplateLabelsFontSize: 12,
        nameplateLabelsTextColor: "#14598d",
        nameplateLabelsBold: true,
        nameplateLabelsUnderline: false,
        nameplateLabelsLineSpacing: 1.0,
        nameplateLabelsLetterSpacing: 0.0,
        nameplateLabelsMargin: 0,
        nameplateLabelsPadding: 8,
        nameplateLabelsPosition: "left",
        nameplateLabelsDirection: "LTR",
        
        // Label Values defaults
        nameplateLabelValuesFontFamily: "HELVETICA",
        nameplateLabelValuesFontSize: 12,
        nameplateLabelValuesTextColor: "#000000",
        nameplateLabelValuesBold: false,
        nameplateLabelValuesUnderline: false,
        nameplateLabelValuesLineSpacing: 1.0,
        nameplateLabelValuesLetterSpacing: 0.0,
        nameplateLabelValuesMargin: 0,
        nameplateLabelValuesPadding: 8,
        nameplateLabelValuesPosition: "left",
        nameplateLabelValuesDirection: "LTR",
        
        // Serial Number Label defaults
        nameplateSerialLabelFontFamily: "HELVETICA",
        nameplateSerialLabelFontSize: 12,
        nameplateSerialLabelTextColor: "#14598d",
        nameplateSerialLabelBold: true,
        nameplateSerialLabelUnderline: false,
        nameplateSerialLabelLineSpacing: 1.0,
        nameplateSerialLabelLetterSpacing: 0.0,
        nameplateSerialLabelMargin: 0,
        nameplateSerialLabelPadding: 8,
        nameplateSerialLabelPosition: "left",
        nameplateSerialLabelDirection: "LTR",
        
        // Serial Number Value defaults
        nameplateSerialValueFontFamily: "HELVETICA",
        nameplateSerialValueFontSize: 12,
        nameplateSerialValueTextColor: "#000000",
        nameplateSerialValueBold: true,
        nameplateSerialValueUnderline: false,
        nameplateSerialValueLineSpacing: 1.0,
        nameplateSerialValueLetterSpacing: 0.0,
        nameplateSerialValueMargin: 0,
        nameplateSerialValuePadding: 8,
        nameplateSerialValuePosition: "left",
        nameplateSerialValueDirection: "LTR",
        
        // Contact Info defaults
        nameplateContactInfoFontFamily: "HELVETICA",
        nameplateContactInfoFontSize: 11,
        nameplateContactInfoTextColor: "#333333",
        nameplateContactInfoBold: false,
        nameplateContactInfoUnderline: false,
        nameplateContactInfoLineSpacing: 1.0,
        nameplateContactInfoLetterSpacing: 0.0,
        nameplateContactInfoMargin: 0,
        nameplateContactInfoPadding: 8,
        nameplateContactInfoPosition: "center",
        nameplateContactInfoDirection: "LTR",
        
        // Contact fields
        nameplateIncludeAddress: true,
        nameplateIncludePhone: true,
        nameplateIncludeFax: true,
        nameplateIncludeEmail: true,
        
        // Made in Algeria defaults
        nameplateIncludeMadeInAlgeria: true,
        nameplateMadeInAlgeriaText: "Made in Algeria",
        nameplateMadeInAlgeriaFontFamily: "HELVETICA",
        nameplateMadeInAlgeriaFontSize: 14,
        nameplateMadeInAlgeriaTextColor: "#14598d",
        nameplateMadeInAlgeriaBold: true,
        nameplateMadeInAlgeriaUnderline: false,
        nameplateMadeInAlgeriaLineSpacing: 1.0,
        nameplateMadeInAlgeriaLetterSpacing: 0.0,
        nameplateMadeInAlgeriaMargin: 0,
        nameplateMadeInAlgeriaPadding: 8,
        nameplateMadeInAlgeriaPosition: "center",
        nameplateMadeInAlgeriaDirection: "LTR",
        
        // Other
        nameplateSelectedSpecIds: "[]",
        nameplateManufacturingPlace: "M'Sila, Algeria",
      };

      const response = await fetch("/api/pdf-configuration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(defaultConfig),
      });

      if (response.ok) {
        const newConfig = await response.json();
        setConfig(newConfig);
        toast({
          title: "Configuration Created",
          description: "Default PDF configuration has been created",
        });
      } else {
        throw new Error("Failed to create default configuration");
      }
    } catch (error: any) {
      console.error("Error creating default config:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create default configuration",
        variant: "destructive",
      });
    }
  };

  const fetchModels = async () => {
    try {
      const response = await fetch("/api/machines/models");
      if (response.ok) {
        const data = await response.json();
        const manufacturedModels = data.filter((m: any) => m.isManufactured);
        setModels(manufacturedModels);
        
        if (manufacturedModels.length > 0 && !selectedModelId) {
          setSelectedModelId(manufacturedModels[0].id);
        }
      }
    } catch (error) {
      console.error("Error fetching models:", error);
    }
  };

  const handleSave = async () => {
    if (!config) return;

    setSaving(true);
    try {
      const response = await fetch("/api/pdf-configuration", {
        method: config.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (response.ok) {
        const savedConfig = await response.json();
        setConfig(savedConfig);
        toast({
          title: "Success",
          description: "Nameplate settings saved successfully",
        });

        // Note: Preview dialog will automatically refresh when it's opened
        // No need to manually refresh via ref since it fetches fresh data on mount
      } else {
        const error = await response.json();
        throw new Error(error.error || "Failed to save settings");
      }
    } catch (error: any) {
      console.error("Error saving config:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfig((prev: any) => ({
      ...prev,
      [key]: value,
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mr-2" />
        <span className="text-muted-foreground">Loading settings...</span>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Failed to load configuration
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Preview Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          <h3 className="text-lg font-semibold">Nameplate Settings</h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPreviewOpen(true)}
            disabled={!selectedModelId}
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview Nameplate
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </div>

      <Separator />

      {/* Enable Nameplates Toggle */}
      <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
        <div>
          <h4 className="font-semibold">Enable Nameplates</h4>
          <p className="text-sm text-muted-foreground">
            Allow nameplate generation for manufactured machine models
          </p>
        </div>
        <Checkbox
          id="enableNameplates"
          checked={config.useInNameplate ?? true}
          onCheckedChange={(checked) => updateConfig("useInNameplate", checked)}
        />
      </div>

      {/* Settings Tabs */}
      <Tabs defaultValue="layout" className="w-full">
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="company">Company Name</TabsTrigger>
          <TabsTrigger value="description">Description</TabsTrigger>
          <TabsTrigger value="labels">Labels</TabsTrigger>
          <TabsTrigger value="serial">Serial Number</TabsTrigger>
          <TabsTrigger value="contact">Contact Info</TabsTrigger>
          <TabsTrigger value="madein">Made In Algeria</TabsTrigger>
        </TabsList>

        <ScrollArea className="h-[500px] w-full mt-4">
          {/* Layout Tab */}
          <TabsContent value="layout" className="space-y-6 mt-4">
            <div className="space-y-4">
              <div>
                <Label>Language</Label>
                <Select
                  value={config.nameplateLanguage || "FR"}
                  onValueChange={(value) => updateConfig("nameplateLanguage", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FR">Français</SelectItem>
                    <SelectItem value="EN">English</SelectItem>
                    <SelectItem value="AR">العربية</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Padding (px)</Label>
                  <Input
                    type="number"
                    value={config.nameplatePadding ?? 20}
                    onChange={(e) => handleNumberChange("nameplatePadding", e.target.value, 20)}
                  />
                </div>
                <div>
                  <Label>Border Width (px)</Label>
                  <Input
                    type="number"
                    value={config.nameplateBorderWidth ?? 2}
                    onChange={(e) => handleNumberChange("nameplateBorderWidth", e.target.value, 2)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Border Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={config.nameplateBorderColor || "#14598d"}
                      onChange={(e) => updateConfig("nameplateBorderColor", e.target.value)}
                      className="w-12"
                    />
                    <Input
                      type="text"
                      value={config.nameplateBorderColor || "#14598d"}
                      onChange={(e) => updateConfig("nameplateBorderColor", e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Background Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={config.nameplateBackgroundColor || "#FFFFFF"}
                      onChange={(e) => updateConfig("nameplateBackgroundColor", e.target.value)}
                      className="w-12"
                    />
                    <Input
                      type="text"
                      value={config.nameplateBackgroundColor || "#FFFFFF"}
                      onChange={(e) => updateConfig("nameplateBackgroundColor", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label>Theme Color</Label>
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={config.nameplateThemeColor || "#14598d"}
                    onChange={(e) => updateConfig("nameplateThemeColor", e.target.value)}
                    className="w-12"
                  />
                  <Input
                    type="text"
                    value={config.nameplateThemeColor || "#14598d"}
                    onChange={(e) => updateConfig("nameplateThemeColor", e.target.value)}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Main theme color for accents and highlights
                </p>
              </div>

              {/* Logo Settings */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Logo Settings</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Scaling</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={config.nameplateLogoScaling ?? 1.5}
                      onChange={(e) => handleNumberChange("nameplateLogoScaling", e.target.value, 1.5)}
                    />
                  </div>
                  <div>
                    <Label>Offset X (px)</Label>
                    <Input
                      type="number"
                      value={config.nameplateLogoOffsetX ?? 0}
                      onChange={(e) => handleNumberChange("nameplateLogoOffsetX", e.target.value, 0)}
                    />
                  </div>
                  <div>
                    <Label>Offset Y (px)</Label>
                    <Input
                      type="number"
                      value={config.nameplateLogoOffsetY ?? 25}
                      onChange={(e) => handleNumberChange("nameplateLogoOffsetY", e.target.value, 25)}
                    />
                  </div>
                </div>
              </div>

              {/* Manufacturing Place */}
              <div>
                <Label>Manufacturing Place</Label>
                <Input
                  value={config.nameplateManufacturingPlace || "M'Sila, Algeria"}
                  onChange={(e) => updateConfig("nameplateManufacturingPlace", e.target.value)}
                  placeholder="e.g., M'Sila, Algeria"
                />
              </div>
            </div>
          </TabsContent>

          {/* Company Name Tab */}
          <TabsContent value="company" className="mt-4">
            <FontStyleSettings
              title="Company Name"
              config={config}
              prefix="nameplateCompanyName"
              updateConfig={updateConfig}
            />
          </TabsContent>

          {/* Description Tab */}
          <TabsContent value="description" className="mt-4">
            <FontStyleSettings
              title="Description (INDUSTRIAL MACHINE MANUFACTURING)"
              config={config}
              prefix="nameplateDescription"
              updateConfig={updateConfig}
            />
          </TabsContent>

          {/* Labels Tab */}
          <TabsContent value="labels" className="space-y-6 mt-4">
            <FontStyleSettings
              title="Labels (Spec labels, etc.)"
              config={config}
              prefix="nameplateLabels"
              updateConfig={updateConfig}
            />
            <FontStyleSettings
              title="Label Values (Spec values, etc.)"
              config={config}
              prefix="nameplateLabelValues"
              updateConfig={updateConfig}
            />
          </TabsContent>

          {/* Serial Number Tab */}
          <TabsContent value="serial" className="space-y-6 mt-4">
            <FontStyleSettings
              title="Serial Number Label (e.g., 'Serial Number:')"
              config={config}
              prefix="nameplateSerialLabel"
              updateConfig={updateConfig}
            />
            <FontStyleSettings
              title="Serial Number Value (e.g., 'SN-2026-0001')"
              config={config}
              prefix="nameplateSerialValue"
              updateConfig={updateConfig}
            />
          </TabsContent>

          {/* Contact Info Tab */}
          <TabsContent value="contact" className="space-y-6 mt-4">
            <FontStyleSettings
              title="Contact Info"
              config={config}
              prefix="nameplateContactInfo"
              updateConfig={updateConfig}
            />
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="font-semibold">Include Fields</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="includeAddress"
                    checked={config.nameplateIncludeAddress ?? true}
                    onCheckedChange={(checked) => updateConfig("nameplateIncludeAddress", checked)}
                  />
                  <Label htmlFor="includeAddress" className="cursor-pointer">Address</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="includePhone"
                    checked={config.nameplateIncludePhone ?? true}
                    onCheckedChange={(checked) => updateConfig("nameplateIncludePhone", checked)}
                  />
                  <Label htmlFor="includePhone" className="cursor-pointer">Phone</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="includeFax"
                    checked={config.nameplateIncludeFax ?? true}
                    onCheckedChange={(checked) => updateConfig("nameplateIncludeFax", checked)}
                  />
                  <Label htmlFor="includeFax" className="cursor-pointer">Fax</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="includeEmail"
                    checked={config.nameplateIncludeEmail ?? true}
                    onCheckedChange={(checked) => updateConfig("nameplateIncludeEmail", checked)}
                  />
                  <Label htmlFor="includeEmail" className="cursor-pointer">Email</Label>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Made in Algeria Tab */}
          <TabsContent value="madein" className="space-y-6 mt-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-semibold">Include "Made in Algeria"</h4>
                <p className="text-sm text-muted-foreground">
                  Show "Made in Algeria" text on the nameplate
                </p>
              </div>
              <Checkbox
                id="includeMadeInAlgeria"
                checked={config.nameplateIncludeMadeInAlgeria ?? true}
                onCheckedChange={(checked) => updateConfig("nameplateIncludeMadeInAlgeria", checked)}
              />
            </div>
            <div>
              <Label>Text</Label>
              <Input
                value={config.nameplateMadeInAlgeriaText || "Made in Algeria"}
                onChange={(e) => updateConfig("nameplateMadeInAlgeriaText", e.target.value)}
              />
            </div>
            <FontStyleSettings
              title="Made in Algeria Style"
              config={config}
              prefix="nameplateMadeInAlgeria"
              updateConfig={updateConfig}
            />
          </TabsContent>
        </ScrollArea>
      </Tabs>

      {/* Preview Dialog */}
      <NameplatePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        modelId={selectedModelId}
      />

      {/* Model Selector */}
      <div className="mt-4 p-4 border rounded-lg">
        <Label>Select Model for Preview</Label>
        <Select
          value={selectedModelId}
          onValueChange={setSelectedModelId}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a manufactured model" />
          </SelectTrigger>
          <SelectContent>
            {models.length === 0 ? (
              <div className="p-2 text-sm text-muted-foreground">No manufactured models available</div>
            ) : (
              models.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.family?.name} {model.name} ({model.code})
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
