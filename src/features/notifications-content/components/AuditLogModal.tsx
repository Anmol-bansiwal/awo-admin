import React, { useState } from 'react';
import { X, History, Clock, User, Search } from 'lucide-react';
import { StatusBadge } from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/formatters';
import { useTranslation, type TranslationKey } from '../../../i18n';

type AuditLogId = 'AUD-012' | 'AUD-011' | 'AUD-010' | 'AUD-009' | 'AUD-008' | 'AUD-007' | 'AUD-006';

interface AuditLogEntry {
  id: AuditLogId;
  version: string;
  timestamp: string;
  status: 'PUBLISHED' | 'ARCHIVED';
  titleKey: TranslationKey;
  authorKey: TranslationKey;
  summaryKey: TranslationKey;
}

const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-012',
    version: 'v2.4',
    timestamp: '2024-10-14T14:45:00Z',
    status: 'PUBLISHED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-012.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-012.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-012.summary',
  },
  {
    id: 'AUD-011',
    version: 'v3.1',
    timestamp: '2024-11-02T11:15:00Z',
    status: 'PUBLISHED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-011.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-011.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-011.summary',
  },
  {
    id: 'AUD-010',
    version: 'v2.0',
    timestamp: '2024-09-28T09:30:00Z',
    status: 'PUBLISHED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-010.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-010.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-010.summary',
  },
  {
    id: 'AUD-009',
    version: 'v1.5',
    timestamp: '2024-09-15T16:20:00Z',
    status: 'PUBLISHED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-009.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-009.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-009.summary',
  },
  {
    id: 'AUD-008',
    version: 'v2.3',
    timestamp: '2024-08-20T10:00:00Z',
    status: 'ARCHIVED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-008.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-008.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-008.summary',
  },
  {
    id: 'AUD-007',
    version: 'v3.0',
    timestamp: '2024-08-01T13:10:00Z',
    status: 'ARCHIVED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-007.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-007.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-007.summary',
  },
  {
    id: 'AUD-006',
    version: 'v1.2',
    timestamp: '2024-07-10T15:00:00Z',
    status: 'PUBLISHED',
    titleKey: 'notificationsContent.auditLog.entries.AUD-006.documentTitle',
    authorKey: 'notificationsContent.auditLog.entries.AUD-006.author',
    summaryKey: 'notificationsContent.auditLog.entries.AUD-006.summary',
  },
];

interface AuditLogModalProps {
  isOpen: boolean;
  filterDocument?: string | null;
  onClose: () => void;
}

/** Searchable revision history modal showing policy publishing audit entries. */
export const AuditLogModal: React.FC<AuditLogModalProps> = ({
  isOpen,
  filterDocument,
  onClose,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const localizedLogs = MOCK_AUDIT_LOGS.map((entry) => ({
    ...entry,
    documentTitle: t(entry.titleKey),
    author: t(entry.authorKey),
    summary: t(entry.summaryKey),
    formattedTimestamp: formatDateTime(entry.timestamp),
  }));

  const filteredLogs = localizedLogs.filter((entry) => {
    if (filterDocument && !entry.documentTitle.toLowerCase().includes(filterDocument.toLowerCase())) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        entry.documentTitle.toLowerCase().includes(q) ||
        entry.author.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.version.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl max-h-[85vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 bg-white dark:bg-slate-900">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
              <History className="w-5 h-5 text-[#38B449]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {filterDocument
                  ? t('notificationsContent.auditLog.titleFiltered', { doc: filterDocument })
                  : t('notificationsContent.auditLog.titleDefault')}
              </h3>
              <p className="text-xs text-slate-400">
                {t('notificationsContent.auditLog.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('notificationsContent.auditLog.searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449] transition-all"
            />
          </div>
        </div>

        {/* Timeline list */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {t('notificationsContent.auditLog.empty')}
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {log.documentTitle}
                    </span>
                    <StatusBadge label={log.version} variant="teal" size="sm" shape="pill" />
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      log.status === 'PUBLISHED'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {log.status === 'PUBLISHED'
                      ? t('notificationsContent.auditLog.status.PUBLISHED')
                      : t('notificationsContent.auditLog.status.ARCHIVED')}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {log.summary}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{log.formattedTimestamp}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <User className="w-3 h-3" />
                    <span>{t('notificationsContent.auditLog.byAuthor', { author: log.author })}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
