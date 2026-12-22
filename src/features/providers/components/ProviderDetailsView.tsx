import React from 'react';
import { motion } from 'framer-motion';
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Ban,
  CheckCircle2,
  ArrowLeft,
  FileCheck,
  Award,
  Briefcase,
  TrendingUp,
  History,
  ArrowRight,
  User as UserIcon,
  Bot,
  AlertTriangle,
  Pencil,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  getEffectiveProviderLevel,
  isProviderKycApproved,
  type LevelHistoryEntry,
  type Provider,
} from '../providers.types';
import {
  ProviderStatusBadge,
  ProviderKycStatusBadge,
  ProviderLevelBadge,
} from './ProviderStatus';
import { WorkmanshipCasesSection } from './WorkmanshipCasesSection';
import { formatDateTime as formatDate } from '../../../utils/formatters';
import { useTranslation, type TranslationKey } from '../../../i18n';

interface ProviderDetailsViewProps {
  provider: Provider;
  onOpenSuspendModal: (provider: Provider) => void;
  onOpenReactivateModal: (provider: Provider) => void;
  onOpenKycModal?: (provider: Provider) => void;
  onOpenChangeLevelModal?: (provider: Provider) => void;
  onOpenClassificationModal?: (provider: Provider) => void;
  hideBackButton?: boolean;
}

const LEVEL_REASON_DISPLAY: Record<string, { labelKey: TranslationKey; dotClass: string }> = {
  kyc_approval: {
    labelKey: 'providers.details.reasons.kyc_approval',
    dotClass: 'bg-sky-500 ring-sky-500/20',
  },
  promotion: {
    labelKey: 'providers.details.reasons.promotion',
    dotClass: 'bg-[#38B449] ring-[#38B449]/20',
  },
  demotion: {
    labelKey: 'providers.details.reasons.demotion',
    dotClass: 'bg-rose-500 ring-rose-500/20',
  },
  backfill: {
    labelKey: 'providers.details.reasons.backfill',
    dotClass: 'bg-slate-400 ring-slate-400/20',
  },
};

function getLevelReasonMeta(
  reason: LevelHistoryEntry['reason'],
  t: (key: TranslationKey) => string
) {
  const known = LEVEL_REASON_DISPLAY[reason];
  if (known) {
    return { label: t(known.labelKey), dotClass: known.dotClass };
  }
  return {
    label: reason || t('providers.details.reasons.updated'),
    dotClass: 'bg-indigo-500 ring-indigo-500/20',
  };
}

/**
 * Detailed provider profile view shared between `/providers/:id` and `UserDetailsDrawer`.
 * Shows contact/account metadata, classification, professional bio/skills, service areas, level history, and admin actions.
 */
