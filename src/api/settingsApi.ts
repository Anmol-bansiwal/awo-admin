import { apiFetch } from './apiUtils';
import type { AdminLanguage } from '../store/useLanguageStore';
import type {
  AdminSetting,
  SettingHistoryEntry,
  SettingsHistoryResponse,
  SettingsListResponse,
  SettingsUpdatePayload,
} from '../features/settings/settings.types';

function normalizeSettingsList(response: SettingsListResponse | AdminSetting[]): AdminSetting[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === 'object' && Array.isArray(response.data)) {
    return response.data;
  }
  return [];
}

/**
 * Service API methods for reading and updating dynamic admin settings (level rules & change log).
 */
export const settingsApi = {
  /** Fetches all configurable rules with limits, defaults, and last change metadata in the chosen language. */
  getSettings: async (lang: AdminLanguage = 'fr'): Promise<AdminSetting[]> => {
    const res = await apiFetch<SettingsListResponse | AdminSetting[]>(
      `/api/v1/admin/settings?lang=${encodeURIComponent(lang)}`
    );
    return normalizeSettingsList(res);
  },

  /** Atomically updates changed setting values and returns the full refreshed settings list. */
  updateSettings: async (
    payload: SettingsUpdatePayload,
    lang: AdminLanguage = 'fr'
  ): Promise<AdminSetting[]> => {
    const res = await apiFetch<SettingsListResponse | AdminSetting[]>('/api/v1/admin/settings', {
      method: 'PUT',
      headers: { 'Accept-Language': lang },
      body: JSON.stringify(payload),
    });
    return normalizeSettingsList(res);
  },

  /** Fetches paginated setting change history, newest first, optionally filtered by `key`. */
  getSettingsHistory: async (
    page = 1,
    pageSize = 20,
    key?: string,
    lang: AdminLanguage = 'fr'
  ): Promise<SettingsHistoryResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
      lang,
    });
    if (key && key.trim()) {
      params.append('key', key.trim());
    }

    const res = await apiFetch<SettingsHistoryResponse | SettingHistoryEntry[]>(
      `/api/v1/admin/settings/history?${params.toString()}`
    );

    if (Array.isArray(res)) {
      return {
        data: res,
        metadata: { page, page_size: pageSize, total: res.length },
      };
    }

    return {
      data: Array.isArray(res?.data) ? res.data : [],
      metadata: res?.metadata ?? { page, page_size: pageSize, total: res?.data?.length ?? 0 },
    };
  },
};
