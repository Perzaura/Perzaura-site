import React, { useRef, useState } from 'react';
import {
  ArticleBlock,
  ArticleBlockType,
  ArticleStatus,
  Fragrance,
  JournalArticle,
  JournalCategoryConfig,
  StoreSettings
} from '../../types';
import {
  saveArticleToSupabase,
  deleteArticleFromSupabase,
  saveStoreSettingsToSupabase,
  stripUndefinedDeep
} from '../../services/supabaseService';
import { uploadArticleMedia } from '../../services/supabaseStorageService';
import { DEFAULT_JOURNAL_CATEGORIES, DEFAULT_STORE_SETTINGS } from '../../config/storeDefaults';
import {
  estimateArticleReadingTime,
  isSafePublicUrl,
  slugifyArticleTitle
} from '../../utils/richText';
import { ArticleDetailModal } from '../ArticleDetailModal';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  BookOpen,
  CheckCheck,
  Edit2,
  Eye,
  EyeOff,
  Film,
  FolderCog,
  Image as ImageIcon,
  Italic,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';

interface ArticlesCmsTabProps {
  articles: JournalArticle[];
  fragrances: Fragrance[];
  storeSettings?: StoreSettings;
  isCloudAdmin: boolean;
  onUpdateArticlesLocal: (next: JournalArticle[]) => void;
  onUpdateStoreSettingsLocal?: (settings: StoreSettings) => void;
}

const BLOCK_TYPES: { type: ArticleBlockType; label: string }[] = [
  { type: 'heading', label: 'Heading' },
  { type: 'paragraph', label: 'Paragraph' },
  { type: 'quote', label: 'Pull Quote' },
  { type: 'list', label: 'List' },
  { type: 'link', label: 'Action Link' },
  { type: 'image', label: 'Image' },
  { type: 'video', label: 'Video' }
];

const STATUS_BADGE_MAP: Record<string, string> = {
  published: 'bg-emerald-950/80 border-emerald-600/70 text-emerald-200',
  draft: 'bg-[#0B0B0C]/90 border-[#C5A059]/60 text-[#FFFFFF]',
  unpublished: 'bg-amber-950/80 border-amber-600/70 text-amber-200',
  scheduled: 'bg-sky-950/80 border-sky-600/70 text-sky-200',
  deleted: 'bg-red-950/80 border-red-600/70 text-red-200',
  archived: 'bg-amber-950/80 border-amber-600/70 text-amber-200'
};

function getNormalizedStatus(art: JournalArticle): ArticleStatus {
  if (art.status) return art.status;
  return art.isPublished === false ? 'draft' : 'published';
}

