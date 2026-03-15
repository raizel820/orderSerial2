/**
 * Nameplate Preview Utilities (Complete Refactor)
 * All settings from PDF configuration are properly applied to the preview
 */

import { translations } from './translations';

// ============================================================================
// Translation Helpers
// ============================================================================

const getTranslation = (lang: 'FR' | 'EN' | 'AR', key: keyof typeof translations.en) => {
  const langKey = lang.toLowerCase() as 'fr' | 'en' | 'ar';
  return translations[langKey]?.[key] || translations.en[key] || key;
};

const getNameplateLabels = (lang: 'FR' | 'EN' | 'AR') => {
  const langKey = lang.toLowerCase() as 'fr' | 'en' | 'ar';
  const t = translations[langKey] || translations.en;
  
  return {
    machine: `${t.nameplateLabelMachine} :`,
    placeDate: `${t.nameplateLabelPlaceDate} :`,
    serialNumber: `${t.nameplateLabelSerialNumber} :`,
    tel: `${t.nameplateLabelTel}:`,
    fax: `${t.nameplateLabelFax}:`,
    address: `${t.nameplateLabelAddress} :`,
    email: `${t.nameplateLabelEmail}:`,
    madeInAlgeria: t.nameplateLabelMadeInAlgeria,
    industrialManufacturing: t.nameplateLabelIndustrialManufacturing,
  };
};

// ============================================================================
// Types
// ============================================================================

export interface Company {
  id: string;
  name: string;
  phoneNumbers?: string[];
  faxNumbers?: string[];
  emails?: string[];
  address?: string;
  logos?: Array<{
    id: string;
    filename: string;
    url: string;
    isActive: boolean;
    fileType?: string;
  }>;
  activeLogoId?: string;
}

export interface MachineModel {
  id: string;
  name: string;
  code: string;
  isManufactured: boolean;
  family?: {
    id: string;
    name: string;
  };
  modelSpecs?: Array<{
    id: string;
    specDefinitionId: string;
    specDefinition: {
      id: string;
      code: string;
      unit?: string;
      labelEn?: string;
      labelFr?: string;
      labelAr?: string;
      category?: string;
    };
    value?: string;
    sortOrder: number;
  }>;
}

/**
 * Complete nameplate configuration interface
 * Matches all nameplate fields in Prisma schema
 */
export interface NameplateConfig {
  // Toggle
  useInNameplate: boolean;

  // Layout settings
  nameplateLanguage: string;
  nameplatePadding: number;
  nameplateBorderWidth: number;
  nameplateBorderColor: string;
  nameplateBackgroundColor: string;
  nameplateThemeColor: string;

  // Logo
  nameplateLogoScaling: number;
  nameplateLogoOffsetX: number;
  nameplateLogoOffsetY: number;

  // Company Name settings
  nameplateCompanyNameFontFamily: string;
  nameplateCompanyNameFontSize: number;
  nameplateCompanyNameTextColor: string;
  nameplateCompanyNameBold: boolean;
  nameplateCompanyNameUnderline: boolean;
  nameplateCompanyNameLineSpacing: number;
  nameplateCompanyNameLetterSpacing: number;
  nameplateCompanyNameMargin: number;
  nameplateCompanyNamePadding: number;
  nameplateCompanyNamePosition: string;
  nameplateCompanyNameDirection: string;

  // Description settings
  nameplateDescriptionFontFamily: string;
  nameplateDescriptionFontSize: number;
  nameplateDescriptionTextColor: string;
  nameplateDescriptionBold: boolean;
  nameplateDescriptionUnderline: boolean;
  nameplateDescriptionLineSpacing: number;
  nameplateDescriptionLetterSpacing: number;
  nameplateDescriptionMargin: number;
  nameplateDescriptionPadding: number;
  nameplateDescriptionPosition: string;
  nameplateDescriptionDirection: string;

