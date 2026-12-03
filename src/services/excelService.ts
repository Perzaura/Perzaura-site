import * as XLSX from 'xlsx';
import { Fragrance } from '../types';

/**
 * Downloads a complete multi-sheet or single-sheet Excel workbook
 */
export const downloadExcelFile = (workbook: XLSX.WorkBook, fileName: string) => {
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
};

// ==========================================
// 1. PRODUCTS EXPORT & IMPORT
// ==========================================

export interface ProductExcelRow {
  'ID': string;
  'Edition Number': string;
  'Name': string;
  'Reference Fragrance'?: string;
  'Profile / Olfactory Group': string;
  'Inspired By': string;
  'Batch Code': string;
  'Gender': string;
  'Price 10ml (LKR)': number;
  'Price 30ml (LKR)': number;
  'Price 50ml (LKR)': number;
  'Stock 10ml': number;
  'Stock 30ml': number;
  'Stock 50ml': number;
  'Main Image URL': string;
  '10ml Bottle Image URL'?: string;
  '30ml Bottle Image URL'?: string;
  '50ml Bottle Image URL'?: string;
  'Top Notes': string;
  'Heart Notes': string;
  'Base Notes': string;
  'Notes Published (YES/NO)'?: string;
  'Description': string;
  'Story / Quote'?: string;
  'Tags'?: string;
  'Is Bestseller (YES/NO)'?: string;
  'Is Limited Drop (YES/NO)'?: string;
  'Is Inactive (YES/NO)'?: string;
}

