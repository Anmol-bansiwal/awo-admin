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
import { useLevelProposalsSummaryQuery } from '../features/providers/hooks/useProviders';
import { formatDateTime } from '../utils/formatters';
import type { ProposalDirection } from '../features/providers/providers.types';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
}

interface PageMeta {
  title: string;
  description?: string;
}

/** Exact-match route metadata for top header titles and subtitles. */
const EXACT_PAGE_MAP: Record<string, PageMeta> = {
  '/dashboard': {
    title: 'Dashboard',
    description: 'Overview of platform metrics and recent activities.',
  },
  '/customers': {
    title: 'Customer Management',
    description: 'Overview and account status management for registered customer accounts.',
  },
  '/providers': {
    title: 'Provider Management',
    description: 'Service provider verification, onboarding, and status oversight.',
  },
  '/providers/level-proposals': {
    title: 'Talent Levels',
    description: 'Review pending promotions, demotions, and poor-workmanship alerts.',
  },
  '/catalogue': {
    title: 'Catalogue',
    description: 'Configure trade packages, level price ranges, services, options, and edit history.',
  },
  '/settings': {
    title: 'Settings',
    description: 'Configure Talent level rules, complaint windows, payout thresholds, and view the audit log.',
  },
  '/analytics': {
    title: 'Analytics & Reporting',
    description: 'Platform growth, booking trends, revenue, and provider performance.',
  },
  '/bookings': {
    title: 'Booking Management',
    description: 'Monitor and manage platform service appointments and dispatch status.',
  },
  '/announcements': {
    title: 'Notifications & Content',
    description: 'Publish platform advisories, policy updates, and service announcements.',
  },
  '/notification-settings': {
    title: 'Notifications & Content',
    description: 'Configure delivery channels (Email, SMS, Push, In-App) across event triggers.',
  },
  '/policies-content': {
    title: 'Notifications & Content',
    description: 'Manage legal agreements, terms of service, and company informational documentation.',
  },
  '/transactions': {
    title: 'Financial management',
  },
  '/escrow': {
    title: 'Financial management',
  },
  '/payouts': {
    title: 'Financial management',
  },
  '/refunds': {
    title: 'Financial management',
  },
  '/commission': {
    title: 'Financial management',
  },
  '/revenue-reports': {
    title: 'Financial management',
  },
  '/payout-accounts': {
    title: 'Financial management',
  },
  '/deductions': {
    title: 'Financial management',
  },
  '/job-stops': {
    title: 'Financial management',
  },
  '/receipts': {
    title: 'Financial management',
  },
  '/payment-alerts': {
    title: 'Financial management',
  },
  '/complaints': {
    title: 'Customer Complaints',
    description: 'Review reported job issues, assign responsibility, and trigger automatic poor-workmanship cases.',
  },
  '/disputes': {
    title: 'Complaint & Disputes',
  },
  '/refund-requests': {
    title: 'Complaint & Disputes',
  },
  '/escalations': {
    title: 'Complaint & Disputes',
  },
};

/** Prefix rules for parameterized detail routes (e.g., `/customers/:id`) and aliases. */
const PREFIX_PAGE_RULES: { prefix: string; meta: PageMeta }[] = [
  {
    prefix: '/customers/',
    meta: {
      title: 'Customer Profile',
      description: 'Detailed customer profile and account status management.',
    },
  },
  {
    prefix: '/providers/',
    meta: {
      title: 'Provider Profile',
      description: 'Detailed provider profile and verification status oversight.',
    },
  },
  {
    prefix: '/bookings/',
    meta: {
      title: 'Booking Details',
      description: 'Detailed booking and dispatch appointment overview.',
    },
  },
  {
    prefix: '/service-categories',
    meta: {
      title: 'Notifications & Content',
      description: 'Manage the service categories, icons, and status available on the platform.',
    },
  },
  {
    prefix: '/categories',
    meta: {
      title: 'Notifications & Content',
      description: 'Manage the service categories, icons, and status available on the platform.',
    },
  },
  {
    prefix: '/analytics/',
    meta: {
      title: 'Analytics & Reporting',
      description: 'Platform growth, booking trends, revenue, and provider performance.',
    },
  },
];

const DEFAULT_META: PageMeta = {
  title: 'AWO Admin Panel',
  description: 'Service management platform overview.',
};

/** Resolves the header title/subtitle by checking exact paths before prefix rules. */
const getPageHeaderInfo = (pathname: string): PageMeta => {
  if (EXACT_PAGE_MAP[pathname]) return EXACT_PAGE_MAP[pathname];
  const matchedRule = PREFIX_PAGE_RULES.find((r) => pathname.startsWith(r.prefix));
  return matchedRule ? matchedRule.meta : DEFAULT_META;
};

const DIRECTION_BADGE: Record<
  ProposalDirection,
  { label: string; bg: string; icon: React.ReactNode }
> = {
  alert: {
    label: 'Alert',
    bg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
  },
  demotion: {
    label: 'Demotion',
    bg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
    icon: <TrendingDown className="w-3 h-3 shrink-0" />,
  },
  promotion: {
    label: 'Promotion',
    bg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    icon: <TrendingUp className="w-3 h-3 shrink-0" />,
  },
};

/** Sticky top navigation bar displaying the current route title, level proposal alerts, theme switch, and admin profile menu. */
export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const headerInfo = getPageHeaderInfo(location.pathname);

  const { data: summary } = useLevelProposalsSummaryQuery('en');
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
          aria-label="Open navigation menu"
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

      {/* Right: Talent Level Alerts Dropdown, ThemeToggle & Admin Profile */}
      <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
        <div className="relative" ref={alertsRef}>
          <button
            type="button"
            onClick={() => setIsAlertsOpen((prev) => !prev)}
            aria-label={`Talent level alerts (${totalAlerts} pending)`}
            aria-expanded={isAlertsOpen}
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
                      Talent Levels Queue
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {totalAlerts > 0
                        ? `${summary?.alerts ?? 0} alerts · ${summary?.demotions ?? 0} demotions · ${summary?.promotions ?? 0} promotions`
                        : 'All level decisions are up to date'}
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
                      No pending Talent level proposals or alerts right now.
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
                              {badge.label}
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
                    <span>Open Talent Levels screen</span>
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
