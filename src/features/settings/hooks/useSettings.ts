import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../../api/settingsApi';
import { useLanguageStore, type AdminLanguage } from '../../../store/useLanguageStore';
import type { SettingsUpdatePayload } from '../settings.types';
import {
  LEVEL_PROPOSALS_QUERY_KEY,
  LEVEL_PROPOSALS_SUMMARY_QUERY_KEY,
} from '../../providers/hooks/useProviders';

export const ADMIN_SETTINGS_QUERY_KEY = ['admin-settings'];
export const ADMIN_SETTINGS_HISTORY_QUERY_KEY = [...ADMIN_SETTINGS_QUERY_KEY, 'history'];

/** Fetches configurable platform rules (`GET /api/v1/admin/settings?lang=...`). */
export const useAdminSettingsQuery = (overrideLang?: AdminLanguage) => {
  const storeLang = useLanguageStore((s) => s.lang);
  const lang = overrideLang ?? storeLang;

  return useQuery({
    queryKey: [...ADMIN_SETTINGS_QUERY_KEY, lang],
    queryFn: () => settingsApi.getSettings(lang),
  });
};

/** Saves modified settings (`PUT /api/v1/admin/settings`) and refreshes history & proposal queries. */
export const useUpdateAdminSettingsMutation = () => {
  const queryClient = useQueryClient();
  const lang = useLanguageStore((s) => s.lang);

  return useMutation({
    mutationFn: (payload: SettingsUpdatePayload) => settingsApi.updateSettings(payload, lang),
    onSuccess: (updatedSettings) => {
      if (Array.isArray(updatedSettings)) {
        queryClient.setQueryData([...ADMIN_SETTINGS_QUERY_KEY, lang], updatedSettings);
        queryClient.invalidateQueries({
          queryKey: ADMIN_SETTINGS_QUERY_KEY,
          predicate: (q) => q.queryKey[1] !== lang,
        });
      } else {
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_QUERY_KEY });
      }
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_HISTORY_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_SUMMARY_QUERY_KEY });
    },
  });
};

/** Fetches paginated setting change logs (`GET /api/v1/admin/settings/history?lang=...`). */
export const useSettingsHistoryQuery = (
  page = 1,
  pageSize = 20,
  key?: string,
  overrideLang?: AdminLanguage
) => {
  const storeLang = useLanguageStore((s) => s.lang);
  const lang = overrideLang ?? storeLang;

  return useQuery({
    queryKey: [...ADMIN_SETTINGS_HISTORY_QUERY_KEY, lang, page, pageSize, key || 'all'],
    queryFn: () => settingsApi.getSettingsHistory(page, pageSize, key, lang),
  });
};