export const exportProductsToExcel = (fragrances: Fragrance[], filename = `PERZAURA_Products_${new Date().toISOString().slice(0, 10)}.xlsx`) => {
  const data: ProductExcelRow[] = fragrances.map((f) => ({
    'ID': f.id,
    'Edition Number': f.editionNumber || '',
    'Name': f.name,
    'Reference Fragrance': f.referenceFragrance || '',
    'Profile / Olfactory Group': f.profile || '',
    'Inspired By': f.inspiredBy || '',
    'Batch Code': f.batch || f.editionNumber || 'Z10',
    'Gender': f.gender || 'Unisex',
    'Price 10ml (LKR)': f.prices?.['10ml'] ?? 2000,
    'Price 30ml (LKR)': f.prices?.['30ml'] ?? 4200,
    'Price 50ml (LKR)': f.prices?.['50ml'] ?? 6000,
    'Stock 10ml': f.stock?.['10ml'] ?? 15,
    'Stock 30ml': f.stock?.['30ml'] ?? 25,
    'Stock 50ml': f.stock?.['50ml'] ?? 10,
    'Main Image URL': f.image || '',
    '10ml Bottle Image URL': f.imagesByVolume?.['10ml'] || '',
    '30ml Bottle Image URL': f.imagesByVolume?.['30ml'] || '',
    '50ml Bottle Image URL': f.imagesByVolume?.['50ml'] || '',
    'Top Notes': Array.isArray(f.notes?.top) ? f.notes.top.join(', ') : '',
    'Heart Notes': Array.isArray(f.notes?.heart) ? f.notes.heart.join(', ') : '',
    'Base Notes': Array.isArray(f.notes?.base) ? f.notes.base.join(', ') : '',
    'Notes Published (YES/NO)': f.notes?.published ? 'YES' : 'NO',
    'Description': f.description || '',
    'Story / Quote': f.story || f.quote || '',
    'Tags': Array.isArray(f.tags) ? f.tags.join(', ') : '',
    'Is Bestseller (YES/NO)': f.isBestSeller ? 'YES' : 'NO',
    'Is Limited Drop (YES/NO)': f.isLimitedDrop ? 'YES' : 'NO',
    'Is Inactive (YES/NO)': f.isInactive ? 'YES' : 'NO',
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  // Set column widths for comfortable reading
  worksheet['!cols'] = [
    { wch: 18 }, // ID
    { wch: 14 }, // Edition
    { wch: 26 }, // Name
    { wch: 28 }, // Reference Fragrance
    { wch: 22 }, // Profile
    { wch: 22 }, // Inspired By
    { wch: 12 }, // Batch
    { wch: 10 }, // Gender
    { wch: 16 }, // Price 10ml
    { wch: 16 }, // Price 30ml
    { wch: 16 }, // Price 50ml
    { wch: 12 }, // Stock 10ml
    { wch: 12 }, // Stock 30ml
    { wch: 12 }, // Stock 50ml
    { wch: 35 }, // Main Image
    { wch: 30 }, // 10ml Img
    { wch: 30 }, // 30ml Img
    { wch: 30 }, // 50ml Img
    { wch: 25 }, // Top Notes
    { wch: 25 }, // Heart Notes
    { wch: 25 }, // Base Notes
    { wch: 18 }, // Notes Published
    { wch: 45 }, // Description
    { wch: 35 }, // Story
    { wch: 20 }, // Tags
    { wch: 18 }, // Bestseller
    { wch: 18 }, // Limited
    { wch: 18 }  // Inactive
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
  downloadExcelFile(workbook, filename);
};

export const parseProductsExcel = async (file: File, currentFragrances: Fragrance[]): Promise<{ updatedFragrances: Fragrance[]; count: number }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result;
        const workbook = XLSX.read(buffer, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet);

        if (!rawRows || rawRows.length === 0) {
          throw new Error('The uploaded Excel sheet contains no rows.');
        }

        const mapById = new Map<string, Fragrance>();
        currentFragrances.forEach(f => mapById.set(f.id, { ...f }));

        let processedCount = 0;

        rawRows.forEach((row, idx) => {
          // Normalize row key lookup
          const id = String(row['ID'] || row['id'] || `perfume-${Date.now()}-${idx}`).trim().toLowerCase();
          const name = String(row['Name'] || row['name'] || '').trim();
          if (!name && !id) return;

          const existing = mapById.get(id) || {
            id,
            editionNumber: String(row['Edition Number'] || row['editionNumber'] || `Z${idx + 10}`),
            name: name || `PERZAURA Z${idx + 10}`,
            referenceFragrance: String(row['Reference Fragrance'] || row['referenceFragrance'] || '').trim(),
            profile: 'Z Collection',
            inspiredBy: '',
            batch: `Z${idx + 10}`,
            prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
            image: '',
            accentColor: '#C5A059',
            bgGlow: 'rgba(197, 160, 89, 0.12)',
            notes: { top: [], heart: [], base: [], published: false },
            description: ''
          };

          const p10 = Number(row['Price 10ml (LKR)'] ?? row['Price 10ml'] ?? row['price10ml'] ?? existing.prices?.['10ml'] ?? 2000);
          const p30 = Number(row['Price 30ml (LKR)'] ?? row['Price 30ml'] ?? row['price30ml'] ?? existing.prices?.['30ml'] ?? 4200);
          const p50 = Number(row['Price 50ml (LKR)'] ?? row['Price 50ml'] ?? row['price50ml'] ?? existing.prices?.['50ml'] ?? 6000);

          const s10 = Number(row['Stock 10ml'] ?? row['stock10ml'] ?? existing.stock?.['10ml'] ?? 15);
          const s30 = Number(row['Stock 30ml'] ?? row['stock30ml'] ?? existing.stock?.['30ml'] ?? 25);
          const s50 = Number(row['Stock 50ml'] ?? row['stock50ml'] ?? existing.stock?.['50ml'] ?? 10);

          const topStr = String(row['Top Notes'] || row['topNotes'] || '');
          const heartStr = String(row['Heart Notes'] || row['heartNotes'] || '');
          const baseStr = String(row['Base Notes'] || row['baseNotes'] || '');
          const notesPubCell = row['Notes Published (YES/NO)'] ?? row['notesPublished'];
          const notesPublished =
            notesPubCell !== undefined
              ? String(notesPubCell).toUpperCase().includes('YES') || notesPubCell === true
              : Boolean(existing.notes?.published);

          const isBest = String(row['Is Bestseller (YES/NO)'] || row['isBestSeller'] || '').toUpperCase().includes('YES');
          const isLtd = String(row['Is Limited Drop (YES/NO)'] || row['isLimitedDrop'] || '').toUpperCase().includes('YES');
          const isOff = String(row['Is Inactive (YES/NO)'] || row['isInactive'] || '').toUpperCase().includes('YES');

          const img10 = String(row['10ml Bottle Image URL'] || existing.imagesByVolume?.['10ml'] || '').trim();
          const img30 = String(row['30ml Bottle Image URL'] || existing.imagesByVolume?.['30ml'] || '').trim();
          const img50 = String(row['50ml Bottle Image URL'] || existing.imagesByVolume?.['50ml'] || '').trim();

          const tagsRaw = String(row['Tags'] || row['tags'] || '');
          const parsedTags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : existing.tags;

          const updated: Fragrance = {
            ...existing,
            id,
            name: name || existing.name,
            referenceFragrance: String(row['Reference Fragrance'] || row['referenceFragrance'] || existing.referenceFragrance || '').trim(),
            editionNumber: String(row['Edition Number'] || existing.editionNumber),
            profile: String(row['Profile / Olfactory Group'] || existing.profile),
            inspiredBy: String(row['Inspired By'] || existing.inspiredBy),
            batch: String(row['Batch Code'] || existing.batch || existing.editionNumber || 'Z10'),
            gender: String(row['Gender'] || existing.gender || 'Unisex'),
            prices: {
              '10ml': isNaN(p10) ? 2000 : p10,
              '30ml': isNaN(p30) ? 4200 : p30,
              '50ml': isNaN(p50) ? 6000 : p50,
            },
            stock: {
              '10ml': isNaN(s10) ? 0 : s10,
              '30ml': isNaN(s30) ? 0 : s30,
              '50ml': isNaN(s50) ? 0 : s50,
            },
            image: String(row['Main Image URL'] || existing.image || ''),
            imagesByVolume: {
              ...(img10 ? { '10ml': img10 } : {}),
              ...(img30 ? { '30ml': img30 } : {}),
              ...(img50 ? { '50ml': img50 } : {})
            },
            notes: {
              top: topStr ? topStr.split(',').map(s => s.trim()).filter(Boolean) : existing.notes.top,
              heart: heartStr ? heartStr.split(',').map(s => s.trim()).filter(Boolean) : existing.notes.heart,
              base: baseStr ? baseStr.split(',').map(s => s.trim()).filter(Boolean) : existing.notes.base,
              published: notesPublished
            },
            description: String(row['Description'] || existing.description),
            story: String(row['Story / Quote'] || existing.story || existing.quote || ''),
            tags: parsedTags,
            isBestSeller: isBest,
            isLimitedDrop: isLtd,
            isInactive: isOff
          };

          mapById.set(id, updated);
          processedCount++;
        });

        resolve({
          updatedFragrances: Array.from(mapById.values()),
          count: processedCount
        });
      } catch (err: any) {
        reject(new Error(`Failed to parse Products Excel file: ${err.message || err}`));
      }
    };
    reader.onerror = (e) => reject(new Error('Failed to read file.'));
    reader.readAsBinaryString(file);
  });
};

