import React, { useState, useEffect } from 'react';
import { StoreSettings } from '../../types';
import { saveStoreSettingsToSupabase } from '../../services/supabaseService';
import { uploadStoreMedia } from '../../services/supabaseStorageService';
import { CheckCheck, Loader2, Upload } from 'lucide-react';

interface StoreSettingsTabProps {
  storeSettings: StoreSettings;
  isCloudAdmin: boolean;
  onUpdateStoreSettingsLocal: (next: StoreSettings) => void;
  sectionFocus?: 'all' | 'homepage' | 'about' | 'settings';
}

export const StoreSettingsTab: React.FC<StoreSettingsTabProps> = ({
  storeSettings,
  isCloudAdmin,
  onUpdateStoreSettingsLocal,
  sectionFocus = 'all'
}) => {
  const [draft, setDraft] = useState<StoreSettings>(storeSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraft(storeSettings);
  }, [storeSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    onUpdateStoreSettingsLocal(draft);

    if (!isCloudAdmin) {
      setSaving(false);
      setFeedback({
        type: 'success',
        text: 'Saved locally. Sign in with an authorized Admin account to sync store_settings to Supabase.'
      });
      return;
    }

    try {
      await saveStoreSettingsToSupabase(draft);
      setFeedback({
        type: 'success',
        text: 'All boutique settings published live to Supabase.'
      });
    } catch (err) {
      console.error('[StoreSettingsTab] Failed to publish store_settings:', err);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to publish store settings.'
      });
    } finally {
      setSaving(false);
    }
  };

  const showGeneral = sectionFocus === 'all' || sectionFocus === 'settings';
  const showHomepage = sectionFocus === 'all' || sectionFocus === 'homepage';
  const showAbout = sectionFocus === 'all' || sectionFocus === 'about';

  return (
    <form onSubmit={handleSave} className="space-y-6 text-left text-[#F8F8F7]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26272B] pb-4">
        <div>
          <h3 className="font-cinzel text-lg font-semibold text-[#FFFFFF]">
            {sectionFocus === 'homepage'
              ? 'Homepage Hero & Brand Promise'
              : sectionFocus === 'about'
                ? 'About Page Story & 3 Pillars'
                : 'Global Boutique Settings & Copy'}
          </h3>
          <p className="text-xs text-[#A8AAB0]">
            Every frontend policy, delivery rate, COD threshold (Rs. 2,500), WhatsApp concierge line, and editorial copy block is synchronized here.
          </p>
        </div>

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
          <span>{saving ? 'Publishing...' : 'Publish Changes'}</span>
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

      {showGeneral && (
        <>
          {/* WhatsApp & Delivery Zones */}
          <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4">
            <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
              WhatsApp Concierge, Delivery Fees &amp; COD Threshold
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  WhatsApp E.164 Number
                </label>
                <input
                  type="text"
                  value={draft.whatsappNumber}
                  onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Display Phone
                </label>
                <input
                  type="text"
                  value={draft.whatsappDisplay}
                  onChange={(e) => setDraft({ ...draft, whatsappDisplay: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Care Hours Label
                </label>
                <input
                  type="text"
                  value={draft.careHoursLabel}
                  onChange={(e) => setDraft({ ...draft, careHoursLabel: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Response SLA
                </label>
                <input
                  type="text"
                  value={draft.responseSlaLabel}
                  onChange={(e) => setDraft({ ...draft, responseSlaLabel: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#26272B]">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Colombo 1–15 Fee (LKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.colomboFeeLKR}
                  onChange={(e) =>
                    setDraft({ ...draft, colomboFeeLKR: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Colombo 1–15 Timeline
                </label>
                <input
                  type="text"
                  value={draft.colomboTimeline}
                  onChange={(e) => setDraft({ ...draft, colomboTimeline: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Colombo Suburbs Fee (LKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.colomboSuburbsFeeLKR ?? 425}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      colomboSuburbsFeeLKR: Math.max(0, Number(e.target.value))
                    })
                  }
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Colombo Suburbs Timeline
                </label>
                <input
                  type="text"
                  value={draft.colomboSuburbsTimeline ?? draft.colomboTimeline}
                  onChange={(e) =>
                    setDraft({ ...draft, colomboSuburbsTimeline: e.target.value })
                  }
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Outstation Fee (LKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.islandwideFeeLKR}
                  onChange={(e) =>
                    setDraft({ ...draft, islandwideFeeLKR: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] tabular-nums focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                  Outstation Timeline
                </label>
                <input
                  type="text"
                  value={draft.islandwideTimeline}
                  onChange={(e) => setDraft({ ...draft, islandwideTimeline: e.target.value })}
                  className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#FFFFFF] mb-1">
                  COD Max Subtotal (LKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.codMaxSubtotalLKR}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      codMaxSubtotalLKR: Math.max(0, Number(e.target.value))
                    })
                  }
                  className="w-full bg-[#0B0B0C] border border-[#C5A059]/60 rounded-lg px-3 py-2 text-xs text-[#FFFFFF] font-semibold tabular-nums focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center space-x-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.codEnabled}
                  onChange={(e) => setDraft({ ...draft, codEnabled: e.target.checked })}
                  className="accent-[#C5A059] w-4 h-4"
                />
                <span>Cash on Delivery Enabled (up to Rs. {draft.codMaxSubtotalLKR})</span>
              </label>

              <label className="flex items-center space-x-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.bankTransferEnabled}
                  onChange={(e) => setDraft({ ...draft, bankTransferEnabled: e.target.checked })}
                  className="accent-[#C5A059] w-4 h-4"
                />
                <span>Bank Transfer Enabled</span>
              </label>

              <label className="flex items-center space-x-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.conciergeVisible}
                  onChange={(e) => setDraft({ ...draft, conciergeVisible: e.target.checked })}
                  className="accent-[#C5A059] w-4 h-4"
                />
                <span>Show Aura Concierge Assistant on Storefront</span>
              </label>
            </div>
          </div>

          {/* Exchange Policy & Footer Copy */}
          <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4">
            <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
              Exchange Policy &amp; Footer Description
            </h4>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Homepage Policy Summary
              </label>
              <textarea
                rows={2}
                value={draft.exchangePolicySummary}
                onChange={(e) => setDraft({ ...draft, exchangePolicySummary: e.target.value })}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Order Information Full Exchange Policy
              </label>
              <textarea
                rows={3}
                value={draft.exchangePolicyFull}
                onChange={(e) => setDraft({ ...draft, exchangePolicyFull: e.target.value })}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Footer Description
              </label>
              <input
                type="text"
                value={draft.footerDescription}
                onChange={(e) => setDraft({ ...draft, footerDescription: e.target.value })}
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>
        </>
      )}

      {showHomepage && (
        <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4">
          <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
            Homepage Hero &amp; Brand Promise Copy
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Hero Title
              </label>
              <input
                type="text"
                value={draft.homepageConfig.heroTitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homepageConfig: { ...draft.homepageConfig, heroTitle: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Hero Tagline
              </label>
              <input
                type="text"
                value={draft.homepageConfig.heroTagline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homepageConfig: { ...draft.homepageConfig, heroTagline: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={draft.homepageConfig.heroSubtitle}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  homepageConfig: { ...draft.homepageConfig, heroSubtitle: e.target.value }
                })
              }
              className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] uppercase tracking-wider text-[#A8AAB0]">
                Hero Image URL
              </label>
              <label className="text-[10px] text-[#C5A059] hover:underline inline-flex items-center space-x-1 cursor-pointer">
                {uploadingHero ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{uploadingHero ? 'Uploading...' : 'Upload to Storage'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingHero(true);
                    setFeedback(null);
                    try {
                      const asset = await uploadStoreMedia(file, 'hero');
                      const nextHomepage = {
                        ...draft.homepageConfig,
                        heroImage: asset.downloadUrl,
                        heroImageStoragePath: asset.storagePath
                      };
                      const nextDraft: StoreSettings = {
                        ...draft,
                        homepageConfig: nextHomepage
                      };
                      setDraft(nextDraft);
                      onUpdateStoreSettingsLocal(nextDraft);
                      if (isCloudAdmin) {
                        await saveStoreSettingsToSupabase(nextDraft);
                        setFeedback({
                          type: 'success',
                          text: 'Homepage Hero image uploaded to Supabase Storage and saved to store_settings.'
                        });
                      }
                    } catch (err) {
                      console.error('[StoreSettingsTab] Hero upload error:', err);
                      setFeedback({
                        type: 'error',
                        text: err instanceof Error ? err.message : 'Failed to upload hero image.'
                      });
                    } finally {
                      setUploadingHero(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
            <input
              type="text"
              value={draft.homepageConfig.heroImage}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  homepageConfig: { ...draft.homepageConfig, heroImage: e.target.value }
                })
              }
              className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Brand Promise Lead
              </label>
              <input
                type="text"
                value={draft.homepageConfig.brandStatementLead}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homepageConfig: {
                      ...draft.homepageConfig,
                      brandStatementLead: e.target.value
                    }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Brand Promise Body
              </label>
              <textarea
                rows={2}
                value={draft.homepageConfig.brandStatementBody}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homepageConfig: {
                      ...draft.homepageConfig,
                      brandStatementBody: e.target.value
                    }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {showAbout && (
        <div className="p-5 rounded-2xl bg-[#121214] border border-[#26272B] space-y-4">
          <h4 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
            About Page Story &amp; Three Pillars
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Badge Text
              </label>
              <input
                type="text"
                value={draft.aboutConfig.badgeText}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutConfig: { ...draft.aboutConfig, badgeText: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Hero Heading
              </label>
              <input
                type="text"
                value={draft.aboutConfig.heroHeading}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutConfig: { ...draft.aboutConfig, heroHeading: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={draft.aboutConfig.tagline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutConfig: { ...draft.aboutConfig, tagline: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Story Paragraph 1
              </label>
              <textarea
                rows={3}
                value={draft.aboutConfig.storyParagraph1}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutConfig: { ...draft.aboutConfig, storyParagraph1: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#A8AAB0] mb-1">
                Story Paragraph 2
              </label>
              <textarea
                rows={3}
                value={draft.aboutConfig.storyParagraph2}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aboutConfig: { ...draft.aboutConfig, storyParagraph2: e.target.value }
                  })
                }
                className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#26272B]">
            {[1, 2, 3].map((num) => {
              const titleKey = `principle${num}Title` as keyof typeof draft.aboutConfig;
              const descKey = `principle${num}Desc` as keyof typeof draft.aboutConfig;
              return (
                <div key={num} className="space-y-2">
                  <label className="block text-[10px] uppercase tracking-wider text-[#C5A059]">
                    Pillar 0{num}
                  </label>
                  <input
                    type="text"
                    value={draft.aboutConfig[titleKey]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        aboutConfig: { ...draft.aboutConfig, [titleKey]: e.target.value }
                      })
                    }
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={draft.aboutConfig[descKey]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        aboutConfig: { ...draft.aboutConfig, [descKey]: e.target.value }
                      })
                    }
                    className="w-full bg-[#0B0B0C] border border-[#26272B] rounded-lg px-3 py-1.5 text-xs text-[#FFFFFF] focus:border-[#C5A059] focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
};
