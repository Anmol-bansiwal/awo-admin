import { apiFetch } from './apiUtils';
import type {
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  CategoriesListResponse,
  CategoryDetailsResponse,
} from '../features/notifications-content/notifications-content.types';

/**
 * Service API methods for managing platform service categories and their icons/activation status.
 */
export const categoryApi = {
  /** Fetches all service categories (normalizes array or `{ data }` response shapes). */
  list: async (): Promise<Category[]> => {
    const res = await apiFetch<CategoriesListResponse | Category[]>('/api/v1/admin/categories', {
      method: 'GET',
    });
    if (Array.isArray(res)) return res;
    return res.data || [];
  },

  /** Fetches full details for a single service category by ID. */
  getById: async (id: string): Promise<Category> => {
    const res = await apiFetch<CategoryDetailsResponse | Category>(`/api/v1/admin/categories/${id}`, {
      method: 'GET',
    });
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },

  /** Creates a new service category with the provided metadata. */
  create: async (payload: CreateCategoryPayload): Promise<Category> => {
    const res = await apiFetch<CategoryDetailsResponse | Category>('/api/v1/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },

  /** Partially updates an existing service category (e.g., name or sort order). */
  update: async (id: string, payload: UpdateCategoryPayload): Promise<Category> => {
    const res = await apiFetch<CategoryDetailsResponse | Category>(`/api/v1/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },

  /** Uploads/replaces the category icon image via multipart FormData. */
  updateIcon: async (id: string, file: File): Promise<Category> => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await apiFetch<CategoryDetailsResponse | Category>(
      `/api/v1/admin/categories/${id}/icon`,
      {
        method: 'POST',
        body: formData,
      }
    );
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },

  /** Marks a service category as inactive so it is hidden from customers/providers. */
  deactivate: async (id: string): Promise<Category> => {
    const res = await apiFetch<CategoryDetailsResponse | Category>(
      `/api/v1/admin/categories/${id}/deactivate`,
      {
        method: 'POST',
      }
    );
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },

  /** Reactivates a previously deactivated service category. */
  activate: async (id: string): Promise<Category> => {
    const res = await apiFetch<CategoryDetailsResponse | Category>(
      `/api/v1/admin/categories/${id}/activate`,
      {
        method: 'POST',
      }
    );
    if ('data' in res && res.data) return res.data;
    return res as Category;
  },
};