export const ProviderDetailsView: React.FC<ProviderDetailsViewProps> = ({
  provider,
  onOpenSuspendModal,
  onOpenReactivateModal,
  onOpenKycModal,
  onOpenChangeLevelModal,
  onOpenClassificationModal,
  hideBackButton = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const normalizedStatus = (provider.status || '').toString().toUpperCase();
  const isApproved = normalizedStatus === 'ACTIVE';
  const isSuspended = normalizedStatus === 'SUSPENDED';
  const kycApproved = isProviderKycApproved(provider);
  const effectiveLevel = getEffectiveProviderLevel(provider);
  const levelHistory = provider.level_history || [];

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    provider.full_name || 'Provider'
  )}&background=38B449&color=fff`;

  /** Normalizes backend experience slugs (e.g., `"y1_3"`, `"y10_plus"`) into readable labels. */
  const formatYearsExperience = (val?: string | null): string => {
    if (!val) return '—';
    let str = val.trim();

    if (str.startsWith('y')) {
      str = str.substring(1);
    }

    if (str.includes('10_plus') || str.includes('10plus')) {
      return t('providers.details.yearsTenPlus');
    }

    str = str.replace(/_/g, '-');

    if (str.toLowerCase().includes('year')) {
      return str;
    }

    return t('providers.details.yearsValue', { value: str });
  };

  const profile = provider.provider;
  const skills = profile?.skills || [];
  const serviceAreas = provider.service_areas || [];

  return (
    <div className="space-y-3 max-w-4xl mx-auto relative">
      {/* Optional Back Button */}
      {!hideBackButton && (
        <button
          onClick={() => navigate('/providers')}
          className="inline-flex items-center text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
          {t('providers.details.backToList')}
        </button>
      )}

      {/* Main Profile Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 transition-colors">
        <div className="flex items-center space-x-4 min-w-0 flex-1 w-full">
          <img
            src={provider.avatar_url || fallbackAvatar}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
            }}
            alt={`${provider.full_name || t('providers.details.providerFallback')}`}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-2 ring-emerald-500/20 shadow-md shrink-0"
          />
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {provider.full_name || t('providers.details.providerFallback')}
              </h1>
              <ProviderStatusBadge status={provider.status} />
              <ProviderKycStatusBadge kycStatus={profile?.kyc_status ?? provider.kyc_status} />
              {effectiveLevel && <ProviderLevelBadge level={effectiveLevel} />}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 font-normal break-all">{provider.email || '—'}</p>

          
          </div>
        </div>

        {/* Action Buttons (Arranged Vertically) */}
        <div className="w-full sm:w-auto flex flex-col items-stretch sm:items-end gap-2 shrink-0">
          {onOpenChangeLevelModal && kycApproved && (
            <button
              type="button"
              onClick={() => onOpenChangeLevelModal(provider)}
              className="w-full sm:min-w-[155px] px-4 py-2.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-semibold text-xs rounded-xl border border-indigo-200 dark:border-indigo-800/40 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{t('providers.actions.changeLevel')}</span>
            </button>
          )}

          {onOpenClassificationModal && kycApproved && (
            <button
              type="button"
              onClick={() => onOpenClassificationModal(provider)}
              className="w-full sm:min-w-[155px] px-4 py-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span>{t('providers.actions.editClassification')}</span>
            </button>
          )}

          {onOpenKycModal && (
            <button
              type="button"
              onClick={() => onOpenKycModal(provider)}
              className="w-full sm:min-w-[155px] px-4 py-2.5 bg-[#EAF7EC] dark:bg-emerald-950/40 hover:bg-[#d8f3dc] dark:hover:bg-emerald-900/50 text-[#38B449] dark:text-emerald-400 font-semibold text-xs rounded-xl border border-[#38B449]/30 dark:border-emerald-800/40 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <FileCheck className="w-4 h-4 text-[#38B449] dark:text-emerald-400 shrink-0" />
              <span>{t('providers.details.checkKyc')}</span>
            </button>
          )}

          {isApproved ? (
            <button
              type="button"
              onClick={() => onOpenSuspendModal(provider)}
              className="w-full sm:min-w-[155px] px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-400 font-semibold text-xs rounded-xl border border-rose-200 dark:border-rose-800/50 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <Ban className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{t('providers.actions.suspend')}</span>
            </button>
          ) : isSuspended ? (
            <button
              type="button"
              onClick={() => onOpenReactivateModal(provider)}
              className="w-full sm:min-w-[155px] px-4 py-2.5 bg-[#EAF7EC] dark:bg-emerald-950/40 hover:bg-[#d8f3dc] dark:hover:bg-emerald-900/50 text-[#38B449] dark:text-emerald-400 font-semibold text-xs rounded-xl border border-[#38B449]/20 dark:border-emerald-800/40 transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 text-[#38B449] dark:text-emerald-400 shrink-0" />
              <span>{t('providers.actions.reactivate')}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Grid: Contact Info & Account Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Information */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {t('providers.details.contactInfo')}
          </h3>

          <div className="space-y-4 text-xs">
            <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.emailAddress')}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white break-all">{provider.email || '—'}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.phoneNumber')}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white font-mono break-all">{provider.phone || '—'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Account Information */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {t('providers.details.accountInfo')}
          </h3>

          <div className="space-y-4 text-xs">
            <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.createdAt')}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white">{formatDate(provider.created_at)}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-slate-700 dark:text-slate-300">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.certificationStatus')}
                </p>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 mt-0.5">
                  {profile?.certification_status || t('providers.details.uncertified')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trade Classification & Verified Years Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center space-x-2">
            <Briefcase className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <span>{t('providers.details.classificationTitle')}</span>
          </h3>

          {!provider.classification?.approved_category && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{t('providers.details.notReclassified')}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              {t('providers.details.approvedTrade')}
            </p>
            {provider.classification?.approved_category ? (
              <p className="font-semibold text-slate-900 dark:text-white mt-1">
                {provider.classification.approved_category.name}
              </p>
            ) : (
              <p className="text-amber-700 dark:text-amber-400 font-medium mt-1">
                {t('providers.details.notReclassifiedHint')}
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              {t('providers.details.yearsInTrade')}
            </p>
            {provider.classification?.years_in_trade !== null &&
            provider.classification?.years_in_trade !== undefined ? (
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {provider.classification.years_in_trade}{' '}
                  {provider.classification.years_in_trade === 1
                    ? t('providers.details.yearSingle')
                    : t('providers.details.yearPlural')}
                </span>
                {provider.classification.years_confirmed_at && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {t('providers.details.confirmedOn', {
                      date: formatDate(provider.classification.years_confirmed_at),
                    })}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-slate-400 dark:text-slate-500 italic mt-1">—</p>
            )}
          </div>
        </div>
      </div>

      {/* Professional Profile Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5 transition-colors">
        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center space-x-2">
          <Briefcase className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          <span>{t('providers.details.professionalProfile')}</span>
        </h3>

        {!profile ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic">
            {t('providers.details.profileUnavailable')}
          </p>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Bio */}
            <div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mb-1">
                {t('providers.details.bioOverview')}
              </p>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                {profile.bio || t('providers.details.noBio')}
              </p>
            </div>

            {/* Experience & Regular Clients Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.yearsExperience')}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {formatYearsExperience(profile.years_experience)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('providers.details.regularClients')}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {profile.regular_clients || '—'}
                </p>
              </div>
            </div>

            {/* Skills */}
            <div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mb-1.5">
                {t('providers.details.skillsSpecialties')}
              </p>
              {skills.length === 0 ? (
                <p className="text-slate-400 dark:text-slate-500 italic">
                  {t('providers.details.noSkills')}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="px-2.5 py-1 rounded-lg bg-[#EAF7EC] dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 border border-[#38B449]/20 dark:border-emerald-800/40 font-medium text-xs"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Service Areas Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          <span>{t('providers.details.serviceAreas')}</span>
        </h3>

        {serviceAreas.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
            {t('providers.details.noServiceAreas')}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {serviceAreas.map((area, index) => (
              <div
                key={area.id || `${area.label || area.type || 'area'}-${index}`}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white capitalize">
                    📍 {area.label || area.type || t('providers.details.serviceAreaFallback')}
                  </span>
                  {area.type && (
                    <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 tracking-wider">
                      {area.type}
                    </span>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-xs font-medium leading-relaxed">
                  {area.address || '—'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Level History Timeline Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center space-x-2">
            <History className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <span>{t('providers.details.levelHistoryTitle')}</span>
          </h3>
          {effectiveLevel && <ProviderLevelBadge level={effectiveLevel} />}
        </div>

        {levelHistory.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
            {t('providers.details.noLevelHistory')}
          </p>
        ) : (
          <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
            {levelHistory.map((entry, idx) => {
              const reasonMeta = getLevelReasonMeta(entry.reason, t);
              const adminDisplay = entry.admin?.full_name || t('common.system');

              return (
                <motion.div
                  key={`${entry.created_at}-${idx}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2) }}
                  className="relative p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
                >
                  {/* Timeline Dot */}
                  <span
                    className={`absolute -left-[18px] top-4 w-3 h-3 rounded-full ring-4 ${reasonMeta.dotClass}`}
                    aria-hidden="true"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Transition badges: from -> to */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.from_level ? (
                        <ProviderLevelBadge level={entry.from_level} />
                      ) : (
                        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 px-1">
                          —
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <ProviderLevelBadge level={entry.to_level} />
                    </div>

                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      {formatDate(entry.created_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {reasonMeta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {entry.admin ? (
                        <UserIcon className="w-3 h-3 text-slate-400" />
                      ) : (
                        <Bot className="w-3 h-3 text-slate-400" />
                      )}
                      <span>{adminDisplay}</span>
                    </span>
                  </div>

                  {entry.note && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60 rounded-lg px-3 py-2 leading-relaxed">
                      {entry.note}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Poor-Workmanship Cases History & Actions */}
      <WorkmanshipCasesSection providerId={provider.id} kycApproved={kycApproved} />
    </div>
  );
};
