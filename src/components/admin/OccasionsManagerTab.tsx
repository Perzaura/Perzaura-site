import React, { useState } from 'react';
import { Fragrance, OccasionCategory } from '../../types';
import {
  saveOccasionToSupabase,
  deleteOccasionFromSupabase
} from '../../services/supabaseService';
import { Plus, Trash2, ArrowUp, ArrowDown, CheckCheck, Loader2, Compass } from 'lucide-react';

interface OccasionsManagerTabProps {
  occasions: OccasionCategory[];
  fragrances: Fragrance[];
  isCloudAdmin: boolean;
  onUpdateOccasionsLocal: (next: OccasionCategory[]) => void;
}

export const OccasionsManagerTab: React.FC<OccasionsManagerTabProps> = ({
  occasions,
  fragrances,
  isCloudAdmin,
  onUpdateOccasionsLocal
}) => {
  const [selectedId, setSelectedId] = useState<string>(occasions[0]?.id || 'daytime');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const sorted = [...occasions].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const current = sorted.find((o) => o.id === selectedId) || sorted[0];

  const [draft, setDraft] = useState<OccasionCategory | null>(current || null);

  React.useEffect(() => {
    const found = sorted.find((o) => o.id === selectedId) || sorted[0] || null;
    setDraft(found ? { ...found, productIds: [...(found.productIds || [])] } : null);
  }, [selectedId, occasions.length]);

  const handleCreateNew = () => {
    const uid = `occ-${Date.now().toString().slice(-4)}`;
    const fresh: OccasionCategory = {
      id: uid,
      slug: uid,
      title: 'New Occasion',
      subtitle: 'Curated wear-time pairing',
      description: '',
      productIds: [],
      displayOrder: sorted.length + 1,
      isActive: true
    };
    const next = [...occasions, fresh];
    onUpdateOccasionsLocal(next);
    setSelectedId(uid);
    setDraft(fresh);
  };

  const toggleProduct = (pid: string) => {
    if (!draft) return;
    const exists = draft.productIds.includes(pid);
    const nextIds = exists
      ? draft.productIds.filter((id) => id !== pid)
      : [...draft.productIds, pid];
    setDraft({ ...draft, productIds: nextIds });
  };

  const moveAssignedProduct = (index: number, dir: -1 | 1) => {
    if (!draft) return;
    const target = index + dir;
    if (target < 0 || target >= draft.productIds.length) return;
    const copy = [...draft.productIds];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setDraft({ ...draft, productIds: copy });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFeedback(null);

    const next = occasions.some((o) => o.id === draft.id)
      ? occasions.map((o) => (o.id === draft.id ? draft : o))
      : [...occasions, draft];
    onUpdateOccasionsLocal(next);

    if (!isCloudAdmin) {
      setSaving(false);
      setFeedback({
        type: 'success',
        text: 'Updated locally. Sign in with an authorized Admin account to publish to Supabase.'
      });
      return;
    }

    try {
      await saveOccasionToSupabase(draft);
      setFeedback({
        type: 'success',
        text: `"${draft.title}" published live to Supabase.`
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save occasion.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = occasions.filter((o) => o.id !== id);
    onUpdateOccasionsLocal(next);
    if (next[0]) setSelectedId(next[0].id);

    if (isCloudAdmin) {
      try {
        await deleteOccasionFromSupabase(id);
        setFeedback({ type: 'success', text: 'Occasion category deleted from Supabase.' });
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to delete occasion.'
        });
      }
    }
  };

  return (
    <div className="space-y-6 text-left text-[#F8F8F7]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26272B] pb-4">
        <div>
          <h3 className="font-cinzel text-lg font-semibold text-[#FFFFFF]">
            Shop by Occasion Categories
          </h3>
          <p className="text-xs text-[#A8AAB0]">
            Manage occasion tabs, editorial descriptions, active toggles, and ordered Z10–Z19 product pairings.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="px-4 py-2 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center space-x-2 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4 text-[#C5A059]" />
          <span>Add Occasion</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs ${
            feedback.type === 'success'
              ? 'bg-[#121214] border-[#C5A059] text-[#FFFFFF]'
              : 'bg-red-950/40 border-red-700/50 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5">
          {sorted.map((occ) => {
            const isSelected = occ.id === draft?.id;
            return (
              <div
                key={occ.id}
                onClick={() => setSelectedId(occ.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#17171A] border-[#C5A059]'
                    : 'bg-[#121214] border-[#26272B] hover:border-[#C5A059]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                    {occ.title}
                  </span>
                  <span
                    className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${
                      occ.isActive
                        ? 'bg-[#0B0B0C] text-[#FFFFFF] border border-[#C5A059]/50'
                        : 'bg-[#0B0B0C] text-[#A8AAB0] border border-[#26272B]'
                    }`}
                  >
                    {occ.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="text-[11px] text-[#A8AAB0] mt-1">
                  Order #{occ.displayOrder} · {occ.productIds?.length || 0} scents assigned
                </p>
              </div>
            );
          })}
        </div>

        {/* Right Editor */}
        {draft && (
          <form
            onSubmit={handleSave}
            className="lg:col-span-8 p-6 rounded-2xl bg-[#121214] border border-[#26272B] space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#26272B] pb-3">
              <div className="flex items-center space-x-2">
                <Compass className="w-4 h-4 text-[#C5A059]" />
                <span className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                  Edit Occasion Settings
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(draft.id)}
                className="text-xs text-red-400 hover:text-red-300 inline-flex items-center space-x-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Occasion Title
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.displayOrder}
                  onChange={(e) => setDraft({ ...draft, displayOrder: Number(e.target.value) })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Subtitle (Shown on Homepage Tab)
                </label>
                <input
                  type="text"
                  value={draft.subtitle || ''}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Editorial Description
              </label>
              <textarea
                rows={2}
                value={draft.description || ''}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <label className="flex items-center space-x-2 text-xs text-[#FFFFFF] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                className="accent-[#C5A059] w-4 h-4"
              />
              <span>Show this Occasion Category on Public Storefront</span>
            </label>

            {/* Assigned Ordered Products */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#26272B]">
              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-[#FFFFFF] font-semibold block">
                  Assign Z10–Z19 Fragrances
                </span>
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {fragrances.map((f) => {
                    const checked = draft.productIds.includes(f.id);
                    return (
                      <label
                        key={f.id}
                        className="flex items-center space-x-2.5 p-2 rounded-lg bg-[#0B0B0C] border border-[#26272B] text-xs cursor-pointer hover:border-[#C5A059]/60"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProduct(f.id)}
                          className="accent-[#C5A059] w-4 h-4"
                        />
                        <div className="flex-1 min-w-0 leading-tight">
                          <span className="font-cinzel text-sm font-semibold text-[#C5A059] block">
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

              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-[#FFFFFF] font-semibold block">
                  Ordered Display Sequence ({draft.productIds.length})
                </span>
                <div className="max-h-60 overflow-y-auto space-y-1.5">
                  {draft.productIds.map((pid, idx) => {
                    const prod = fragrances.find((f) => f.id === pid);
                    if (!prod) return null;
                    return (
                      <div
                        key={pid}
                        className="flex items-center justify-between p-2 rounded-lg bg-[#17171A] border border-[#26272B] text-xs"
                      >
                        <div className="truncate flex-1 pr-2 leading-tight">
                          <span className="font-cinzel text-sm text-[#C5A059] font-semibold block">
                            #{idx + 1} · Edition {prod.editionNumber}
                          </span>
                          <span className="text-[11px] text-[#A8AAB0]">
                            Inspired by {prod.name}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveAssignedProduct(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveAssignedProduct(idx, 1)}
                            disabled={idx === draft.productIds.length - 1}
                            className="p-1 text-[#A8AAB0] hover:text-[#FFFFFF] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {draft.productIds.length === 0 && (
                    <p className="text-xs text-[#A8AAB0] italic">
                      Select fragrances on the left to assign them here.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#26272B]">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#C5A059] hover:bg-[#17171A] text-[#FFFFFF] font-sans-clean font-semibold text-xs uppercase tracking-[0.16em] inline-flex items-center space-x-2 cursor-pointer transition-colors"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCheck className="w-4 h-4 text-[#C5A059]" />
                )}
                <span>{saving ? 'Saving...' : 'Save Occasion Category'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