  // Labels settings
  nameplateLabelsFontFamily: string;
  nameplateLabelsFontSize: number;
  nameplateLabelsTextColor: string;
  nameplateLabelsBold: boolean;
  nameplateLabelsUnderline: boolean;
  nameplateLabelsLineSpacing: number;
  nameplateLabelsLetterSpacing: number;
  nameplateLabelsMargin: number;
  nameplateLabelsPadding: number;
  nameplateLabelsPosition: string;
  nameplateLabelsDirection: string;

  // Label Values settings
  nameplateLabelValuesFontFamily: string;
  nameplateLabelValuesFontSize: number;
  nameplateLabelValuesTextColor: string;
  nameplateLabelValuesBold: boolean;
  nameplateLabelValuesUnderline: boolean;
  nameplateLabelValuesLineSpacing: number;
  nameplateLabelValuesLetterSpacing: number;
  nameplateLabelValuesMargin: number;
  nameplateLabelValuesPadding: number;
  nameplateLabelValuesPosition: string;
  nameplateLabelValuesDirection: string;

  // Serial Number Label settings
  nameplateSerialLabelFontFamily: string;
  nameplateSerialLabelFontSize: number;
  nameplateSerialLabelTextColor: string;
  nameplateSerialLabelBold: boolean;
  nameplateSerialLabelUnderline: boolean;
  nameplateSerialLabelLineSpacing: number;
  nameplateSerialLabelLetterSpacing: number;
  nameplateSerialLabelMargin: number;
  nameplateSerialLabelPadding: number;
  nameplateSerialLabelPosition: string;
  nameplateSerialLabelDirection: string;

  // Serial Number Value settings
  nameplateSerialValueFontFamily: string;
  nameplateSerialValueFontSize: number;
  nameplateSerialValueTextColor: string;
  nameplateSerialValueBold: boolean;
  nameplateSerialValueUnderline: boolean;
  nameplateSerialValueLineSpacing: number;
  nameplateSerialValueLetterSpacing: number;
  nameplateSerialValueMargin: number;
  nameplateSerialValuePadding: number;
  nameplateSerialValuePosition: string;
  nameplateSerialValueDirection: string;

  // Contact Info settings
  nameplateContactInfoFontFamily: string;
  nameplateContactInfoFontSize: number;
  nameplateContactInfoTextColor: string;
  nameplateContactInfoBold: boolean;
  nameplateContactInfoUnderline: boolean;
  nameplateContactInfoLineSpacing: number;
  nameplateContactInfoLetterSpacing: number;
  nameplateContactInfoMargin: number;
  nameplateContactInfoPadding: number;
  nameplateContactInfoPosition: string;
  nameplateContactInfoDirection: string;

  // Contact fields to include
  nameplateIncludeAddress: boolean;
  nameplateIncludePhone: boolean;
  nameplateIncludeFax: boolean;
  nameplateIncludeEmail: boolean;

  // Made in Algeria settings
  nameplateIncludeMadeInAlgeria: boolean;
  nameplateMadeInAlgeriaText: string;
  nameplateMadeInAlgeriaFontFamily: string;
  nameplateMadeInAlgeriaFontSize: number;
  nameplateMadeInAlgeriaTextColor: string;
  nameplateMadeInAlgeriaBold: boolean;
  nameplateMadeInAlgeriaUnderline: boolean;
  nameplateMadeInAlgeriaLineSpacing: number;
  nameplateMadeInAlgeriaLetterSpacing: number;
  nameplateMadeInAlgeriaMargin: number;
  nameplateMadeInAlgeriaPadding: number;
  nameplateMadeInAlgeriaPosition: string;
  nameplateMadeInAlgeriaDirection: string;

  // Other
  nameplateSelectedSpecIds: string;
  nameplateManufacturingPlace: string;
}

