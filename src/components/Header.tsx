import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Menu,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { AdminProfileDropdown } from './AdminProfileDropdown';
import { useLanguageStore } from '../store/useLanguageStore';
import { useLevelProposalsSummaryQuery } from '../features/providers/hooks/useProviders';
import { formatDateTime } from '../utils/formatters';
import { useTranslation, type TranslationKey } from '../i18n';
import type { ProposalDirection } from '../features/providers/providers.types';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
}

interface PageMetaKeys {
  titleKey: TranslationKey;
  descriptionKey?: TranslationKey;
}

/** Exact-match route metadata keys for top header titles and subtitles. */
const EXACT_PAGE_MAP: Record<string, PageMetaKeys> = {
  '/dashboard': {
    titleKey: 'header.pages.dashboard.title',
    descriptionKey: 'header.pages.dashboard.description',
  },
  '/customers': {
    titleKey: 'header.pages.customers.title',
    descriptionKey: 'header.pages.customers.description',
  },
  '/providers': {
    titleKey: 'header.pages.providers.title',
    descriptionKey: 'header.pages.providers.description',
  },
  '/providers/level-proposals': {
    titleKey: 'header.pages.levelProposals.title',
    descriptionKey: 'header.pages.levelProposals.description',
  },
  '/catalogue': {
    titleKey: 'header.pages.catalogue.title',
    descriptionKey: 'header.pages.catalogue.description',
  },
  '/settings': {
    titleKey: 'header.pages.settings.title',
    descriptionKey: 'header.pages.settings.description',
  },
  '/analytics': {
    titleKey: 'header.pages.analytics.title',
    descriptionKey: 'header.pages.analytics.description',
  },
  '/bookings': {
    titleKey: 'header.pages.bookings.title',
    descriptionKey: 'header.pages.bookings.description',
  },
  '/announcements': {
    titleKey: 'header.pages.announcements.title',
    descriptionKey: 'header.pages.announcements.description',
  },
  '/notification-settings': {
    titleKey: 'header.pages.notificationSettings.title',
    descriptionKey: 'header.pages.notificationSettings.description',
  },
  '/policies-content': {
    titleKey: 'header.pages.policiesContent.title',
    descriptionKey: 'header.pages.policiesContent.description',
  },
  '/transactions': { titleKey: 'header.pages.transactions.title' },
  '/escrow': { titleKey: 'header.pages.escrow.title' },
  '/payouts': { titleKey: 'header.pages.payouts.title' },
  '/refunds': { titleKey: 'header.pages.refunds.title' },
  '/commission': { titleKey: 'header.pages.commission.title' },
  '/revenue-reports': { titleKey: 'header.pages.revenueReports.title' },
  '/payout-accounts': { titleKey: 'header.pages.payoutAccounts.title' },
  '/deductions': { titleKey: 'header.pages.deductions.title' },
  '/job-stops': { titleKey: 'header.pages.jobStops.title' },
  '/receipts': { titleKey: 'header.pages.receipts.title' },
  '/payment-alerts': { titleKey: 'header.pages.paymentAlerts.title' },
  '/complaints': {
    titleKey: 'header.pages.complaints.title',
    descriptionKey: 'header.pages.complaints.description',
  },
  '/disputes': { titleKey: 'header.pages.disputes.title' },
  '/refund-requests': { titleKey: 'header.pages.refundRequests.title' },
  '/escalations': { titleKey: 'header.pages.escalations.title' },
};

/** Prefix rules for parameterized detail routes (e.g., `/customers/:id`) and aliases. */
const PREFIX_PAGE_RULES: { prefix: string; meta: PageMetaKeys }[] = [
  {
    prefix: '/customers/',
    meta: {
      titleKey: 'header.pages.customerDetail.title',
      descriptionKey: 'header.pages.customerDetail.description',
    },
  },
  {
    prefix: '/providers/',
    meta: {
      titleKey: 'header.pages.providerDetail.title',
      descriptionKey: 'header.pages.providerDetail.description',
    },
  },
  {
    prefix: '/bookings/',
    meta: {
      titleKey: 'header.pages.bookingDetail.title',
      descriptionKey: 'header.pages.bookingDetail.description',
    },
  },
  {
    prefix: '/service-categories',
    meta: {
      titleKey: 'header.pages.serviceCategories.title',
      descriptionKey: 'header.pages.serviceCategories.description',
    },
  },
  {
    prefix: '/categories',
    meta: {
      titleKey: 'header.pages.serviceCategories.title',
      descriptionKey: 'header.pages.serviceCategories.description',
    },
  },
  {
    prefix: '/analytics/',
    meta: {
      titleKey: 'header.pages.analytics.title',
      descriptionKey: 'header.pages.analytics.description',
    },
  },
];