// ==========================================
// 2. INVENTORY MATRIX EXPORT & IMPORT
// ==========================================

export interface InventoryExcelRow {
  'Product ID': string;
  'Edition Number': string;
  'Product Name': string;
  '10ml Pocket Stock (Units)': number;
  '30ml Signature Stock (Units)': number;
  '50ml Grand Stock (Units)': number;
  'Total Inventory (Units)': number;
  'Stock Status': string;
  '10ml Price (LKR)': number;
  '30ml Price (LKR)': number;
  '50ml Price (LKR)': number;
}

export const exportInventoryToExcel = (fragrances: Fragrance[], filename = `PERZAURA_Inventory_${new Date().toISOString().slice(0, 10)}.xlsx`) => {
  const data: InventoryExcelRow[] = fragrances.map(f => {
    const s10 = f.stock?.['10ml'] ?? 15;
    const s30 = f.stock?.['30ml'] ?? 25;
    const s50 = f.stock?.['50ml'] ?? 10;
    const total = s10 + s30 + s50;
    let status = 'In Stock';
    if (total === 0) status = 'OUT OF STOCK';
    else if (s10 <= 5 || s30 <= 5 || s50 <= 5) status = 'LOW STOCK ALERT';

    return {
      'Product ID': f.id,
      'Edition Number': f.editionNumber || '',
      'Product Name': f.name,
      '10ml Pocket Stock (Units)': s10,
      '30ml Signature Stock (Units)': s30,
      '50ml Grand Stock (Units)': s50,
      'Total Inventory (Units)': total,
      'Stock Status': status,
      '10ml Price (LKR)': f.prices?.['10ml'] ?? 2000,
      '30ml Price (LKR)': f.prices?.['30ml'] ?? 4200,
      '50ml Price (LKR)': f.prices?.['50ml'] ?? 6000
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  worksheet['!cols'] = [
    { wch: 18 }, // ID
    { wch: 14 }, // Edition
    { wch: 28 }, // Name
    { wch: 24 }, // 10ml Stock
    { wch: 24 }, // 30ml Stock
    { wch: 24 }, // 50ml Stock
    { wch: 22 }, // Total
    { wch: 18 }, // Status
    { wch: 18 }, // Price 10
    { wch: 18 }, // Price 30
    { wch: 18 }, // Price 50
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory_Stock');
  downloadExcelFile(workbook, filename);
};

export const parseInventoryExcel = async (file: File, currentFragrances: Fragrance[]): Promise<{ updatedFragrances: Fragrance[]; count: number }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result;
        const workbook = XLSX.read(buffer, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet);

        if (!rawRows || rawRows.length === 0) {
          throw new Error('Inventory Excel sheet is empty.');
        }

        const mapById = new Map<string, Fragrance>();
        currentFragrances.forEach(f => mapById.set(f.id, { ...f }));

        let updatedCount = 0;

        rawRows.forEach((row) => {
          const id = String(row['Product ID'] || row['ID'] || row['id'] || '').trim();
          const name = String(row['Product Name'] || row['Name'] || '').trim();
          
          let target = mapById.get(id);
          if (!target && name) {
            target = Array.from(mapById.values()).find(f => f.name.toLowerCase() === name.toLowerCase());
          }

          if (target) {
            const s10 = Number(row['10ml Pocket Stock (Units)'] ?? row['Stock 10ml'] ?? target.stock?.['10ml'] ?? 0);
            const s30 = Number(row['30ml Signature Stock (Units)'] ?? row['Stock 30ml'] ?? target.stock?.['30ml'] ?? 0);
            const s50 = Number(row['50ml Grand Stock (Units)'] ?? row['Stock 50ml'] ?? target.stock?.['50ml'] ?? 0);

            const p10 = Number(row['10ml Price (LKR)'] ?? row['Price 10ml'] ?? target.prices?.['10ml'] ?? 2000);
            const p30 = Number(row['30ml Price (LKR)'] ?? row['Price 30ml'] ?? target.prices?.['30ml'] ?? 4200);
            const p50 = Number(row['50ml Price (LKR)'] ?? row['Price 50ml'] ?? target.prices?.['50ml'] ?? 6000);

            target.stock = {
              '10ml': isNaN(s10) ? 0 : Math.max(0, s10),
              '30ml': isNaN(s30) ? 0 : Math.max(0, s30),
              '50ml': isNaN(s50) ? 0 : Math.max(0, s50),
            };

            target.prices = {
              '10ml': isNaN(p10) ? target.prices?.['10ml'] || 2000 : p10,
              '30ml': isNaN(p30) ? target.prices?.['30ml'] || 4200 : p30,
              '50ml': isNaN(p50) ? target.prices?.['50ml'] || 6000 : p50,
            };

            mapById.set(target.id, target);
            updatedCount++;
          }
        });

        resolve({
          updatedFragrances: Array.from(mapById.values()),
          count: updatedCount
        });
      } catch (err: any) {
        reject(new Error(`Failed to parse Inventory Excel: ${err.message || err}`));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read Inventory file.'));
    reader.readAsBinaryString(file);
  });
};

// ==========================================
// 3. MASTER EXCEL WORKBOOK (PRODUCTS + INVENTORY ONLY)
// ==========================================

export const exportMasterAtelierExcel = (
  fragrances: Fragrance[],
  filename = `PERZAURA_Master_Catalog_${new Date().toISOString().slice(0, 10)}.xlsx`
) => {
  const workbook = XLSX.utils.book_new();

  // 1. Products Sheet
  const prodRows: ProductExcelRow[] = fragrances.map((f) => ({
    'ID': f.id,
    'Edition Number': f.editionNumber || '',
    'Name': f.name,
    'Reference Fragrance': f.referenceFragrance || '',
    'Profile / Olfactory Group': f.profile || '',
    'Inspired By': f.inspiredBy || '',
    'Batch Code': f.batch || f.editionNumber || 'Z10',
    'Gender': f.gender || 'Unisex',
    'Price 10ml (LKR)': f.prices?.['10ml'] ?? 2000,
    'Price 30ml (LKR)': f.prices?.['30ml'] ?? 4200,
    'Price 50ml (LKR)': f.prices?.['50ml'] ?? 6000,
    'Stock 10ml': f.stock?.['10ml'] ?? 15,
    'Stock 30ml': f.stock?.['30ml'] ?? 25,
    'Stock 50ml': f.stock?.['50ml'] ?? 10,
    'Main Image URL': f.image || '',
    '10ml Bottle Image URL': f.imagesByVolume?.['10ml'] || '',
    '30ml Bottle Image URL': f.imagesByVolume?.['30ml'] || '',
    '50ml Bottle Image URL': f.imagesByVolume?.['50ml'] || '',
    'Top Notes': Array.isArray(f.notes?.top) ? f.notes.top.join(', ') : '',
    'Heart Notes': Array.isArray(f.notes?.heart) ? f.notes.heart.join(', ') : '',
    'Base Notes': Array.isArray(f.notes?.base) ? f.notes.base.join(', ') : '',
    'Notes Published (YES/NO)': f.notes?.published ? 'YES' : 'NO',
    'Description': f.description || '',
    'Story / Quote': f.story || f.quote || '',
    'Tags': Array.isArray(f.tags) ? f.tags.join(', ') : '',
    'Is Bestseller (YES/NO)': f.isBestSeller ? 'YES' : 'NO',
    'Is Limited Drop (YES/NO)': f.isLimitedDrop ? 'YES' : 'NO',
    'Is Inactive (YES/NO)': f.isInactive ? 'YES' : 'NO',
  }));
  const wsProducts = XLSX.utils.json_to_sheet(prodRows);
  XLSX.utils.book_append_sheet(workbook, wsProducts, 'Products');

  // 2. Inventory Sheet
  const invRows: InventoryExcelRow[] = fragrances.map((f) => {
    const s10 = f.stock?.['10ml'] ?? 15;
    const s30 = f.stock?.['30ml'] ?? 25;
    const s50 = f.stock?.['50ml'] ?? 10;
    const total = s10 + s30 + s50;
    let status = 'In Stock';
    if (total === 0) status = 'OUT OF STOCK';
    else if (s10 <= 5 || s30 <= 5 || s50 <= 5) status = 'LOW STOCK ALERT';

    return {
      'Product ID': f.id,
      'Edition Number': f.editionNumber || '',
      'Product Name': f.name,
      '10ml Pocket Stock (Units)': s10,
      '30ml Signature Stock (Units)': s30,
      '50ml Grand Stock (Units)': s50,
      'Total Inventory (Units)': total,
      'Stock Status': status,
      '10ml Price (LKR)': f.prices?.['10ml'] ?? 2000,
      '30ml Price (LKR)': f.prices?.['30ml'] ?? 4200,
      '50ml Price (LKR)': f.prices?.['50ml'] ?? 6000
    };
  });
  const wsInventory = XLSX.utils.json_to_sheet(invRows);
  XLSX.utils.book_append_sheet(workbook, wsInventory, 'Inventory');

  downloadExcelFile(workbook, filename);
};