export interface NameplatePreviewData {
  model: {
    id: string;
    fullName: string;
    code: string;
    isManufactured: boolean;
  };
  selectedSpecs: Array<{
    label: { en: string; fr: string; ar: string };
    value: string;
    unit: string | null;
  }>;
  serialNumber: string;
  manufacturingDate: string;
  manufacturingPlace: string;
  madeInAlgeriaText: string;
  company: Company;
  logoBase64: string;
  config: NameplateConfig;
  language: 'FR' | 'EN' | 'AR';
}

// ============================================================================
// Helper Functions
// ============================================================================

export const getTodayDate = (): string => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = today.getFullYear();
  return `${day}/${month}/${year}`;
};

export const getCurrentYear = (): number => {
  return new Date().getFullYear();
};

export const selectSpecsForNameplate = (
  modelSpecs: MachineModel['modelSpecs'] = [],
  selectedSpecIds: string[] | undefined,
  maxSpecs: number = 4
): MachineModel['modelSpecs'] => {
  if (!modelSpecs || modelSpecs.length === 0) return [];

  if (selectedSpecIds && selectedSpecIds.length > 0) {
    const selected = modelSpecs.filter(ms => selectedSpecIds.includes(ms.specDefinitionId));
    if (selected.length < maxSpecs) {
      const remaining = modelSpecs
        .filter(ms => !selectedSpecIds.includes(ms.specDefinitionId))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const needed = Math.min(maxSpecs - selected.length, remaining.length);
      return [...selected, ...remaining.slice(0, needed)];
    }
    return selected.slice(0, maxSpecs);
  }

  return modelSpecs
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, maxSpecs);
};

export const prepareNameplateData = async (
  model: MachineModel,
  company: Company,
  config: NameplateConfig,
  options: {
    selectedSpecIds?: string | string[];
    serialNumber?: string;
    manufacturingDate?: string;
    manufacturingPlace?: string;
  } = {}
): Promise<NameplatePreviewData | null> => {
  try {
    if (!model || !model.isManufactured || !company) {
      return null;
    }

    let parsedSpecIds: string[] | undefined;
    if (options.selectedSpecIds) {
      try {
        parsedSpecIds = Array.isArray(options.selectedSpecIds) 
          ? options.selectedSpecIds 
          : JSON.parse(options.selectedSpecIds);
      } catch { parsedSpecIds = undefined; }
    }

    if (!parsedSpecIds && config?.nameplateSelectedSpecIds) {
      try { parsedSpecIds = JSON.parse(config.nameplateSelectedSpecIds); } 
      catch { parsedSpecIds = undefined; }
    }

    const selectedModelSpecs = selectSpecsForNameplate(model.modelSpecs || [], parsedSpecIds);

    const selectedSpecs = selectedModelSpecs.map(ms => ({
      label: {
        en: ms.specDefinition?.labelEn || ms.specDefinition?.code || '',
        fr: ms.specDefinition?.labelFr || ms.specDefinition?.code || '',
        ar: ms.specDefinition?.labelAr || ms.specDefinition?.code || '',
      },
      value: ms.value || '',
      unit: ms.specDefinition?.unit || null,
    }));

    const fullName = model.family ? `${model.family.name} ${model.name}` : model.name;
    const serialNumber = options.serialNumber || `SN-${getCurrentYear()}-0001`;
    const manufacturingDate = options.manufacturingDate || getTodayDate();
    const manufacturingPlace = options.manufacturingPlace || config?.nameplateManufacturingPlace || '';
    const logoBase64 = await getLogoAsBase64(company);
    const language = (config?.nameplateLanguage as 'FR' | 'EN' | 'AR') || 'FR';

    return {
      model: { id: model.id, fullName, code: model.code || '', isManufactured: model.isManufactured },
      selectedSpecs,
      serialNumber,
      manufacturingDate,
      manufacturingPlace,
      madeInAlgeriaText: config?.nameplateMadeInAlgeriaText || 'Made in Algeria',
      company,
      logoBase64,
      config: config || ({} as NameplateConfig),
      language,
    };
  } catch (error) {
    console.error('Error preparing nameplate data:', error);
    return null;
  }
};

