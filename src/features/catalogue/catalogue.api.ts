import { apiFetch } from '../../api/apiUtils';
import type {
  CatalogChangeEntity,
  CatalogChangesResponse,
  CatalogListFilter,
  CatalogOption,
  CatalogPackage,
  CatalogService,
  CreateCatalogOptionPayload,
  CreateCatalogPackagePayload,
  CreateCatalogServicePayload,
  UpdateCatalogOptionPayload,
  UpdateCatalogPackagePayload,
  UpdateCatalogServicePayload,
} from './catalogue.types';

function unwrapData<T>(response: { data?: T } | T): T {
  if (response && typeof response === 'object' && 'data' in response && response.data !== undefined) {
    return response.data;
  }
  return response as T;
}

function buildFilterParams(filter?: CatalogListFilter): string {
  const params = new URLSearchParams();
  if (filter?.categoryId) {
    params.append('category_id', filter.categoryId);
  }
  if (typeof filter?.isActive === 'boolean') {
    params.append('is_active', String(filter.isActive));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Service API methods for managing catalogue packages & prices, services, options, and change logs.
 */
export const catalogueApi = {
  getPackages: async (filter?: CatalogListFilter): Promise<CatalogPackage[]> => {
    const response = await apiFetch<{ data?: CatalogPackage[] } | CatalogPackage[]>(
      `/api/v1/admin/catalog/packages${buildFilterParams(filter)}`
    );
    const list = unwrapData(response);
    return Array.isArray(list) ? list : [];
  },

  createPackage: async (payload: CreateCatalogPackagePayload): Promise<CatalogPackage> => {
    const response = await apiFetch<{ data?: CatalogPackage } | CatalogPackage>(
      '/api/v1/admin/catalog/packages',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  updatePackage: async (
    id: string,
    payload: UpdateCatalogPackagePayload
  ): Promise<CatalogPackage> => {
    const response = await apiFetch<{ data?: CatalogPackage } | CatalogPackage>(
      `/api/v1/admin/catalog/packages/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  getServices: async (filter?: CatalogListFilter): Promise<CatalogService[]> => {
    const response = await apiFetch<{ data?: CatalogService[] } | CatalogService[]>(
      `/api/v1/admin/catalog/services${buildFilterParams(filter)}`
    );
    const list = unwrapData(response);
    return Array.isArray(list) ? list : [];
  },

  createService: async (payload: CreateCatalogServicePayload): Promise<CatalogService> => {
    const response = await apiFetch<{ data?: CatalogService } | CatalogService>(
      '/api/v1/admin/catalog/services',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  updateService: async (
    id: string,
    payload: UpdateCatalogServicePayload
  ): Promise<CatalogService> => {
    const response = await apiFetch<{ data?: CatalogService } | CatalogService>(
      `/api/v1/admin/catalog/services/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  getOptions: async (filter?: CatalogListFilter): Promise<CatalogOption[]> => {
    const response = await apiFetch<{ data?: CatalogOption[] } | CatalogOption[]>(
      `/api/v1/admin/catalog/options${buildFilterParams(filter)}`
    );
    const list = unwrapData(response);
    return Array.isArray(list) ? list : [];
  },

  createOption: async (payload: CreateCatalogOptionPayload): Promise<CatalogOption> => {
    const response = await apiFetch<{ data?: CatalogOption } | CatalogOption>(
      '/api/v1/admin/catalog/options',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  updateOption: async (
    id: string,
    payload: UpdateCatalogOptionPayload
  ): Promise<CatalogOption> => {
    const response = await apiFetch<{ data?: CatalogOption } | CatalogOption>(
      `/api/v1/admin/catalog/options/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData(response);
  },

  getChanges: async (
    entity?: CatalogChangeEntity,
    entityId?: string,
    page = 1,
    pageSize = 20
  ): Promise<CatalogChangesResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (entity) {
      params.append('entity', entity);
    }
    if (entityId && entityId.trim()) {
      params.append('entity_id', entityId.trim());
    }

    const response = await apiFetch<CatalogChangesResponse>(
      `/api/v1/admin/catalog/changes?${params.toString()}`
    );

    return {
      data: Array.isArray(response?.data) ? response.data : [],
      metadata: response?.metadata ?? {
        page,
        page_size: pageSize,
        total: Array.isArray(response?.data) ? response.data.length : 0,
      },
    };
  },
};
