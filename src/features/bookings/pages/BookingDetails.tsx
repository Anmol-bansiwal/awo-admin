import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, RotateCcw } from 'lucide-react';
import { useBookingDetailsQuery } from '../hooks/useBookings';
import { BookingDetailsView } from '../components/BookingDetailsView';
import { AwoLoader } from '../../../components/AwoLoader';
import { useTranslation } from '../../../i18n';

/** Standalone route page (`/bookings/:id`) displaying full booking progress and details. */
export const BookingDetails: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: booking, isLoading, isError, refetch } = useBookingDetailsQuery(id || '');

  if (isLoading) {
    return (
      <div className="py-20 flex items-center justify-center">
        <AwoLoader size="sm" message={t('bookings.details.loading')} />
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="py-16 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {isError ? t('bookings.details.unableToLoad') : t('bookings.details.notFound')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('bookings.details.fetchError')}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isError && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-[#38B449] hover:opacity-95 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('common.retry')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('bookings.details.backToList')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/bookings')}
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span>{t('bookings.details.backToBookings')}</span>
        </button>
      </div>

      {/* Main Details & Monitoring View */}
      <BookingDetailsView booking={booking} />
    </div>
  );
};