const getLogoAsBase64 = async (company: Company): Promise<string> => {
  try {
    if (!company.logos || company.logos.length === 0) return '';

    const activeLogo = company.logos.find(l => l.isActive || l.id === company.activeLogoId) || company.logos[0];
    if (!activeLogo?.url) return '';

    const response = await fetch(activeLogo.url);
    if (!response.ok) return '';

    const buffer = await response.arrayBuffer();
    const base64 = btoa(new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ''));

    const ext = activeLogo.filename.split('.').pop()?.toLowerCase() || 'png';
    const mimeTypes: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
    
    return `data:${mimeTypes[ext] || activeLogo.fileType || 'image/png'};base64,${base64}`;
  } catch { return ''; }
};

// Font family helper
const getFontFamily = (fontFamily: string): string => {
  const fonts: Record<string, string> = {
    HELVETICA: "'Helvetica Neue', Arial, sans-serif",
    TIMES_ROMAN: "'Times New Roman', serif",
    COURIER: "Courier, monospace",
    ARIAL: "Arial, sans-serif",
  };
  return fonts[fontFamily] || fonts.HELVETICA;
};

// ============================================================================
// CSS Style Generators
// ============================================================================

/**
 * Generate CSS styles for text elements
 * All settings from config are applied here
 */
const getTextStyle = (config: any, prefix: string, additionalStyles: string = '') => {
  const fontFamily = getFontFamily(config[`${prefix}FontFamily`] || 'HELVETICA');
  const fontSize = config[`${prefix}FontSize`] || 12;
  const textColor = config[`${prefix}TextColor`] || '#000000';
  const bold = config[`${prefix}Bold`] ?? false;
  const underline = config[`${prefix}Underline`] ?? false;
  const lineHeight = config[`${prefix}LineSpacing`] || 1.0;
  const letterSpacing = config[`${prefix}LetterSpacing`] || 0.0;
  const margin = config[`${prefix}Margin`] || 0;
  const padding = config[`${prefix}Padding`] || 0;
  const position = config[`${prefix}Position`] || 'left';
  const direction = config[`${prefix}Direction`] || 'LTR';

  return `
    font-family: ${fontFamily};
    font-size: ${fontSize}px;
    color: ${textColor};
    font-weight: ${bold ? 'bold' : 'normal'};
    text-decoration: ${underline ? 'underline' : 'none'};
    line-height: ${lineHeight};
    letter-spacing: ${letterSpacing}px;
    margin: ${margin}px;
    padding: ${padding}px;
    text-align: ${position};
    direction: ${direction};
    ${additionalStyles}
  `;
};

/**
 * Generate complete CSS for nameplate
 */
