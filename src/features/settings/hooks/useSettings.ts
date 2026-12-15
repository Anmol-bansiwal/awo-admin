import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../../api/settingsApi';
import type { SettingsUpdatePayload } from '../settings.types';
import {
  LEVEL_PROPOSALS_QUERY_KEY,
  LEVEL_PROPOSALS_SUMMARY_QUERY_KEY,
} from '../../providers/hooks/useProviders';

export const ADMIN_SETTINGS_QUERY_KEY = ['admin-settings'];
export const ADMIN_SETTINGS_HISTORY_QUERY_KEY = [...ADMIN_SETTINGS_QUERY_KEY, 'history'];

/** Fetches configurable Talent level settings (`GET /api/v1/admin/settings`). */
export const useAdminSettingsQuery = () => {
  return useQuery({
    queryKey: ADMIN_SETTINGS_QUERY_KEY,
    queryFn: () => settingsApi.getSettings(),
  });
};

/** Saves modified settings (`PUT /api/v1/admin/settings`) and refreshes history & proposal queries. */
export const useUpdateAdminSettingsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SettingsUpdatePayload) => settingsApi.updateSettings(payload),
    onSuccess: (updatedSettings) => {
      if (Array.isArray(updatedSettings)) {
        queryClient.setQueryData(ADMIN_SETTINGS_QUERY_KEY, updatedSettings);
      } else {
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_QUERY_KEY });
      }
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_HISTORY_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEVEL_PROPOSALS_SUMMARY_QUERY_KEY });
    },
  });
};

/** Fetches paginated setting change logs (`GET /api/v1/admin/settings/history`). */
export const useSettingsHistoryQuery = (page = 1, pageSize = 20, key?: string) => {
  return useQuery({
    queryKey: [...ADMIN_SETTINGS_HISTORY_QUERY_KEY, page, pageSize, key || 'all'],
    queryFn: () => settingsApi.getSettingsHistory(page, pageSize, key),
  });
};
