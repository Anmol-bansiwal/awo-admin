import React from 'react';
import { Folder, Calendar, Tag, Hash, Layers, ShieldCheck } from 'lucide-react';
import { useCategoryDetailsQuery } from '../hooks/useCategories';
import { StatusBadge } from '../../../components/StatusBadge';
import { DetailsDrawer } from '../../../components/DetailsDrawer';
import { formatDate } from '../../../utils/formatters';
import { useTranslation } from '../../../i18n';

interface CategoryDetailsDrawerProps {
  isOpen: boolean;
  categoryId: string | null;
  onClose: () => void;
}

/** Slide-over drawer fetching and displaying full metadata for a service category. */
export const CategoryDetailsDrawer: React.FC<CategoryDetailsDrawerProps> = ({
  isOpen,
  categoryId,
  onClose,
}) => {
  const { t } = useTranslation();
  const {
    data: category,
    isLoading,
    isError,
    error,
  } = useCategoryDetailsQuery(categoryId || '');

  return (
    <DetailsDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={t('notificationsContent.categories.drawer.title')}
      subtitle={t('notificationsContent.categories.drawer.subtitle')}
      icon={
        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#38B449] dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-800/40 shrink-0">
          <Folder className="w-5 h-5" />
        </div>
      }
      maxWidthClassName="max-w-md"
      isLoading={isLoading}
      loadingMessage={t('notificationsContent.categories.drawer.loading')}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : t('notificationsContent.categories.drawer.loadError')}
      showDefaultFooter
    >
      {category && (
        <div className="space-y-6">
          {/* Category Image / Avatar Hero */}
          <DetailsDrawer.Hero
            avatar={
              category.image_url ? (
                <img
                  src={category.image_url}
                  alt={category.name}
                  className="w-20 h-20 rounded-2xl object-cover ring-2 ring-emerald-500/20 shadow-md"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : undefined
            }
            icon={!category.image_url ? <Folder className="w-8 h-8" /> : undefined}
            title={category.name}
            subtitle={category.slug}
            badge={
              <StatusBadge
                label={category.is_active ? t('common.active') : t('common.inactive')}
                variant={category.is_active ? 'success' : 'neutral'}
                dot
                size="sm"
              />
            }
          />

          {/* Details Breakdown */}
          <DetailsDrawer.Section title={t('notificationsContent.categories.drawer.sectionTitle')}>
            <DetailsDrawer.Row
              icon={<Tag className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.name')}
              value={category.name}
            />

            <DetailsDrawer.Row
              icon={<Layers className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.slug')}
              value={category.slug}
              mono
            />

            <DetailsDrawer.Row
              icon={<Hash className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.sortOrder')}
              value={category.sort_order}
            />

            <DetailsDrawer.Row
              icon={<ShieldCheck className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.status')}
              value={
                <StatusBadge
                  label={category.is_active ? t('common.active') : t('common.inactive')}
                  variant={category.is_active ? 'success' : 'neutral'}
                  dot
                  size="sm"
                />
              }
            />

            <DetailsDrawer.Row
              icon={<Calendar className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.createdAt')}
              value={formatDate(category.created_at)}
            />

            <DetailsDrawer.Row
              icon={<Hash className="w-4 h-4" />}
              label={t('notificationsContent.categories.drawer.categoryId')}
              value={category.id}
              mono
            />
          </DetailsDrawer.Section>
        </div>
      )}
    </DetailsDrawer>
  );
};
