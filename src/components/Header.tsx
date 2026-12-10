import React from 'react';
import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import { AdminProfileDropdown } from './AdminProfileDropdown';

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
    title: 'Level Proposals',
    description: 'Review and approve or reject Talent level proposals based on performance rules.',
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
    title: 'Finanncial management',
  },
  '/escrow': {
    title: 'Finanncial management',
  },
  '/payouts': {
    title: 'Finanncial management',
  },
  '/refunds': {
    title: 'Finanncial management',
  },
  '/commission': {
    title: 'Finanncial management',
  },
  '/revenue-reports': {
    title: 'Finanncial management',
  },
  '/complaints': {
    title: 'Complaint & Disputes',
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

/** Sticky top navigation bar displaying the current route title, theme switch, and admin profile menu. */
export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const location = useLocation();
  const headerInfo = getPageHeaderInfo(location.pathname);

  return (
    <header className="h-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-30 px-4 sm:px-8 flex items-center justify-between transition-colors duration-200">
      {/* Left: Mobile Sidebar Toggle + Dynamic Page Header */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none transition-colors cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="flex flex-col">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            {headerInfo.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
            {headerInfo.description}
          </p>
        </div>
      </div>

      {/* Right: Quick Tools, Search Pill, ThemeToggle & Admin Profile */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        
        <ThemeToggle />
        <AdminProfileDropdown variant="header" />
      </div>
    </header>
  );
};
