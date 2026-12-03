import React, { useState, useEffect } from 'react';
import {
  Fragrance,
  OccasionCategory,
  SizeAvailabilityEntry,
  SizeAvailabilityStatus,
  VolumeAvailability,
  VolumeSize
} from '../../types';
import {
  Z19_ALLOWED_REFERENCE_FRAGRANCES,
  createDefaultSizeAvailability
} from '../../config/storeDefaults';
import { normalizeSizeAvailability, stripUndefinedDeep } from '../../services/supabaseService';
import { uploadProductImage } from '../../services/supabaseStorageService';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  X,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  CheckCheck,
  Loader2,
  Star
} from 'lucide-react';

interface ProductEditorModalProps {
  isOpen: boolean;
  editingFragrance: Fragrance | null;
  occasions: OccasionCategory[];
  customFilters: string[];
  onClose: () => void;
  onSave: (fragrance: Fragrance) => Promise<void> | void;
}

const VOLUMES: VolumeSize[] = ['10ml', '30ml', '50ml'];
const STATUS_OPTIONS: { value: SizeAvailabilityStatus; label: string }[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
  { value: 'coming_soon', label: 'Coming Soon' },
  { value: 'hidden', label: 'Hidden' }
];

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  isOpen,
  editingFragrance,
  occasions,
  customFilters,
  onClose,
  onSave
}) => {
  const [id, setId] = useState('');
  const [editionNumber, setEditionNumber] = useState('Z20');
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [referenceFragrance, setReferenceFragrance] = useState('');
  const [gender, setGender] = useState<'Male' | 'Feminine' | 'Unisex'>('Unisex');
  const [profile, setProfile] = useState('Z Collection');
  const [concentration, setConcentration] = useState('Extrait de Parfum');
  const [description, setDescription] = useState('');
  const [quote, setQuote] = useState('');
  const [image, setImage] = useState('/images/bottle_30ml_signature.jpg');
  const [imageStoragePath, setImageStoragePath] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [img10, setImg10] = useState('');
  const [img30, setImg30] = useState('');
  const [img50, setImg50] = useState('');

  const [prices, setPrices] = useState({ '10ml': 2000, '30ml': 4200, '50ml': 6000 });
  const [compareAtPrices, setCompareAtPrices] = useState<Partial<Record<VolumeSize, number | ''>>>({
    '10ml': '',
    '30ml': '',
    '50ml': ''
  });
  const [sizeAvailability, setSizeAvailability] = useState<VolumeAvailability>(() =>
    createDefaultSizeAvailability()
  );

  const [isBestSeller, setIsBestSeller] = useState(false);
  const [bestSellerOrder, setBestSellerOrder] = useState(1);
  const [isInactive, setIsInactive] = useState(false);
  const [sortOrder, setSortOrder] = useState(10);

  const [notesPublished, setNotesPublished] = useState(false);
  const [topNotes, setTopNotes] = useState<string[]>([]);
  const [heartNotes, setHeartNotes] = useState<string[]>([]);
  const [baseNotes, setBaseNotes] = useState<string[]>([]);
  const [newTopNote, setNewTopNote] = useState('');
  const [newHeartNote, setNewHeartNote] = useState('');
  const [newBaseNote, setNewBaseNote] = useState('');

  const [occasionIds, setOccasionIds] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingFragrance) {
      setId(editingFragrance.id);
      setEditionNumber(editingFragrance.editionNumber || 'Z10');
      setBrand(editingFragrance.brand || '');
      setName(editingFragrance.name || '');
      setReferenceFragrance(editingFragrance.referenceFragrance || '');
      setGender(
        editingFragrance.gender === 'Male' || editingFragrance.gender === 'Feminine'
          ? editingFragrance.gender
          : 'Unisex'
      );
      setProfile(editingFragrance.profile || 'Z Collection');
      setConcentration(editingFragrance.concentration || 'Extrait de Parfum');
      setDescription(editingFragrance.description || '');
      setQuote(editingFragrance.quote || '');
      setImage(editingFragrance.image || '/images/bottle_30ml_signature.jpg');
      setImageStoragePath(editingFragrance.imageStoragePath || '');
      setGalleryImages(
        Array.isArray(editingFragrance.galleryImages) && editingFragrance.galleryImages.length > 0
          ? editingFragrance.galleryImages
          : editingFragrance.image
            ? [editingFragrance.image]
            : []
      );
      setImg10(editingFragrance.imagesByVolume?.['10ml'] || '');
      setImg30(editingFragrance.imagesByVolume?.['30ml'] || '');
      setImg50(editingFragrance.imagesByVolume?.['50ml'] || '');
      setPrices({
        '10ml': editingFragrance.prices?.['10ml'] ?? 2000,
        '30ml': editingFragrance.prices?.['30ml'] ?? 4200,
        '50ml': editingFragrance.prices?.['50ml'] ?? 6000
      });
      setCompareAtPrices({
        '10ml': editingFragrance.compareAtPrices?.['10ml'] ?? '',
        '30ml': editingFragrance.compareAtPrices?.['30ml'] ?? '',
        '50ml': editingFragrance.compareAtPrices?.['50ml'] ?? ''
      });
      setSizeAvailability(normalizeSizeAvailability(editingFragrance));
      setIsBestSeller(Boolean(editingFragrance.isBestSeller));
      setBestSellerOrder(editingFragrance.bestSellerOrder ?? 1);
      setIsInactive(Boolean(editingFragrance.isInactive));
      setSortOrder(editingFragrance.sortOrder ?? 10);
      setNotesPublished(
        typeof editingFragrance.notes?.published === 'boolean'
          ? editingFragrance.notes.published
          : editingFragrance.notesStatus === 'published'
      );
      setTopNotes([...(editingFragrance.notes?.top || [])]);
      setHeartNotes([...(editingFragrance.notes?.heart || [])]);
      setBaseNotes([...(editingFragrance.notes?.base || [])]);
      setOccasionIds([...(editingFragrance.occasionIds || [])]);
      setTags([...(editingFragrance.tags || [])]);
    } else {
      const uid = `z-${Date.now().toString().slice(-4)}`;
      setId(uid);
      setEditionNumber('Z20');
      setBrand('PERZAURA');
      setName('');
      setReferenceFragrance('');
      setGender('Unisex');
      setProfile('Z Collection');
      setConcentration('Extrait de Parfum');
      setDescription(
        'Extrait de Parfum crafted with fine perfume oils imported from Germany for poised longevity in Sri Lanka.'
      );
      setQuote('');
      setImage('/images/bottle_30ml_signature.jpg');
      setImageStoragePath('');
      setGalleryImages(['/images/bottle_30ml_signature.jpg']);
      setImg10('');
      setImg30('');
      setImg50('');
      setPrices({ '10ml': 2000, '30ml': 4200, '50ml': 6000 });
      setCompareAtPrices({ '10ml': '', '30ml': '', '50ml': '' });
      setSizeAvailability(createDefaultSizeAvailability());
      setIsBestSeller(false);
      setBestSellerOrder(1);
      setIsInactive(false);
      setSortOrder(20);
      setNotesPublished(false);
      setTopNotes([]);
      setHeartNotes([]);
      setBaseNotes([]);
      setOccasionIds([]);
      setTags([]);
    }
    setErrorMsg('');
  }, [isOpen, editingFragrance]);

  if (!isOpen) return null;

  const isZ19 =
    (editingFragrance?.id || id || '').trim().toLowerCase() === 'z19' ||
    editionNumber.trim().toUpperCase() === 'Z19';
  const isZ19RefValid = (Z19_ALLOWED_REFERENCE_FRAGRANCES as readonly string[]).includes(
    referenceFragrance.trim()
  );
  const z19NotesLocked = isZ19 && !isZ19RefValid;

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'main' | 'gallery' | VolumeSize
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget(target);
    setErrorMsg('');
    try {
      const slot =
        target === '10ml' || target === '30ml' || target === '50ml' ? `vol-${target}` : target;
      const asset = await uploadProductImage(resolvedProductId, file, slot);
      if (target === 'main') {
        setImage(asset.downloadUrl);
        setImageStoragePath(asset.storagePath);
      } else if (target === 'gallery') {
        setGalleryImages((prev) => [...prev.slice(0, 7), asset.downloadUrl]);
      } else if (target === '10ml') {
        setImg10(asset.downloadUrl);
      } else if (target === '30ml') {
        setImg30(asset.downloadUrl);
      } else if (target === '50ml') {
        setImg50(asset.downloadUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Supabase Storage upload failed.');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const updateSizeEntry = (vol: VolumeSize, patch: Partial<SizeAvailabilityEntry>) => {
    setSizeAvailability((prev) => ({
      ...prev,
      [vol]: { ...prev[vol], ...patch }
    }));
  };

  const moveItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    dir: -1 | 1
  ) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setter(copy);
  };

  const addNoteItem = (
    val: string,
    clear: (s: string) => void,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const cleaned = val.trim();
    if (!cleaned) return;
    if (!list.includes(cleaned)) {
      setter([...list, cleaned]);
    }
    clear('');
  };

  const resolvedProductId = (editingFragrance?.id || id || `prod-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-');

  const buildPayload = (): Fragrance => {
    const cleanedTop = topNotes.map((n) => n.trim()).filter(Boolean);
    const cleanedHeart = heartNotes.map((n) => n.trim()).filter(Boolean);
    const cleanedBase = baseNotes.map((n) => n.trim()).filter(Boolean);

    const nextImg = image.trim() || '/images/bottle_30ml_signature.jpg';
    const nextImg10 = img10.trim();
    const nextImg30 = img30.trim();
    const nextImg50 = img50.trim();
    const imagesByVolume: Partial<Record<VolumeSize, string>> = {};
    if (nextImg10) imagesByVolume['10ml'] = nextImg10;
    if (nextImg30) imagesByVolume['30ml'] = nextImg30;
    if (nextImg50) imagesByVolume['50ml'] = nextImg50;

    const finalGallery = Array.from(
      new Set([nextImg, ...galleryImages.map((g) => g.trim())].filter(Boolean))
    ).slice(0, 8);

    const baseCopy: Record<string, any> = { ...(editingFragrance || {}) };
    delete baseCopy.notesStatus;
    delete baseCopy.quote;

    const payload: Fragrance = stripUndefinedDeep({
      ...baseCopy,
      id: resolvedProductId,
      editionNumber: editionNumber.trim().toUpperCase(),
      brand: brand.trim() || 'PERZAURA',
      name: name.trim(),
      referenceFragrance: referenceFragrance.trim(),
      gender,
      profile: profile.trim() || 'Z Collection',
      inspiredBy: name.trim(),
      batch: editionNumber.trim().toUpperCase(),
      concentration: concentration.trim() || 'Extrait de Parfum',
      description: description.trim(),
      ...(quote.trim() ? { quote: quote.trim() } : {}),
      image: nextImg,
      ...(imageStoragePath.trim() ? { imageStoragePath: imageStoragePath.trim() } : {}),
      galleryImages: finalGallery,
      imagesByVolume,
      accentColor:
        editingFragrance?.accentColor && editingFragrance.accentColor !== '#6E2635'
          ? editingFragrance.accentColor
          : '#C5A059',
      bgGlow:
        editingFragrance?.bgGlow && editingFragrance.bgGlow !== 'rgba(110, 38, 53, 0.12)'
          ? editingFragrance.bgGlow
          : 'rgba(197, 160, 89, 0.12)',
      prices: {
        '10ml': Math.max(0, Number(prices['10ml']) || 0),
        '30ml': Math.max(0, Number(prices['30ml']) || 0),
        '50ml': Math.max(0, Number(prices['50ml']) || 0)
      },
      compareAtPrices: VOLUMES.reduce<Partial<Record<VolumeSize, number>>>((acc, vol) => {
        const raw = compareAtPrices[vol];
        if (raw !== '' && raw !== undefined && Number(raw) > 0) {
          acc[vol] = Math.round(Number(raw));
        }
        return acc;
      }, {}),
      sizeAvailability,
      stock: {
        '10ml': sizeAvailability['10ml'].quantity ?? 0,
        '30ml': sizeAvailability['30ml'].quantity ?? 0,
        '50ml': sizeAvailability['50ml'].quantity ?? 0
      },
      notes: {
        top: cleanedTop,
        heart: cleanedHeart,
        base: cleanedBase,
        published: notesPublished
      },
      occasionIds,
      tags,
      isBestSeller,
      bestSellerOrder: Math.max(0, Number(bestSellerOrder) || 0),
      isInactive,
      sortOrder: Math.max(0, Number(sortOrder) || 0)
    });
    return payload;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Product name is required.');
      return;
    }

    const cleanedTop = topNotes.map((n) => n.trim()).filter(Boolean);
    const cleanedHeart = heartNotes.map((n) => n.trim()).filter(Boolean);
    const cleanedBase = baseNotes.map((n) => n.trim()).filter(Boolean);
    const hasAnyNotes =
      cleanedTop.length > 0 || cleanedHeart.length > 0 || cleanedBase.length > 0;

    if (z19NotesLocked && (hasAnyNotes || notesPublished)) {
      setErrorMsg(
        'Z19 requires selecting Bleu de Chanel Eau de Toilette, Eau de Parfum, or Parfum as its reference fragrance before adding or publishing notes.'
      );
      return;
    }

    setSaving(true);
    setErrorMsg('');
    const payload = buildPayload();

    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      console.error('[ProductEditorModal] Product save error:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B0B0C]/85 overflow-y-auto p-3 sm:p-6 flex justify-center py-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#121214] border border-[#26272B] rounded-2xl max-w-4xl w-full p-6 space-y-6 shadow-2xl relative my-auto text-left text-[#F8F8F7]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#26272B] pb-4">
          <div>
            <span className="font-sans-clean text-[10px] uppercase tracking-[0.2em] text-[#C5A059] block">
              PERZAURA Catalog Studio
            </span>
            {editingFragrance ? (
              <div className="space-y-0.5 mt-0.5">
                <h3 className="font-cinzel text-xl sm:text-2xl font-semibold text-[#FFFFFF] leading-tight">
                  {/^edition\b/i.test(editionNumber.trim())
                    ? editionNumber.trim()
                    : `Edition ${editionNumber.trim() || editingFragrance.editionNumber}`}
                </h3>
                <p className="font-sans-clean text-xs text-[#A8AAB0]">
                  {/^inspired\s+by\b/i.test(name.trim())
                    ? name.trim()
                    : `Inspired by ${name.trim() || editingFragrance.name}`}
                </p>
              </div>
            ) : (
              <h3 className="font-cinzel text-xl font-semibold text-[#FFFFFF]">
                Add Z Collection Fragrance
              </h3>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="p-2 rounded-lg bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-700/60 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Edition Number (e.g. Z10)
              </label>
              <input
                type="text"
                required
                value={editionNumber}
                onChange={(e) => setEditionNumber(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] font-semibold focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                House / Brand
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Inspired By Perfume Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Creed Aventus - Absolute"
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Male' | 'Feminine' | 'Unisex')}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
              >
                <option value="Male">Male</option>
                <option value="Feminine">Feminine</option>
                <option value="Unisex">Unisex</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Collection Label
              </label>
              <input
                type="text"
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Concentration
              </label>
              <input
                type="text"
                value={concentration}
                onChange={(e) => setConcentration(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Catalog Sort Order
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#A8AAB0] mb-1">
                Reference Fragrance {isZ19 ? '(Required Before Adding/Publishing Z19 Notes)' : '(Internal / Olfactory Reference)'}
              </label>
              {isZ19 ? (
                <select
                  value={referenceFragrance}
                  onChange={(e) => {
                    const nextRef = e.target.value;
                    setReferenceFragrance(nextRef);
                    if (!nextRef) setNotesPublished(false);
                  }}
                  className="w-full bg-[#0B0B0C] border border-[#C5A059]/60 rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
                >
                  <option value="">Not yet selected — choose Bleu de Chanel concentration</option>
                  {Z19_ALLOWED_REFERENCE_FRAGRANCES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={referenceFragrance}
                  onChange={(e) => setReferenceFragrance(e.target.value)}
                  placeholder="e.g. Creed Absolu Aventus"
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:outline-none focus:border-[#C5A059]"
                />
              )}
            </div>
          </div>

          {/* Pricing & Per-Size Availability */}
          <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                Pricing (LKR) &amp; Size Availability Matrix
              </span>
              <span className="text-[11px] text-[#A8AAB0]">
                Hidden sizes are omitted from storefront cards &amp; selectors
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {VOLUMES.map((vol) => {
                const entry = sizeAvailability[vol];
                return (
                  <div
                    key={vol}
                    className="p-3.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-[#26272B] pb-1.5">
                      <span className="font-cinzel text-xs font-semibold text-[#FFFFFF]">
                        {vol.replace('ml', ' ml')}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                        {entry.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#A8AAB0] mb-1">
                          Now Price (LKR)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={prices[vol]}
                          onChange={(e) =>
                            setPrices({ ...prices, [vol]: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full bg-[#121214] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#A8AAB0] mb-1">
                          Was Price (Optional)
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="e.g. 2200"
                          value={compareAtPrices[vol] ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCompareAtPrices({
                              ...compareAtPrices,
                              [vol]: val === '' ? '' : Math.max(0, Number(val))
                            });
                          }}
                          className="w-full bg-[#121214] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] placeholder:text-[#5C5F66] tabular-nums focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>
                    </div>

                    {typeof compareAtPrices[vol] === 'number' &&
                      compareAtPrices[vol] > 0 && (
                        <div className="text-[10px] font-sans-clean tabular-nums">
                          {compareAtPrices[vol] > prices[vol] ? (
                            <span className="text-[#C5A059]">
                              Display:{' '}
                              <span className="line-through text-[#A8AAB0] mr-1.5">
                                Rs. {Number(compareAtPrices[vol]).toLocaleString()}
                              </span>
                              <span className="text-[#FFFFFF] font-semibold">
                                Rs. {prices[vol].toLocaleString()}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#A8AAB0]">
                              Set higher than Now Price to show discount
                            </span>
                          )}
                        </div>
                      )}

                    <div>
                      <label className="block text-[10px] text-[#A8AAB0] mb-1">
                        Availability Status
                      </label>
                      <select
                        value={entry.status}
                        onChange={(e) =>
                          updateSizeEntry(vol, {
                            status: e.target.value as SizeAvailabilityStatus
                          })
                        }
                        className="w-full bg-[#121214] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-[#A8AAB0] mb-1">
                          Qty (Optional)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={entry.quantity ?? 0}
                          onChange={(e) =>
                            updateSizeEntry(vol, { quantity: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full bg-[#121214] border border-[#26272B] rounded-lg px-2 py-1 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#A8AAB0] mb-1">
                          Low Threshold
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={entry.lowStockThreshold ?? 3}
                          onChange={(e) =>
                            updateSizeEntry(vol, {
                              lowStockThreshold: Math.max(0, Number(e.target.value))
                            })
                          }
                          className="w-full bg-[#121214] border border-[#26272B] rounded-lg px-2 py-1 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visibility & Bestseller Controls */}
          <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center space-x-2 text-xs text-[#FFFFFF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                  className="accent-[#C5A059] w-4 h-4"
                />
                <Star className="w-3.5 h-3.5 text-[#C5A059] fill-[#C5A059]" />
                <span>Mark as Bestseller (Sorted first on storefront)</span>
              </label>

              {isBestSeller && (
                <div className="flex items-center space-x-2">
                  <label className="text-[11px] text-[#A8AAB0]">Bestseller Priority:</label>
                  <input
                    type="number"
                    min={0}
                    value={bestSellerOrder}
                    onChange={(e) => setBestSellerOrder(Number(e.target.value))}
                    className="w-16 bg-[#0B0B0C] border border-[#26272B] rounded-lg px-2 py-1 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              )}

              <label className="flex items-center space-x-2 text-xs text-[#FFFFFF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInactive}
                  onChange={(e) => setIsInactive(e.target.checked)}
                  className="accent-red-500 w-4 h-4"
                />
                <span>Hide from Public Storefront (Inactive)</span>
              </label>
            </div>
          </div>

          {/* Interactive Fragrance Note Pyramid Editor */}
          <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#26272B] pb-3">
              <div>
                <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                  Interactive Fragrance Note Pyramid
                </h4>
                <p className="text-[11px] text-[#A8AAB0]">
                  Public product views and Aura Concierge display non-empty tiers only when Notes Visibility is set to Published.
                </p>
                {editingFragrance?.updatedAt && (
                  <p className="text-[10px] text-[#A8AAB0]/80 mt-1">
                    Last updated: {new Date(editingFragrance.updatedAt).toLocaleString()}
                    {editingFragrance.updatedBy ? ` · Admin UID: ${editingFragrance.updatedBy}` : ''}
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">Visibility:</span>
                <select
                  value={notesPublished ? 'published' : 'draft'}
                  disabled={z19NotesLocked}
                  onChange={(e) => setNotesPublished(e.target.value === 'published')}
                  className="bg-[#0B0B0C] border border-[#C5A059]/60 rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none disabled:opacity-50"
                >
                  <option value="draft">Draft (Hidden Publicly)</option>
                  <option value="published">Published (Live on Storefront)</option>
                </select>
              </div>
            </div>

            {z19NotesLocked && (
              <div className="p-3 rounded-lg bg-[#0B0B0C] border border-[#C5A059]/50 text-xs text-[#C5A059]">
                Select Z19&apos;s Bleu de Chanel reference fragrance (Eau de Toilette, Eau de Parfum, or Parfum) above before adding or publishing notes.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  label: 'Top Notes',
                  items: topNotes,
                  setter: setTopNotes,
                  draft: newTopNote,
                  setDraft: setNewTopNote,
                  placeholder: 'Add top note...'
                },
                {
                  label: 'Heart Notes',
                  items: heartNotes,
                  setter: setHeartNotes,
                  draft: newHeartNote,
                  setDraft: setNewHeartNote,
                  placeholder: 'Add heart note...'
                },
                {
                  label: 'Base Notes',
                  items: baseNotes,
                  setter: setBaseNotes,
                  draft: newBaseNote,
                  setDraft: setNewBaseNote,
                  placeholder: 'Add base note...'
                }
              ].map((tier) => (
                <div
                  key={tier.label}
                  className="p-3 rounded-lg bg-[#0B0B0C] border border-[#26272B] space-y-2.5"
                >
                  <span className="text-[11px] font-cinzel font-semibold uppercase tracking-wider text-[#FFFFFF] block">
                    {tier.label} ({tier.items.length})
                  </span>

                  <div className="flex space-x-1.5">
                    <input
                      type="text"
                      value={tier.draft}
                      disabled={z19NotesLocked}
                      onChange={(e) => tier.setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (!z19NotesLocked) {
                            addNoteItem(tier.draft, tier.setDraft, tier.items, tier.setter);
                          }
                        }
                      }}
                      placeholder={tier.placeholder}
                      className="flex-1 bg-[#121214] border border-[#26272B] rounded-lg px-2.5 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none disabled:opacity-40"
                    />
                    <button
                      type="button"
                      disabled={z19NotesLocked}
                      onClick={() =>
                        addNoteItem(tier.draft, tier.setDraft, tier.items, tier.setter)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] text-xs font-semibold cursor-pointer transition-colors disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {tier.items.map((note, idx) => (
                      <div
                        key={`${note}-${idx}`}
                        className="flex items-center justify-between gap-1 bg-[#121214] border border-[#26272B] rounded px-2 py-1 text-xs"
                      >
                        <input
                          type="text"
                          value={note}
                          onChange={(e) => {
                            const copy = [...tier.items];
                            copy[idx] = e.target.value;
                            tier.setter(copy);
                          }}
                          className="bg-transparent text-[#FFFFFF] text-xs flex-1 min-w-0 focus:outline-none"
                        />
                        <div className="flex items-center space-x-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveItem(tier.items, tier.setter, idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                            aria-label="Move note up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(tier.items, tier.setter, idx, 1)}
                            disabled={idx === tier.items.length - 1}
                            className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                            aria-label="Move note down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              tier.setter(tier.items.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                            aria-label="Remove note"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {tier.items.length === 0 && (
                      <p className="text-[11px] text-[#A8AAB0]/70 italic">No notes added yet.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Occasion Assignments & Tags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-2.5">
              <span className="font-cinzel text-xs font-semibold text-[#FFFFFF] uppercase tracking-wider block">
                Shop by Occasion Placement
              </span>
              <div className="space-y-2">
                {occasions.map((occ) => {
                  const checked = occasionIds.includes(occ.id);
                  return (
                    <label
                      key={occ.id}
                      className="flex items-center space-x-2.5 text-xs text-[#FFFFFF] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setOccasionIds([...occasionIds, occ.id]);
                          } else {
                            setOccasionIds(occasionIds.filter((o) => o !== occ.id));
                          }
                        }}
                        className="accent-[#C5A059] w-4 h-4"
                      />
                      <span>{occ.title}</span>
                    </label>
                  );
                })}
                {occasions.length === 0 && (
                  <p className="text-xs text-[#A8AAB0]">Create occasions in the Occasions tab.</p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-2.5">
              <span className="font-cinzel text-xs font-semibold text-[#FFFFFF] uppercase tracking-wider block">
                Description &amp; Quote
              </span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Boutique fragrance description..."
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
              <input
                type="text"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Optional editorial quote..."
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
              {customFilters.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {customFilters.map((flt) => {
                    const active = tags.includes(flt);
                    return (
                      <button
                        key={flt}
                        type="button"
                        onClick={() =>
                          setTags(active ? tags.filter((t) => t !== flt) : [...tags, flt])
                        }
                        className={`px-2.5 py-1 rounded text-[10px] uppercase tracking-wider border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0B0B0C] text-[#FFFFFF] border-[#C5A059] font-semibold'
                            : 'bg-[#0B0B0C] text-[#A8AAB0] border-[#26272B] hover:border-[#C5A059]/60'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {flt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Primary Image, Gallery & Volume Overrides */}
          <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                Product Imagery &amp; Multi-Image Gallery
              </h4>
              <div className="flex items-center space-x-2">
                <label className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#C5A059]/60 hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors">
                  {uploadingTarget === 'main' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-[#C5A059]" />
                  )}
                  <span>{uploadingTarget === 'main' ? 'Uploading...' : 'Upload to Storage'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'main')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#0B0B0C] border border-[#26272B] flex items-center justify-center">
                {image ? (
                  <img
                    src={resolveAssetUrl(image)}
                    alt={name || 'Preview'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-[#A8AAB0]/40" />
                )}
              </div>
              <div className="sm:col-span-3 space-y-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                  Primary Image URL / Asset Path
                </label>
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            {/* Gallery Photos */}
            <div className="pt-2 border-t border-[#26272B] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#FFFFFF]">
                  Additional Gallery Photos ({galleryImages.length}/8)
                </span>
                <div className="flex items-center space-x-2">
                  <label className="px-2.5 py-1 rounded bg-[#0B0B0C] border border-[#C5A059]/60 hover:border-[#C5A059] text-[11px] text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer transition-colors">
                    {uploadingTarget === 'gallery' ? (
                      <Loader2 className="w-3 h-3 animate-spin text-[#C5A059]" />
                    ) : (
                      <Upload className="w-3 h-3 text-[#C5A059]" />
                    )}
                    <span>{uploadingTarget === 'gallery' ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'gallery')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  placeholder="Paste image URL to append to gallery..."
                  className="flex-1 bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newGalleryUrl.trim()) return;
                    setGalleryImages((prev) => [...prev.slice(0, 7), newGalleryUrl.trim()]);
                    setNewGalleryUrl('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#121214] text-[#FFFFFF] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Add
                </button>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {galleryImages.map((gUrl, idx) => (
                    <div
                      key={`${gUrl}-${idx}`}
                      className="relative group rounded-lg overflow-hidden border border-[#26272B] bg-[#0B0B0C] aspect-[4/3]"
                    >
                      <img
                        src={resolveAssetUrl(gUrl)}
                        alt={`Gallery ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryImages(galleryImages.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove gallery photo"
                        className="absolute top-1 right-1 p-1 rounded bg-[#0B0B0C]/85 text-red-400 hover:text-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Volume-specific image overrides */}
            <div className="pt-2 border-t border-[#26272B] grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { vol: '10ml' as const, val: img10, setter: setImg10 },
                { vol: '30ml' as const, val: img30, setter: setImg30 },
                { vol: '50ml' as const, val: img50, setter: setImg50 }
              ].map((item) => (
                <div
                  key={item.vol}
                  className="p-2.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#FFFFFF] font-medium">
                      {item.vol.replace('ml', ' ml')} Image Override
                    </span>
                    <label className="text-[#C5A059] hover:underline cursor-pointer text-[10px]">
                      {uploadingTarget === item.vol ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, item.vol)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={item.val}
                    onChange={(e) => item.setter(e.target.value)}
                    placeholder={`Optional ${item.vol} URL...`}
                    className="w-full bg-[#121214] border border-[#26272B] rounded px-2 py-1 text-[11px] text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[#26272B]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#17171A] border border-[#26272B] text-xs uppercase tracking-wider text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || Boolean(uploadingTarget)}
              className="px-6 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.16em] inline-flex items-center space-x-2 cursor-pointer disabled:opacity-50 transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCheck className="w-4 h-4 text-[#C5A059]" />
              )}
              <span>{saving ? 'Saving...' : 'Save & Publish Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