const generateNameplateCSS = (config: NameplateConfig, themeColor: string) => {
  const lightThemeColor = `${themeColor}15`;
  
  return `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; }
    body { padding: 20px; background-color: transparent; display: flex; align-items: center; justify-content: center; }
    :root { --theme-color: ${themeColor}; --light-theme-color: ${lightThemeColor}; --text-dark: #222222; }

    .nameplate {
      font-family: 'Helvetica Neue', Arial, sans-serif;
      width: 100%; max-width: 700px; min-height: calc(100vh - 40px); max-height: calc(100vh - 40px);
      border: ${config.nameplateBorderWidth || 2}px solid ${config.nameplateBorderColor || themeColor};
      background-color: ${config.nameplateBackgroundColor || '#ffffff'};
      padding: ${config.nameplatePadding || 20}px;
      border-radius: 6px; box-shadow: 0 5px 15px ${themeColor}26;
      display: flex; flex-direction: column;
    }

    /* Header: Logo + Company Name + Description */
    .header {
      display: flex; align-items: center; justify-content: center;
      border-bottom: 3px solid ${themeColor}; padding-bottom: 15px; margin-bottom: 15px; gap: 20px;
    }

    .logo { 
      width: 100px; height: 100px; object-fit: contain; flex-shrink: 0; 
      transform: scale(${config.nameplateLogoScaling || 1.5});
      transform-origin: center; margin-left: ${config.nameplateLogoOffsetX || 0}px; margin-top: ${config.nameplateLogoOffsetY || 0}px; 
    }
    .logo-text { font-size: 12px; font-weight: bold; color: ${themeColor}; text-align: center; }
    .header-text { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; }

    /* Company Name */
    .company-name {
      ${getTextStyle(config, 'nameplateCompanyName', 'text-transform: uppercase;')}
    }

    /* Description */
    .description {
      ${getTextStyle(config, 'nameplateDescription')}
    }

    /* Specs Table */
    .specs-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; flex: 1; }
    .specs-table td { border: 2px solid ${themeColor}; padding: 10px 12px; }

    /* Spec Labels */
    .label {
      ${getTextStyle(config, 'nameplateLabels', 'background-color: var(--light-theme-color); width: 20%; white-space: nowrap; text-transform: uppercase;')}
    }

    /* Spec Values */
    .value {
      ${getTextStyle(config, 'nameplateLabelValues')}
    }

    /* Serial Number Label */
    .serial-label {
      ${getTextStyle(config, 'nameplateSerialLabel', 'background-color: var(--light-theme-color); white-space: nowrap; text-transform: uppercase;')}
    }

    /* Serial Number Value */
    .serial-value {
      ${getTextStyle(config, 'nameplateSerialValue')}
    }

    .half-width { width: 30%; }

    /* Contact Info */
    .contact-info {
      ${getTextStyle(config, 'nameplateContactInfo')}
    }

    /* Made in Algeria Footer */
    .footer {
      ${getTextStyle(config, 'nameplateMadeInAlgeria', 'text-transform: uppercase; margin-top: 5px;')}
    }

    @media print {
      .nameplate { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  `;
};

// ============================================================================
// HTML Generation
// ============================================================================

/**
 * Generate HTML for nameplate preview
 * ALL settings from config are properly applied
 */