export const ArticlesCmsTab: React.FC<ArticlesCmsTabProps> = ({
  articles,
  fragrances,
  storeSettings,
  isCloudAdmin,
  onUpdateArticlesLocal,
  onUpdateStoreSettingsLocal
}) => {
  const [editing, setEditing] = useState<JournalArticle | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<JournalArticle | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [confirmPermanentDeleteId, setConfirmPermanentDeleteId] = useState<string | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategories, setSavingCategories] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const categories: JournalCategoryConfig[] = (
    storeSettings?.journalCategories && storeSettings.journalCategories.length > 0
      ? storeSettings.journalCategories
      : DEFAULT_JOURNAL_CATEGORIES
  )
    .slice()
    .sort((a, b) => a.order - b.order);

  const filtered = articles.filter((a) => {
    const st = getNormalizedStatus(a);
    if (statusFilter === 'all') {
      return st !== 'deleted';
    }
    return st === statusFilter;
  });

  const openNewArticle = () => {
    const uid = `journal-${Date.now().toString().slice(-6)}`;
    const defaultCat = categories.find((c) => c.visible !== false)?.name || 'Fragrance Journal';
    setSlugLocked(false);
    setEditing({
      id: uid,
      title: '',
      slug: '',
      category: defaultCat,
      readTime: '3 min read',
      excerpt: '',
      image: '/images/bottle_50ml_grand.jpg',
      coverImageAlt: 'PERZAURA Extrait de Parfum bottle',
      coverMediaType: 'image',
      coverVideoUrl: '',
      coverVideoPoster: '',
      coverVideoCaption: '',
      date: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      scheduledPublishAt: new Date().toISOString().slice(0, 16),
      author: 'PERZAURA Editorial',
      pullQuote: '',
      contentParagraphs: [],
      blocks: [
        {
          id: `b-${Date.now()}`,
          type: 'paragraph',
          content: ''
        }
      ],
      tags: ['Extrait de Parfum', 'Sri Lanka'],
      status: 'draft',
      isPublished: false,
      relatedFragranceIds: [],
      seoTitle: '',
      seoDescription: ''
    });
  };

  const openEditArticle = (art: JournalArticle) => {
    setSlugLocked(Boolean(art.slug));
    setEditing({
      ...art,
      coverMediaType: art.coverMediaType || 'image',
      blocks:
        art.blocks && art.blocks.length > 0
          ? art.blocks
          : (art.contentParagraphs || []).map((p, idx) => ({
              id: `migrated-${idx + 1}`,
              type: 'paragraph' as const,
              content: p
            }))
    });
  };

  const handleTitleChange = (title: string) => {
    if (!editing) return;
    setEditing({
      ...editing,
      title,
      ...(slugLocked ? {} : { slug: slugifyArticleTitle(title) })
    });
  };

  const addBlock = (type: ArticleBlockType) => {
    if (!editing) return;
    const block: ArticleBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      content: '',
      ...(type === 'heading' ? { level: 2 as const } : {}),
      ...(type === 'list' ? { listStyle: 'unordered' as const, items: [''] } : {}),
      ...(type === 'link' ? { url: '/editions', linkLabel: 'Explore Z Collection' } : {}),
      ...(type === 'image' ? { url: '', alt: '', caption: '' } : {}),
      ...(type === 'video' ? { url: '', caption: '', posterImage: '' } : {})
    };
    setEditing({
      ...editing,
      blocks: [...(editing.blocks || []), block]
    });
  };

  const updateBlock = (index: number, patch: Partial<ArticleBlock>) => {
    if (!editing) return;
    const blocks = [...(editing.blocks || [])];
    blocks[index] = { ...blocks[index], ...patch };
    setEditing({ ...editing, blocks });
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    if (!editing || !editing.blocks) return;
    const target = index + dir;
    if (target < 0 || target >= editing.blocks.length) return;
    const copy = [...editing.blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setEditing({ ...editing, blocks: copy });
  };

  const removeBlock = (index: number) => {
    if (!editing || !editing.blocks) return;
    setEditing({
      ...editing,
      blocks: editing.blocks.filter((_, i) => i !== index)
    });
  };

  const applyInlineFormatting = (index: number, syntax: 'bold' | 'italic' | 'link') => {
    if (!editing || !editing.blocks) return;
    const blk = editing.blocks[index];
    if (!blk) return;
    const key = blk.id || String(index);
    const el = textareaRefs.current[key];
    const current = blk.content || '';
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const selected = current.slice(start, end);

    let insertion = '';
    if (syntax === 'bold') {
      insertion = `**${selected || 'bold text'}**`;
    } else if (syntax === 'italic') {
      insertion = `*${selected || 'italic text'}*`;
    } else {
      insertion = `[${selected || 'link text'}](/editions)`;
    }

    const updated = current.slice(0, start) + insertion + current.slice(end);
    updateBlock(index, { content: updated });
  };

  const handleArticleMediaUpload = async (
    kind: 'image' | 'video',
    file: File,
    slot: string,
    uploadKey: string,
    onDone: (downloadUrl: string, storagePath: string) => void
  ) => {
    if (!editing) return;
    setUploadingKey(uploadKey);
    setFeedback(null);
    try {
      const asset = await uploadArticleMedia(editing.id, file, kind, slot);
      onDone(asset.downloadUrl, asset.storagePath);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Supabase Storage upload failed.'
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const validateBeforeSave = (art: JournalArticle, targetStatus: ArticleStatus): string | null => {
    if (!art.title.trim()) {
      return 'Article title is required.';
    }
    const cleanSlug = slugifyArticleTitle(art.slug || art.title);
    if (!cleanSlug || cleanSlug.length < 2) {
      return 'A valid URL slug (at least 2 alphanumeric characters) is required.';
    }

    if (art.coverMediaType === 'video' && art.coverVideoUrl && !isSafePublicUrl(art.coverVideoUrl)) {
      return 'Cover video URL must use https:// or an approved site path.';
    }

    for (let i = 0; i < (art.blocks || []).length; i++) {
      const b = art.blocks![i];
      if (b.type === 'link' && b.url && !isSafePublicUrl(b.url)) {
        return `Action Link block #${i + 1} has an unsafe URL. Use https:// or a valid relative path.`;
      }
      if (b.type === 'video' && b.url && !isSafePublicUrl(b.url)) {
        return `Video block #${i + 1} must use a valid https:// or site media URL.`;
      }
    }

    if (targetStatus === 'published') {
      const hasContent =
        (art.blocks || []).some((b) => {
          if (b.type === 'list') return (b.items || []).some((it) => it.trim().length > 0);
          if (b.type === 'image' || b.type === 'video') return Boolean(b.url?.trim());
          return Boolean(b.content?.trim());
        }) || (art.contentParagraphs || []).some((p) => p.trim().length > 0);

      if (!hasContent) {
        return 'Add at least one content block before publishing an article.';
      }
    }
    return null;
  };

  const buildFinalizedArticle = (
    art: JournalArticle,
    resolvedStatus: ArticleStatus
  ): JournalArticle => {
    const computedParagraphs = (art.blocks || [])
      .filter((b) => (b.type === 'paragraph' || b.type === 'text') && b.content?.trim())
      .map((b) => b.content!.trim());
    const computedReadTime = art.readTime?.trim() || estimateArticleReadingTime(art);
    const cleanTitle = art.title.trim() || 'Untitled Journal Draft';
    const rawCopy = { ...art } as JournalArticle & Record<string, any>;

    return stripUndefinedDeep({
      ...rawCopy,
      title: cleanTitle,
      slug: slugifyArticleTitle(art.slug || cleanTitle) || art.id,
      readTime: computedReadTime,
      contentParagraphs:
        computedParagraphs.length > 0 ? computedParagraphs : art.contentParagraphs || [],
      status: resolvedStatus,
      isPublished: resolvedStatus === 'published',
      updatedAt: new Date().toISOString()
    }) as JournalArticle;
  };

  const saveArticle = async (targetStatus?: ArticleStatus) => {
    if (!editing) return;
    const resolvedStatus: ArticleStatus =
      targetStatus || editing.status || (editing.isPublished ? 'published' : 'draft');

    const validationError = validateBeforeSave(editing, resolvedStatus);
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const finalized = buildFinalizedArticle(editing, resolvedStatus);

    const nextList = articles.some((a) => a.id === finalized.id)
      ? articles.map((a) => (a.id === finalized.id ? finalized : a))
      : [finalized, ...articles];
    onUpdateArticlesLocal(nextList);

    if (isCloudAdmin) {
      try {
        await saveArticleToSupabase(finalized);
        setFeedback({
          type: 'success',
          text: `"${finalized.title}" saved (${resolvedStatus}) to Supabase.`
        });
      } catch (err) {
        console.error('[ArticlesCmsTab] Failed saving article:', err);
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to save article.'
        });
        setSaving(false);
        return;
      }
    } else {
      setFeedback({
        type: 'success',
        text: `Saved locally (${resolvedStatus}). Sign in with an authorized Admin account to sync to Supabase.`
      });
    }

    setSaving(false);
    setEditing(null);
  };

  const changeArticleStatusQuick = async (art: JournalArticle, nextStatus: ArticleStatus) => {
    const validationError = validateBeforeSave(art, nextStatus);
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      return;
    }

    const updated: JournalArticle = stripUndefinedDeep({
      ...art,
      status: nextStatus,
      isPublished: nextStatus === 'published',
      updatedAt: new Date().toISOString()
    });
    onUpdateArticlesLocal(articles.map((a) => (a.id === art.id ? updated : a)));
    if (isCloudAdmin) {
      try {
        await saveArticleToSupabase(updated);
        setFeedback({
          type: 'success',
          text: `"${art.title}" marked as ${nextStatus}.`
        });
      } catch (err) {
        console.error('[ArticlesCmsTab] Status update failed:', err);
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Status update failed.'
        });
      }
    }
  };

  const handleSoftDelete = async (art: JournalArticle) => {
    const updated: JournalArticle = stripUndefinedDeep({
      ...art,
      status: 'deleted',
      isPublished: false,
      updatedAt: new Date().toISOString()
    });
    onUpdateArticlesLocal(articles.map((a) => (a.id === art.id ? updated : a)));
    if (isCloudAdmin) {
      try {
        await deleteArticleFromSupabase(art.id, false);
        setFeedback({ type: 'success', text: `"${art.title}" moved to Deleted.` });
      } catch (err) {
        console.error('[ArticlesCmsTab] Soft delete failed:', err);
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Soft delete failed.'
        });
      }
    }
  };

  const handlePermanentDelete = async (id: string) => {
    setConfirmPermanentDeleteId(null);
    onUpdateArticlesLocal(articles.filter((a) => a.id !== id));
    if (isCloudAdmin) {
      try {
        await deleteArticleFromSupabase(id, true);
        setFeedback({ type: 'success', text: 'Article permanently deleted from Supabase.' });
      } catch (err) {
        console.error('[ArticlesCmsTab] Permanent delete failed:', err);
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Permanent delete failed.'
        });
      }
    }
  };

  const persistCategories = async (nextCats: JournalCategoryConfig[]) => {
    const baseSettings = storeSettings || DEFAULT_STORE_SETTINGS;
    const updatedSettings: StoreSettings = stripUndefinedDeep({
      ...baseSettings,
      journalCategories: nextCats.map((c, idx) => ({ ...c, order: idx + 1 }))
    });
    onUpdateStoreSettingsLocal?.(updatedSettings);
    if (isCloudAdmin) {
      setSavingCategories(true);
      try {
        await saveStoreSettingsToSupabase(updatedSettings);
        setFeedback({ type: 'success', text: 'Journal categories updated.' });
      } catch (err) {
        console.error('[ArticlesCmsTab] Failed to save categories:', err);
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to save categories.'
        });
      } finally {
        setSavingCategories(false);
      }
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback({ type: 'error', text: `Category "${trimmed}" already exists.` });
      return;
    }
    const id = slugifyArticleTitle(trimmed) || `cat-${Date.now()}`;
    const nextCats: JournalCategoryConfig[] = [
      ...categories,
      { id, slug: id, name: trimmed, order: categories.length + 1, visible: true }
    ];
    setNewCategoryName('');
    await persistCategories(nextCats);
  };

  const handleToggleCategoryVisible = async (id: string) => {
    const nextCats = categories.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
    await persistCategories(nextCats);
  };

  const handleMoveCategory = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await persistCategories(copy);
  };

  const handleRenameCategory = async (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const nextCats = categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c));
    await persistCategories(nextCats);
  };

  const handleRemoveCategory = async (id: string) => {
    const nextCats = categories.filter((c) => c.id !== id);
    await persistCategories(nextCats);
  };

  const categoryNamesForDropdown = Array.from(
    new Set([
      ...categories.map((c) => c.name),
      ...(editing?.category ? [editing.category] : [])
    ])
  );

  return (
    <div className="space-y-6 text-left text-[#F8F8F7]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26272B] pb-4">
        <div>
          <h3 className="font-cinzel text-lg font-semibold text-[#FFFFFF]">
            PERZAURA Journal / Editorial CMS
          </h3>
          <p className="text-xs text-[#A8AAB0]">
            Create rich articles with text, headings, pull quotes, ordered/bullet lists, links, and Supabase Storage images or MP4/WebM videos—with Draft, Published, Unpublished, Scheduled, and Deleted workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoriesOpen((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-sans-clean uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors ${
              categoriesOpen
                ? 'bg-[#17171A] border-[#C5A059] text-[#FFFFFF]'
                : 'bg-[#121214] border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF] hover:border-[#C5A059]'
            }`}
          >
            <FolderCog className="w-4 h-4 text-[#C5A059]" />
            <span>Categories ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={openNewArticle}
            className="px-4 py-2 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-[#C5A059]" />
            <span>New Article</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-[#121214] border-[#C5A059] text-[#FFFFFF]'
              : 'bg-red-950/40 border-red-700/50 text-red-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Categories Management Panel */}
      {categoriesOpen && (
        <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#26272B] pb-3">
            <div>
              <h4 className="font-cinzel text-base font-semibold text-[#FFFFFF]">
                Journal Categories
              </h4>
              <p className="text-[11px] text-[#A8AAB0]">
                Reorder, rename, hide, or add categories. Public filters automatically surface once 3+ articles across multiple visible categories are published.
              </p>
            </div>
            {savingCategories && (
              <span className="inline-flex items-center space-x-1.5 text-[11px] text-[#C5A059]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </span>
            )}
          </div>

          <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name (e.g., Seasonal Layering)"
              className="flex-1 min-w-[220px] bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-xs uppercase tracking-wider text-[#FFFFFF] cursor-pointer"
            >
              Add Category
            </button>
          </form>

          <div className="space-y-2">
            {categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0B0B0C] border border-[#26272B]"
              >
                <div className="flex items-center space-x-2 flex-1 min-w-[200px]">
                  <span className="text-[10px] font-mono text-[#A8AAB0] w-5 text-center">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    defaultValue={cat.name}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value.trim() !== cat.name) {
                        handleRenameCategory(cat.id, e.target.value);
                      }
                    }}
                    aria-label={`Category name ${cat.name}`}
                    className="flex-1 bg-[#121214] border border-[#26272B] rounded px-2.5 py-1 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => handleMoveCategory(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveCategory(idx, 1)}
                    disabled={idx === categories.length - 1}
                    className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCategoryVisible(cat.id)}
                    className={`px-2.5 py-1 rounded border text-[10px] uppercase tracking-wider inline-flex items-center space-x-1 cursor-pointer ${
                      cat.visible !== false
                        ? 'bg-[#17171A] border-[#C5A059]/60 text-[#FFFFFF]'
                        : 'bg-[#121214] border-[#26272B] text-[#A8AAB0]'
                    }`}
                  >
                    {cat.visible !== false ? (
                      <>
                        <Eye className="w-3 h-3 text-[#C5A059]" />
                        <span>Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat.id)}
                    disabled={categories.length <= 1}
                    className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-red-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                    title="Remove Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'published', 'draft', 'unpublished', 'scheduled', 'deleted'] as const).map(
          (st) => {
            const count =
              st === 'all'
                ? articles.filter((a) => getNormalizedStatus(a) !== 'deleted').length
                : articles.filter((a) => getNormalizedStatus(a) === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] uppercase tracking-wider cursor-pointer border transition-colors ${
                  statusFilter === st
                    ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF] font-semibold'
                    : 'bg-[#121214] text-[#A8AAB0] border-[#26272B] hover:text-[#FFFFFF]'
                }`}
              >
                {st} ({count})
              </button>
            );
          }
        )}
      </div>

      {/* Articles Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((art) => {
          const st = getNormalizedStatus(art);
          const thumbSrc = resolveAssetUrl(
            art.coverMediaType === 'video'
              ? art.coverVideoPoster || art.image || '/images/bottle_50ml_grand.jpg'
              : art.image || '/images/bottle_50ml_grand.jpg'
          );
          const badgeClass = STATUS_BADGE_MAP[st] || STATUS_BADGE_MAP.draft;

          return (
            <div
              key={art.id}
              className="rounded-2xl bg-[#121214] border border-[#26272B] overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-[16/10] bg-[#0B0B0C] relative overflow-hidden border-b border-[#26272B]">
                <img
                  src={thumbSrc}
                  alt={art.coverImageAlt || art.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded border text-[10px] uppercase tracking-wider ${badgeClass}`}
                >
                  {st}
                </span>
                {art.coverMediaType === 'video' && (
                  <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0B0B0C]/90 border border-[#26272B] text-[10px] uppercase tracking-wider text-[#FFFFFF] inline-flex items-center space-x-1">
                    <Film className="w-3 h-3 text-[#C5A059]" />
                    <span>Video Cover</span>
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                    {art.category} · {art.date}
                  </span>
                  <h4 className="font-cinzel text-base font-semibold text-[#FFFFFF] line-clamp-2">
                    {art.title}
                  </h4>
                  <p className="text-xs text-[#A8AAB0] line-clamp-2">{art.excerpt}</p>
                </div>

                <div className="pt-3 border-t border-[#26272B] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewArticle(art)}
                      className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer transition-colors"
                      title="Preview Article"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditArticle(art)}
                      className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer transition-colors"
                      title="Edit Article"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {st !== 'deleted' ? (
                      <button
                        type="button"
                        onClick={() => handleSoftDelete(art)}
                        className="p-1.5 rounded bg-[#17171A] border border-[#26272B] text-red-400 hover:text-red-300 cursor-pointer"
                        title="Move to Deleted"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : confirmPermanentDeleteId === art.id ? (
                      <div className="inline-flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => handlePermanentDelete(art.id)}
                          className="px-2 py-1 rounded bg-red-900/80 border border-red-500 text-[10px] text-white cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmPermanentDeleteId(null)}
                          className="px-2 py-1 rounded bg-[#17171A] border border-[#26272B] text-[10px] text-[#A8AAB0] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmPermanentDeleteId(art.id)}
                        className="px-2 py-1 rounded bg-red-950/60 border border-red-700/60 text-[10px] text-red-200 hover:bg-red-900/70 cursor-pointer"
                        title="Permanently Delete"
                      >
                        Purge
                      </button>
                    )}
                  </div>

                  {st === 'deleted' ? (
                    <button
                      type="button"
                      onClick={() => changeArticleStatusQuick(art, 'draft')}
                      className="px-3 py-1 rounded text-[11px] uppercase tracking-wider bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 text-[#C5A059]" />
                      <span>Restore Draft</span>
                    </button>
                  ) : st === 'published' ? (
                    <button
                      type="button"
                      onClick={() => changeArticleStatusQuick(art, 'unpublished')}
                      className="px-3 py-1 rounded text-[11px] uppercase tracking-wider cursor-pointer transition-colors border bg-[#17171A] text-[#A8AAB0] border-[#26272B] hover:text-[#FFFFFF]"
                    >
                      Unpublish
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => changeArticleStatusQuick(art, 'published')}
                      className="px-3 py-1 rounded text-[11px] uppercase tracking-wider cursor-pointer transition-colors border bg-[#0B0B0C] border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-semibold"
                    >
                      Publish
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full p-10 rounded-2xl bg-[#121214] border border-[#26272B] text-center space-y-2">
            <BookOpen className="w-8 h-8 text-[#C5A059] mx-auto" />
            <p className="text-sm text-[#A8AAB0]">No articles match this filter.</p>
          </div>
        )}
      </div>

      {/* Article Editor Modal */}
      {editing && (
        <div
          onClick={() => setEditing(null)}
          className="fixed inset-0 z-50 bg-[#0B0B0C]/85 overflow-y-auto p-3 sm:p-6 flex justify-center py-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#121214] border border-[#26272B] rounded-2xl max-w-4xl w-full p-6 space-y-6 shadow-2xl relative my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#26272B] pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#C5A059] block">
                  PERZAURA Journal Composer
                </span>
                <h3 className="font-cinzel text-xl font-semibold text-[#FFFFFF]">
                  {editing.title || 'New Journal Entry'}
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setPreviewArticle(editing)}
                  className="px-3.5 py-2 rounded-lg bg-[#17171A] border border-[#C5A059]/60 hover:border-[#C5A059] text-xs text-[#FFFFFF] inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-[#C5A059]" />
                  <span>Preview Article</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="p-2 rounded-lg bg-[#17171A] border border-[#26272B] text-[#A8AAB0] hover:text-[#FFFFFF] cursor-pointer"
                  aria-label="Close composer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Title & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., How to Choose Between 10 ml, 30 ml, and 50 ml"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                      URL Slug * (/journal/...)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSlugLocked(false);
                        setEditing({
                          ...editing,
                          slug: slugifyArticleTitle(editing.title)
                        });
                      }}
                      className="text-[10px] text-[#C5A059] hover:underline cursor-pointer"
                    >
                      Auto-generate
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setEditing({ ...editing, slug: e.target.value });
                    }}
                    placeholder="auto-generated-from-title"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              </div>

              {/* Metadata Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    value={editing.author}
                    onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Publication Date
                  </label>
                  <input
                    type="text"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                      Reading Time
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          readTime: estimateArticleReadingTime(editing)
                        })
                      }
                      className="text-[10px] text-[#C5A059] hover:underline inline-flex items-center space-x-0.5 cursor-pointer"
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>Auto</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editing.readTime}
                    onChange={(e) => setEditing({ ...editing, readTime: e.target.value })}
                    placeholder="4 min read"
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Category
                  </label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  >
                    {categoryNamesForDropdown.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                    Status
                  </label>
                  <select
                    value={editing.status || 'draft'}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as ArticleStatus })
                    }
                    className="w-full bg-[#0B0B0C] border border-[#C5A059]/60 rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="unpublished">Unpublished</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="deleted">Deleted</option>
                  </select>
                </div>
              </div>

              {editing.status === 'scheduled' && (
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#FFFFFF] mb-1">
                    Scheduled Date &amp; Time Reference
                  </label>
                  <input
                    type="datetime-local"
                    value={(editing.scheduledPublishAt || '').slice(0, 16)}
                    onChange={(e) =>
                      setEditing({ ...editing, scheduledPublishAt: e.target.value })
                    }
                    className="bg-[#0B0B0C] border border-[#C5A059]/60 rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                  <p className="text-[11px] text-[#A8AAB0] mt-1">
                    Note: Scheduled articles stay hidden from the public storefront until explicitly switched to Published.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Short Excerpt (Shown on Journal Cards &amp; Lead)
                </label>
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              {/* Cover Media Config (Image or Video + Poster) */}
              <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                    Cover Media
                  </span>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, coverMediaType: 'image' })}
                      className={`px-3 py-1 rounded text-[10px] uppercase tracking-wider inline-flex items-center space-x-1 cursor-pointer border ${
                        editing.coverMediaType !== 'video'
                          ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF]'
                          : 'bg-[#121214] border-[#26272B] text-[#A8AAB0]'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>Cover Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, coverMediaType: 'video' })}
                      className={`px-3 py-1 rounded text-[10px] uppercase tracking-wider inline-flex items-center space-x-1 cursor-pointer border ${
                        editing.coverMediaType === 'video'
                          ? 'bg-[#0B0B0C] border-[#C5A059] text-[#FFFFFF]'
                          : 'bg-[#121214] border-[#26272B] text-[#A8AAB0]'
                      }`}
                    >
                      <Film className="w-3 h-3" />
                      <span>Cover Video</span>
                    </button>
                  </div>
                </div>

                {editing.coverMediaType !== 'video' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                          Cover Image URL
                        </label>
                        <div className="flex items-center space-x-2">
                          <label className="text-[10px] text-[#C5A059] hover:underline inline-flex items-center space-x-1 cursor-pointer">
                            {uploadingKey === 'cover-img' ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Upload className="w-3 h-3" />
                            )}
                            <span>{uploadingKey === 'cover-img' ? 'Uploading...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleArticleMediaUpload('image', file, 'cover', 'cover-img', (url, storagePath) =>
                                    setEditing({ ...editing, image: url, coverImageStoragePath: storagePath })
                                  );
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={editing.image}
                        onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                        Cover Image Alt Text (Accessibility &amp; SEO)
                      </label>
                      <input
                        type="text"
                        value={editing.coverImageAlt || ''}
                        onChange={(e) => setEditing({ ...editing, coverImageAlt: e.target.value })}
                        className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                            Cover Video URL (MP4 / Supabase Storage)
                          </label>
                          <label className="text-[10px] text-[#C5A059] hover:underline inline-flex items-center space-x-1 cursor-pointer">
                            {uploadingKey === 'cover-vid' ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Upload className="w-3 h-3" />
                            )}
                            <span>{uploadingKey === 'cover-vid' ? 'Uploading...' : 'Upload Video'}</span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleArticleMediaUpload('video', file, 'cover-video', 'cover-vid', (url, storagePath) =>
                                    setEditing({
                                      ...editing,
                                      coverVideoUrl: url,
                                      coverVideoStoragePath: storagePath
                                    })
                                  );
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          value={editing.coverVideoUrl || ''}
                          onChange={(e) => setEditing({ ...editing, coverVideoUrl: e.target.value })}
                          placeholder="https://... or upload MP4/WebM"
                          className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                            Poster Thumbnail Image (Required for Cards)
                          </label>
                          <div className="flex items-center space-x-2">
                            <label className="text-[10px] text-[#C5A059] hover:underline inline-flex items-center space-x-1 cursor-pointer">
                              {uploadingKey === 'cover-poster' ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>{uploadingKey === 'cover-poster' ? 'Uploading...' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleArticleMediaUpload('image', file, 'cover-poster', 'cover-poster', (url, storagePath) =>
                                      setEditing({
                                        ...editing,
                                        coverVideoPoster: url,
                                        image: url,
                                        coverVideoPosterStoragePath: storagePath,
                                        coverImageStoragePath: storagePath
                                      })
                                    );
                                  }
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={editing.coverVideoPoster || editing.image || ''}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              coverVideoPoster: e.target.value,
                              image: e.target.value
                            })
                          }
                          placeholder="/images/bottle_50ml_grand.jpg"
                          className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      value={editing.coverVideoCaption || ''}
                      onChange={(e) => setEditing({ ...editing, coverVideoCaption: e.target.value })}
                      placeholder="Optional caption / description below cover video..."
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Structured Content Blocks */}
              <div className="p-4 rounded-xl bg-[#17171A] border border-[#26272B] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26272B] pb-3">
                  <span className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                    Article Content Blocks ({editing.blocks?.length || 0})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOCK_TYPES.map((bt) => (
                      <button
                        key={bt.type}
                        type="button"
                        onClick={() => addBlock(bt.type)}
                        className="px-2.5 py-1 rounded bg-[#0B0B0C] border border-[#26272B] hover:border-[#C5A059] text-[10px] uppercase tracking-wider text-[#FFFFFF] cursor-pointer transition-colors"
                      >
                        + {bt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {(editing.blocks || []).map((blk, idx) => {
                    const blockKey = blk.id || String(idx);
                    return (
                      <div
                        key={blockKey}
                        className="p-3.5 rounded-lg bg-[#0B0B0C] border border-[#26272B] space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center space-x-2">
                            <span className="uppercase tracking-wider text-[#C5A059] font-semibold">
                              {blk.type} block
                            </span>
                            {blk.type === 'heading' && (
                              <div className="inline-flex rounded border border-[#26272B] overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => updateBlock(idx, { level: 2 })}
                                  className={`px-2 py-0.5 text-[10px] cursor-pointer ${
                                    blk.level !== 3
                                      ? 'bg-[#17171A] text-[#C5A059] font-semibold'
                                      : 'bg-[#0B0B0C] text-[#A8AAB0]'
                                  }`}
                                >
                                  H2
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBlock(idx, { level: 3 })}
                                  className={`px-2 py-0.5 text-[10px] cursor-pointer ${
                                    blk.level === 3
                                      ? 'bg-[#17171A] text-[#C5A059] font-semibold'
                                      : 'bg-[#0B0B0C] text-[#A8AAB0]'
                                  }`}
                                >
                                  H3
                                </button>
                              </div>
                            )}
                            {blk.type === 'list' && (
                              <div className="inline-flex rounded border border-[#26272B] overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => updateBlock(idx, { listStyle: 'unordered' })}
                                  className={`px-2 py-0.5 text-[10px] cursor-pointer ${
                                    blk.listStyle !== 'ordered'
                                      ? 'bg-[#17171A] text-[#C5A059] font-semibold'
                                      : 'bg-[#0B0B0C] text-[#A8AAB0]'
                                  }`}
                                >
                                  Bullet List
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBlock(idx, { listStyle: 'ordered' })}
                                  className={`px-2 py-0.5 text-[10px] cursor-pointer ${
                                    blk.listStyle === 'ordered'
                                      ? 'bg-[#17171A] text-[#C5A059] font-semibold'
                                      : 'bg-[#0B0B0C] text-[#A8AAB0]'
                                  }`}
                                >
                                  Numbered (1, 2)
                                </button>
                              </div>
                            )}
                            {(blk.type === 'paragraph' || blk.type === 'text') && (
                              <div className="inline-flex items-center space-x-1 ml-2">
                                <button
                                  type="button"
                                  onClick={() => applyInlineFormatting(idx, 'bold')}
                                  className="p-1 rounded bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] cursor-pointer"
                                  title="Bold (**text**)"
                                >
                                  <Bold className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyInlineFormatting(idx, 'italic')}
                                  className="p-1 rounded bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] cursor-pointer"
                                  title="Italic (*text*)"
                                >
                                  <Italic className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => applyInlineFormatting(idx, 'link')}
                                  className="p-1 rounded bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] cursor-pointer"
                                  title="Insert Safe Link ([label](url))"
                                >
                                  <Link2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center space-x-1">
                            <button
                              type="button"
                              onClick={() => moveBlock(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                              aria-label="Move block up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveBlock(idx, 1)}
                              disabled={idx === (editing.blocks?.length || 1) - 1}
                              className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                              aria-label="Move block down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBlock(idx)}
                              className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                              aria-label="Remove block"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {(blk.type === 'heading' ||
                          blk.type === 'paragraph' ||
                          blk.type === 'text') && (
                          <textarea
                            ref={(el) => {
                              textareaRefs.current[blockKey] = el;
                            }}
                            rows={blk.type === 'heading' ? 1 : 3}
                            value={blk.content || ''}
                            onChange={(e) => updateBlock(idx, { content: e.target.value })}
                            placeholder={
                              blk.type === 'heading'
                                ? 'Section heading...'
                                : 'Write paragraph text... Use **bold**, *italic*, or [link text](/editions).'
                            }
                            className="w-full bg-[#121214] border border-[#26272B] rounded px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                          />
                        )}

                        {blk.type === 'quote' && (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={blk.content || ''}
                              onChange={(e) => updateBlock(idx, { content: e.target.value })}
                              placeholder="Editorial pull quote..."
                              className="w-full bg-[#121214] border border-[#26272B] rounded px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={blk.citation || ''}
                              onChange={(e) => updateBlock(idx, { citation: e.target.value })}
                              placeholder="Attribution / Citation..."
                              className="w-full bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                            />
                          </div>
                        )}

                        {blk.type === 'list' && (
                          <textarea
                            rows={3}
                            value={(blk.items || []).join('\n')}
                            onChange={(e) =>
                              updateBlock(idx, { items: e.target.value.split('\n') })
                            }
                            placeholder="One list item per line (supports **bold** and *italic*)..."
                            className="w-full bg-[#121214] border border-[#26272B] rounded px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                          />
                        )}

                        {blk.type === 'link' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={blk.linkLabel || ''}
                              onChange={(e) => updateBlock(idx, { linkLabel: e.target.value })}
                              placeholder="Button Label..."
                              className="bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={blk.url || ''}
                              onChange={(e) => updateBlock(idx, { url: e.target.value })}
                              placeholder="/editions or https://..."
                              className="bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                            />
                          </div>
                        )}

                        {blk.type === 'image' && (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={blk.url || ''}
                                onChange={(e) => updateBlock(idx, { url: e.target.value })}
                                placeholder="Image URL or upload..."
                                className="flex-1 min-w-[200px] bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                              />
                              <label className="px-3 py-1.5 rounded bg-[#17171A] border border-[#C5A059]/60 hover:border-[#C5A059] text-[11px] text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer">
                                {uploadingKey === `blk-img-${idx}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5 text-[#C5A059]" />
                                )}
                                <span>{uploadingKey === `blk-img-${idx}` ? 'Uploading...' : 'Upload'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleArticleMediaUpload('image', file, `block-${idx}`, `blk-img-${idx}`, (url, storagePath) =>
                                        updateBlock(idx, { url, storagePath })
                                      );
                                    }
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={blk.alt || ''}
                                onChange={(e) => updateBlock(idx, { alt: e.target.value })}
                                placeholder="Alt text (accessibility)..."
                                className="bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={blk.caption || ''}
                                onChange={(e) => updateBlock(idx, { caption: e.target.value })}
                                placeholder="Editorial caption..."
                                className="bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {blk.type === 'video' && (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={blk.url || ''}
                                onChange={(e) => updateBlock(idx, { url: e.target.value })}
                                placeholder="MP4 / WebM URL or upload to Supabase Storage..."
                                className="flex-1 min-w-[200px] bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                              />
                              <label className="px-3 py-1.5 rounded bg-[#17171A] border border-[#C5A059]/60 hover:border-[#C5A059] text-[11px] text-[#FFFFFF] inline-flex items-center space-x-1 cursor-pointer">
                                {uploadingKey === `blk-vid-${idx}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5 text-[#C5A059]" />
                                )}
                                <span>{uploadingKey === `blk-vid-${idx}` ? 'Uploading...' : 'Upload Video'}</span>
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm,video/quicktime"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleArticleMediaUpload('video', file, `block-${idx}`, `blk-vid-${idx}`, (url, storagePath) =>
                                        updateBlock(idx, { url, storagePath })
                                      );
                                    }
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div className="flex items-center space-x-1.5">
                                <input
                                  type="text"
                                  value={blk.posterImage || ''}
                                  onChange={(e) =>
                                    updateBlock(idx, { posterImage: e.target.value })
                                  }
                                  placeholder="Poster image URL..."
                                  className="flex-1 bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                                />
                                <label className="px-2.5 py-1.5 rounded bg-[#17171A] border border-[#26272B] hover:border-[#C5A059] text-[10px] text-[#FFFFFF] cursor-pointer">
                                  {uploadingKey === `blk-poster-${idx}` ? '...' : 'Poster'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleArticleMediaUpload('image', file, `block-${idx}-poster`, `blk-poster-${idx}`, (url, storagePath) =>
                                          updateBlock(idx, { posterImage: url, posterStoragePath: storagePath })
                                        );
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              </div>
                              <input
                                type="text"
                                value={blk.caption || ''}
                                onChange={(e) => updateBlock(idx, { caption: e.target.value })}
                                placeholder="Caption / description..."
                                className="bg-[#121214] border border-[#26272B] rounded px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tags, SEO & Related Fragrances */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                      Tags (Comma separated)
                    </label>
                    <input
                      type="text"
                      value={(editing.tags || []).join(', ')}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          tags: e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean)
                        })
                      }
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      value={editing.seoTitle || ''}
                      onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                      SEO Meta Description
                    </label>
                    <textarea
                      rows={2}
                      value={editing.seoDescription || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, seoDescription: e.target.value })
                      }
                      className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                    Optional Linked Z10–Z19 Fragrances (Leave empty if editorial-only)
                  </label>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-lg bg-[#0B0B0C] border border-[#26272B]">
                    {fragrances.map((f) => {
                      const checked = (editing.relatedFragranceIds || []).includes(f.id);
                      return (
                        <label
                          key={f.id}
                          className="flex items-center space-x-2 text-xs text-[#FFFFFF] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const prev = editing.relatedFragranceIds || [];
                              setEditing({
                                ...editing,
                                relatedFragranceIds: e.target.checked
                                  ? [...prev, f.id]
                                  : prev.filter((id) => id !== f.id)
                              });
                            }}
                            className="accent-[#C5A059] w-4 h-4"
                          />
                          <div className="min-w-0 leading-tight">
                            <span className="font-cinzel text-sm text-[#C5A059] font-semibold block">
                              Edition {f.editionNumber}
                            </span>
                            <span className="text-[11px] text-[#A8AAB0] truncate block">
                              Inspired by {f.name}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#26272B]">
              <button
                type="button"
                onClick={() => saveArticle('draft')}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-[#17171A] border border-[#26272B] text-xs uppercase tracking-wider text-[#FFFFFF] hover:border-[#C5A059] cursor-pointer transition-colors"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => saveArticle()}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.16em] inline-flex items-center space-x-2 cursor-pointer transition-colors"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCheck className="w-4 h-4 text-[#C5A059]" />
                )}
                <span>
                  {saving
                    ? 'Saving...'
                    : editing.status === 'published'
                      ? 'Save & Publish'
                      : `Save (${editing.status || 'draft'})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      <ArticleDetailModal
        article={previewArticle}
        onClose={() => setPreviewArticle(null)}
        allFragrances={fragrances}
        onSelectFragrance={() => setPreviewArticle(null)}
        onAddToCart={() => {}}
        isAdminPreview={true}
      />
    </div>
  );
};
