/**
 * GET /api/models/[id]/nameplate-info
 * Fetch all data needed to generate a nameplate for a machine model
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentYear } from '@/lib/nameplatePreviewUtils';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: modelId } = await params;

    // Fetch machine model with family and specs
    const model = await db.machineModel.findUnique({
      where: { id: modelId },
      include: {
        family: true,
        modelSpecs: {
          include: {
            specDefinition: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });

    if (!model) {
      return NextResponse.json(
        { error: 'Machine model not found' },
        { status: 404 }
      );
    }

    // Check if model is manufactured
    if (!model.isManufactured) {
      return NextResponse.json(
        { error: 'Nameplates are only available for manufactured models' },
        { status: 400 }
      );
    }

    // Fetch company with logos
    const company = await db.company.findFirst({
      include: {
        logos: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 }
      );
    }

    // Get PDF configuration
    let pdfConfig = await db.pDFConfiguration.findFirst();

    if (!pdfConfig) {
      // Create default config if not exists
      pdfConfig = await db.pDFConfiguration.create({
        data: {
          useInNameplate: true, // Ensure nameplates are enabled by default
        },
      });
    } else if (pdfConfig.useInNameplate === null || pdfConfig.useInNameplate === undefined) {
      // Update if the field is null/undefined
      pdfConfig = await db.pDFConfiguration.update({
        where: { id: pdfConfig.id },
        data: { useInNameplate: true },
      });
    }

    // Generate serial number (SN-YYYY-XXXX)
    const year = getCurrentYear();
    const serialNumber = `SN-${year}-0001`;

    // Get manufacturing date (today)
    const today = new Date();
    const manufacturingDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${year}`;

    return NextResponse.json({
      success: true,
      model: {
        id: model.id,
        name: model.name,
        code: model.code,
        isManufactured: model.isManufactured,
        family: model.family,
        modelSpecs: model.modelSpecs,
      },
      company: {
        id: company.id,
        name: company.name,
        address: company.address,
        phoneNumbers: company.phoneNumbers ? JSON.parse(company.phoneNumbers) : [],
        emails: company.emails ? JSON.parse(company.emails) : [],
        nif: company.nif,
        nis: company.nis,
        rcn: company.rcn,
        rib: company.rib,
        logos: company.logos.map(logo => ({
          id: logo.id,
          filename: logo.filename,
          originalName: logo.originalName,
          fileType: logo.fileType,
          fileSize: logo.fileSize,
          isActive: logo.isActive,
          createdAt: logo.createdAt,
          url: `/logos/${logo.filename}`,
        })) || [],
        activeLogoId: company.activeLogoId,
      },
      config: {
        useInNameplate: pdfConfig.useInNameplate ?? true,
        
        // Layout settings
        nameplateLanguage: pdfConfig.nameplateLanguage ?? 'FR',
        nameplatePadding: pdfConfig.nameplatePadding ?? 20,
        nameplateBorderWidth: pdfConfig.nameplateBorderWidth ?? 2,
        nameplateBorderColor: pdfConfig.nameplateBorderColor ?? '#000000',
        nameplateBackgroundColor: pdfConfig.nameplateBackgroundColor ?? '#FFFFFF',
        nameplateThemeColor: pdfConfig.nameplateThemeColor ?? '#14598d',
        
        // Logo settings
        nameplateLogoScaling: pdfConfig.nameplateLogoScaling ?? 1.5,
        nameplateLogoOffsetX: pdfConfig.nameplateLogoOffsetX ?? 0,
        nameplateLogoOffsetY: pdfConfig.nameplateLogoOffsetY ?? 25,
        
        // Company Name settings
        nameplateCompanyNameFontFamily: pdfConfig.nameplateCompanyNameFontFamily ?? 'HELVETICA',
        nameplateCompanyNameFontSize: pdfConfig.nameplateCompanyNameFontSize ?? 22,
        nameplateCompanyNameTextColor: pdfConfig.nameplateCompanyNameTextColor ?? '#000000',
        nameplateCompanyNameBold: pdfConfig.nameplateCompanyNameBold ?? true,
        nameplateCompanyNameUnderline: pdfConfig.nameplateCompanyNameUnderline ?? false,
        nameplateCompanyNameLineSpacing: pdfConfig.nameplateCompanyNameLineSpacing ?? 1.0,
        nameplateCompanyNameLetterSpacing: pdfConfig.nameplateCompanyNameLetterSpacing ?? 0.0,
        nameplateCompanyNameMargin: pdfConfig.nameplateCompanyNameMargin ?? 0,
        nameplateCompanyNamePadding: pdfConfig.nameplateCompanyNamePadding ?? 5,
        nameplateCompanyNamePosition: pdfConfig.nameplateCompanyNamePosition ?? 'center',
        nameplateCompanyNameDirection: pdfConfig.nameplateCompanyNameDirection ?? 'LTR',
        
        // Description settings
        nameplateDescriptionFontFamily: pdfConfig.nameplateDescriptionFontFamily ?? 'HELVETICA',
        nameplateDescriptionFontSize: pdfConfig.nameplateDescriptionFontSize ?? 14,
        nameplateDescriptionTextColor: pdfConfig.nameplateDescriptionTextColor ?? '#666666',
        nameplateDescriptionBold: pdfConfig.nameplateDescriptionBold ?? false,
        nameplateDescriptionUnderline: pdfConfig.nameplateDescriptionUnderline ?? false,
        nameplateDescriptionLineSpacing: pdfConfig.nameplateDescriptionLineSpacing ?? 1.0,
        nameplateDescriptionLetterSpacing: pdfConfig.nameplateDescriptionLetterSpacing ?? 0.0,
        nameplateDescriptionMargin: pdfConfig.nameplateDescriptionMargin ?? 0,
        nameplateDescriptionPadding: pdfConfig.nameplateDescriptionPadding ?? 5,
        nameplateDescriptionPosition: pdfConfig.nameplateDescriptionPosition ?? 'center',
        nameplateDescriptionDirection: pdfConfig.nameplateDescriptionDirection ?? 'LTR',
        
        // Labels settings (for spec labels)
        nameplateLabelsFontFamily: pdfConfig.nameplateLabelsFontFamily ?? 'HELVETICA',
        nameplateLabelsFontSize: pdfConfig.nameplateLabelsFontSize ?? 12,
        nameplateLabelsTextColor: pdfConfig.nameplateLabelsTextColor ?? '#14598d',
        nameplateLabelsBold: pdfConfig.nameplateLabelsBold ?? true,
        nameplateLabelsUnderline: pdfConfig.nameplateLabelsUnderline ?? false,
        nameplateLabelsLineSpacing: pdfConfig.nameplateLabelsLineSpacing ?? 1.0,
        nameplateLabelsLetterSpacing: pdfConfig.nameplateLabelsLetterSpacing ?? 0.0,
        nameplateLabelsMargin: pdfConfig.nameplateLabelsMargin ?? 0,
        nameplateLabelsPadding: pdfConfig.nameplateLabelsPadding ?? 8,
        nameplateLabelsPosition: pdfConfig.nameplateLabelsPosition ?? 'left',
        nameplateLabelsDirection: pdfConfig.nameplateLabelsDirection ?? 'LTR',
        
        // Label Values settings (for spec values)
        nameplateLabelValuesFontFamily: pdfConfig.nameplateLabelValuesFontFamily ?? 'HELVETICA',
        nameplateLabelValuesFontSize: pdfConfig.nameplateLabelValuesFontSize ?? 12,
        nameplateLabelValuesTextColor: pdfConfig.nameplateLabelValuesTextColor ?? '#000000',
        nameplateLabelValuesBold: pdfConfig.nameplateLabelValuesBold ?? false,
        nameplateLabelValuesUnderline: pdfConfig.nameplateLabelValuesUnderline ?? false,
        nameplateLabelValuesLineSpacing: pdfConfig.nameplateLabelValuesLineSpacing ?? 1.0,
        nameplateLabelValuesLetterSpacing: pdfConfig.nameplateLabelValuesLetterSpacing ?? 0.0,
        nameplateLabelValuesMargin: pdfConfig.nameplateLabelValuesMargin ?? 0,
        nameplateLabelValuesPadding: pdfConfig.nameplateLabelValuesPadding ?? 8,
        nameplateLabelValuesPosition: pdfConfig.nameplateLabelValuesPosition ?? 'left',
        nameplateLabelValuesDirection: pdfConfig.nameplateLabelValuesDirection ?? 'LTR',
        
        // Serial Number Label settings
        nameplateSerialLabelFontFamily: pdfConfig.nameplateSerialLabelFontFamily ?? 'HELVETICA',
        nameplateSerialLabelFontSize: pdfConfig.nameplateSerialLabelFontSize ?? 12,
        nameplateSerialLabelTextColor: pdfConfig.nameplateSerialLabelTextColor ?? '#14598d',
        nameplateSerialLabelBold: pdfConfig.nameplateSerialLabelBold ?? true,
        nameplateSerialLabelUnderline: pdfConfig.nameplateSerialLabelUnderline ?? false,
        nameplateSerialLabelLineSpacing: pdfConfig.nameplateSerialLabelLineSpacing ?? 1.0,
        nameplateSerialLabelLetterSpacing: pdfConfig.nameplateSerialLabelLetterSpacing ?? 0.0,
        nameplateSerialLabelMargin: pdfConfig.nameplateSerialLabelMargin ?? 0,
        nameplateSerialLabelPadding: pdfConfig.nameplateSerialLabelPadding ?? 8,
        nameplateSerialLabelPosition: pdfConfig.nameplateSerialLabelPosition ?? 'left',
        nameplateSerialLabelDirection: pdfConfig.nameplateSerialLabelDirection ?? 'LTR',
        
        // Serial Number Value settings
        nameplateSerialValueFontFamily: pdfConfig.nameplateSerialValueFontFamily ?? 'HELVETICA',
        nameplateSerialValueFontSize: pdfConfig.nameplateSerialValueFontSize ?? 12,
        nameplateSerialValueTextColor: pdfConfig.nameplateSerialValueTextColor ?? '#000000',
        nameplateSerialValueBold: pdfConfig.nameplateSerialValueBold ?? true,
        nameplateSerialValueUnderline: pdfConfig.nameplateSerialValueUnderline ?? false,
        nameplateSerialValueLineSpacing: pdfConfig.nameplateSerialValueLineSpacing ?? 1.0,
        nameplateSerialValueLetterSpacing: pdfConfig.nameplateSerialValueLetterSpacing ?? 0.0,
        nameplateSerialValueMargin: pdfConfig.nameplateSerialValueMargin ?? 0,
        nameplateSerialValuePadding: pdfConfig.nameplateSerialValuePadding ?? 8,
        nameplateSerialValuePosition: pdfConfig.nameplateSerialValuePosition ?? 'left',
        nameplateSerialValueDirection: pdfConfig.nameplateSerialValueDirection ?? 'LTR',
        
        // Contact Info settings
        nameplateContactInfoFontFamily: pdfConfig.nameplateContactInfoFontFamily ?? 'HELVETICA',
        nameplateContactInfoFontSize: pdfConfig.nameplateContactInfoFontSize ?? 11,
        nameplateContactInfoTextColor: pdfConfig.nameplateContactInfoTextColor ?? '#333333',
        nameplateContactInfoBold: pdfConfig.nameplateContactInfoBold ?? false,
        nameplateContactInfoUnderline: pdfConfig.nameplateContactInfoUnderline ?? false,
        nameplateContactInfoLineSpacing: pdfConfig.nameplateContactInfoLineSpacing ?? 1.0,
        nameplateContactInfoLetterSpacing: pdfConfig.nameplateContactInfoLetterSpacing ?? 0.0,
        nameplateContactInfoMargin: pdfConfig.nameplateContactInfoMargin ?? 0,
        nameplateContactInfoPadding: pdfConfig.nameplateContactInfoPadding ?? 8,
        nameplateContactInfoPosition: pdfConfig.nameplateContactInfoPosition ?? 'center',
        nameplateContactInfoDirection: pdfConfig.nameplateContactInfoDirection ?? 'LTR',
        
        // Contact field toggles
        nameplateIncludeAddress: pdfConfig.nameplateIncludeAddress ?? true,
        nameplateIncludePhone: pdfConfig.nameplateIncludePhone ?? true,
        nameplateIncludeFax: pdfConfig.nameplateIncludeFax ?? true,
        nameplateIncludeEmail: pdfConfig.nameplateIncludeEmail ?? true,
        
        // Made in Algeria settings
        nameplateIncludeMadeInAlgeria: pdfConfig.nameplateIncludeMadeInAlgeria ?? true,
        nameplateMadeInAlgeriaText: pdfConfig.nameplateMadeInAlgeriaText ?? 'Made in Algeria',
        nameplateMadeInAlgeriaFontFamily: pdfConfig.nameplateMadeInAlgeriaFontFamily ?? 'HELVETICA',
        nameplateMadeInAlgeriaFontSize: pdfConfig.nameplateMadeInAlgeriaFontSize ?? 14,
        nameplateMadeInAlgeriaTextColor: pdfConfig.nameplateMadeInAlgeriaTextColor ?? '#000000',
        nameplateMadeInAlgeriaBold: pdfConfig.nameplateMadeInAlgeriaBold ?? true,
        nameplateMadeInAlgeriaUnderline: pdfConfig.nameplateMadeInAlgeriaUnderline ?? false,
        nameplateMadeInAlgeriaLineSpacing: pdfConfig.nameplateMadeInAlgeriaLineSpacing ?? 1.0,
        nameplateMadeInAlgeriaLetterSpacing: pdfConfig.nameplateMadeInAlgeriaLetterSpacing ?? 0.0,
        nameplateMadeInAlgeriaMargin: pdfConfig.nameplateMadeInAlgeriaMargin ?? 0,
        nameplateMadeInAlgeriaPadding: pdfConfig.nameplateMadeInAlgeriaPadding ?? 8,
        nameplateMadeInAlgeriaPosition: pdfConfig.nameplateMadeInAlgeriaPosition ?? 'center',
        nameplateMadeInAlgeriaDirection: pdfConfig.nameplateMadeInAlgeriaDirection ?? 'LTR',
        
        // Other settings
        nameplateSelectedSpecIds: pdfConfig.nameplateSelectedSpecIds ?? '[]',
        nameplateManufacturingPlace: pdfConfig.nameplateManufacturingPlace ?? "M'Sila, Algeria",
      },
      serialNumber,
      manufacturingDate,
    });
  } catch (error: any) {
    console.error('Error fetching nameplate info:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch nameplate info' },
      { status: 500 }
    );
  }
}