export const generatePreviewHTML = (data: NameplatePreviewData): string => {
  if (!data || !data.model) {
    return '<div class="error">Invalid data</div>';
  }

  const { model, selectedSpecs = [], serialNumber, manufacturingDate, manufacturingPlace, madeInAlgeriaText, company, logoBase64, config, language = 'FR' } = data;
  const labels = getNameplateLabels(language);
  const themeColor = config.nameplateThemeColor || '#14598d';

  // Contact info - all settings applied
  const phone = config.nameplateIncludePhone && company.phoneNumbers?.[0] ? company.phoneNumbers[0] : '';
  const fax = config.nameplateIncludeFax && company.faxNumbers?.[0] ? company.faxNumbers[0] : '';
  const email = config.nameplateIncludeEmail && company.emails?.[0] ? company.emails[0] : '';
  const address = config.nameplateIncludeAddress && company.address ? company.address : '';
  
  const contactParts: string[] = [];
  if (phone) contactParts.push(`${labels.tel} ${phone}`);
  if (fax) contactParts.push(`${labels.fax} ${fax}`);
  if (email) contactParts.push(`${labels.email} ${email}`);
  if (address) contactParts.push(`${labels.address} ${address}`);
  const contactInfoStr = contactParts.join(' &nbsp;|&nbsp; ');

  // Specs helpers
  const getSpecValue = (i: number) => selectedSpecs[i] ? `${selectedSpecs[i].value}${selectedSpecs[i].unit ? ' ' + selectedSpecs[i].unit : ''}` : '';
  const getSpecLabel = (i: number) => selectedSpecs[i]?.label[language.toLowerCase()] || selectedSpecs[i]?.label.fr || '';

  // Logo HTML - uses logo offset settings
  const logoHtml = logoBase64
    ? `<img src="${logoBase64}" alt="Logo" class="logo" />`
    : `<div class="logo-text">${company.name || 'LOGO'}</div>`;

  // Generate complete HTML with all styles applied
  return `
<!DOCTYPE html>
<html lang="${language.toLowerCase()}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Machine Nameplate</title>
  <style>
    ${generateNameplateCSS(config, themeColor)}
  </style>
</head>
<body>
  <div class="nameplate" dir="${language === 'AR' ? 'rtl' : 'ltr'}">
    <!-- Header: Logo + Company Name + Description -->
    <div class="header">
      ${logoHtml}
      <div class="header-text">
        <!-- Company Name with all settings applied -->
        <div class="company-name">${company.name || 'Company Name'}</div>
        <!-- Description with all settings applied -->
        <div class="description">${labels.industrialManufacturing}</div>
      </div>
    </div>

    <!-- Specifications Table -->
    <table class="specs-table">
      <tr>
        <td class="label">${labels.machine}</td>
        <td class="value" colspan="3">${model.fullName}</td>
      </tr>
      <tr>
        <td class="label">${getSpecLabel(0) || 'Spec 1'}</td>
        <td class="value half-width">${getSpecValue(0)}</td>
        <td class="label">${getSpecLabel(1) || 'Spec 2'}</td>
        <td class="value half-width">${getSpecValue(1)}</td>
      </tr>
      <tr>
        <td class="label">${getSpecLabel(2) || 'Spec 3'}</td>
        <td class="value half-width">${getSpecValue(2)}</td>
        <td class="label">${getSpecLabel(3) || 'Spec 4'}</td>
        <td class="value half-width">${getSpecValue(3)}</td>
      </tr>
      <tr>
        <td class="label">${labels.placeDate}</td>
        <td class="value" colspan="3">${manufacturingPlace} ${manufacturingDate}</td>
      </tr>
      <tr>
        <td class="serial-label">${labels.serialNumber}</td>
        <td class="serial-value" colspan="3">${serialNumber}</td>
      </tr>
      ${contactInfoStr ? `<tr><td class="contact-info" colspan="4">${contactInfoStr}</td></tr>` : ''}
    </table>

    <!-- Made in Algeria - with all settings applied -->
    ${config.nameplateIncludeMadeInAlgeria ? `<div class="footer">${madeInAlgeriaText}</div>` : ''}
  </div>
</body>
</html>`.trim();
};

// ============================================================================
// PDF and Print Functions
// ============================================================================

export const generatePDFFromHTML = async (html: string, fileName: string = 'nameplate.pdf'): Promise<void> => {
  if (typeof window === 'undefined') throw new Error('PDF generation is only available in the browser');

  const { default: html2canvas } = await import('html2canvas');
  const { default: jspdf } = await import('jspdf');

  const container = document.createElement('div');
  container.innerHTML = html;
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.zIndex = '-1';
  document.body.appendChild(container);

  try {
    const images = container.querySelectorAll('img');
    await Promise.all(Array.from(images).map(img => new Promise<void>(resolve => {
      if (img.complete) resolve();
      else { img.onload = () => resolve(); img.onerror = () => resolve(); }
    })));

    const canvas = await html2canvas(container.querySelector('.nameplate') as HTMLElement, { scale: 2, useCORS: true, logging: false });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jspdf({ orientation: canvas.width > canvas.height ? 'landscape' : 'portrait', unit: 'mm', format: [700 * 0.264583, 140] });
    pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
    pdf.save(fileName);
  } finally {
    document.body.removeChild(container);
  }
};

export const printHTMLWithIframe = async (html: string): Promise<void> => {
  if (typeof window === 'undefined') throw new Error('Print is only available in the browser');

  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) { document.body.removeChild(iframe); throw new Error('Could not access iframe document'); }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();
  await new Promise(resolve => setTimeout(resolve, 500));
  iframe.contentWindow?.print();
  setTimeout(() => document.body.removeChild(iframe), 1000);
};