const DEFAULT_META: PageMetaKeys = {
  titleKey: 'header.pages.fallback.title',
  descriptionKey: 'header.pages.fallback.description',
};

/** Resolves the header title/subtitle keys by checking exact paths before prefix rules. */
const getPageHeaderKeys = (pathname: string): PageMetaKeys => {
  if (EXACT_PAGE_MAP[pathname]) return EXACT_PAGE_MAP[pathname];
  const matchedRule = PREFIX_PAGE_RULES.find((r) => pathname.startsWith(r.prefix));
  return matchedRule ? matchedRule.meta : DEFAULT_META;
};

const DIRECTION_BADGE: Record<
  ProposalDirection,
  { labelKey: TranslationKey; bg: string; icon: React.ReactNode }
> = {
  alert: {
    labelKey: 'header.directions.alert',
    bg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
  },
  demotion: {
    labelKey: 'header.directions.demotion',
    bg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
    icon: <TrendingDown className="w-3 h-3 shrink-0" />,
  },
  promotion: {
    labelKey: 'header.directions.promotion',
    bg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    icon: <TrendingUp className="w-3 h-3 shrink-0" />,
  },
};

/** Sticky top navigation bar displaying the current route title, level proposal alerts, theme switch, and admin profile menu. */
export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const headerKeys = getPageHeaderKeys(location.pathname);
  const headerInfo = {
    title: t(headerKeys.titleKey),
    description: headerKeys.descriptionKey ? t(headerKeys.descriptionKey) : undefined,
  };

  const { lang, setLang } = useLanguageStore();
  const { data: summary } = useLevelProposalsSummaryQuery(lang);
  const totalAlerts = summary?.total ?? 0;
  const items = summary?.items ?? [];

  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(event.target as Node)) {
        setIsAlertsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleOpenProposals = () => {
    setIsAlertsOpen(false);
    navigate('/providers/level-proposals');
  };

  return (
    <header className="h-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-30 px-4 sm:px-8 flex items-center justify-between gap-3 transition-colors duration-200">
      {/* Left: Mobile Sidebar Toggle + Dynamic Page Header */}
      <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none transition-colors cursor-pointer shrink-0"
          aria-label={t('nav.openMenu')}
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="flex flex-col min-w-0 flex-1">
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight truncate">
            {headerInfo.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block truncate">
            {headerInfo.description}
          </p>
        </div>
      </div>

      {/* Right: Language Switcher, Talent Level Alerts Dropdown, ThemeToggle & Admin Profile */}
      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        <div
          role="group"
          aria-label={t('header.languageAria')}
          className="inline-flex items-center p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80"
        >
          {(['fr', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={lang === code}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                lang === code
                  ? 'bg-white dark:bg-slate-900 text-[#38B449] dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        <div className="relative" ref={alertsRef}>
          <button
            type="button"
            onClick={() => setIsAlertsOpen((prev) => !prev)}
            aria-label={t('header.alertsButtonAria', { count: totalAlerts })}
            aria-expanded={isAlertsOpen}
            title={t('header.alertsButtonTitle')}
            className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {totalAlerts > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-sm ring-2 ring-white dark:ring-slate-900">
                {totalAlerts > 99 ? '99+' : totalAlerts}
              </span>
            )}
          </button>

          <AnimatePresence>
            {isAlertsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      {t('header.alertsTitle')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {totalAlerts > 0
                        ? t('header.alertsBreakdown', {
                            alerts: summary?.alerts ?? 0,
                            demotions: summary?.demotions ?? 0,
                            promotions: summary?.promotions ?? 0,
                          })
                        : t('header.alertsUpToDate')}
                    </p>
                  </div>
                  {totalAlerts > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                      {totalAlerts}
                    </span>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {items.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      {t('header.alertsEmpty')}
                    </div>
                  ) : (
                    items.map((item) => {
                      const badge =
                        DIRECTION_BADGE[item.direction] ?? DIRECTION_BADGE.promotion;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={handleOpenProposals}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge.bg}`}
                            >
                              {badge.icon}
                              {t(badge.labelKey)}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              {formatDateTime(item.created_at)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                            {item.message}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleOpenProposals}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <span>{t('header.alertsOpenAll')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <ThemeToggle />
        <AdminProfileDropdown variant="header" />
      </div>
    </header>
  );
};
