import {
  AuthMeta,
  KirInspectionMetrics,
  KirTimeSlotQuota,
  OfficerAccount,
  ServiceTicket,
  TrafficInfoBanner,
  TrafficInfoCategory,
} from '../types/siperhub';

async function apiJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export interface PublicStateResponse {
  tickets: ServiceTicket[];
  trafficInfos: TrafficInfoBanner[];
  kirSlots: KirTimeSlotQuota[];
  authMeta: AuthMeta;
}

export const siperhubApi = {
  getPublicState() {
    return apiJson<PublicStateResponse>('/api/public/state');
  },

  submitPublicTicket(payload: Partial<ServiceTicket> & { category: ServiceTicket['category'] }) {
    return apiJson<{ ticket: ServiceTicket; kirSlots: KirTimeSlotQuota[] }>(
      '/api/public/tickets',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  getAuthStatus() {
    return apiJson<AuthMeta>('/api/auth/status');
  },

  bootstrapAdmin(payload: {
    username: string;
    fullName: string;
    nip: string;
    unit: string;
    password: string;
  }) {
    return apiJson<{ token: string; officer: OfficerAccount }>('/api/auth/bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginOfficer(username: string, password: string) {
    return apiJson<{ token: string; officer: OfficerAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  changePassword(token: string, currentPassword: string, newPassword: string) {
    return apiJson<{ ok: boolean; message: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      },
      token
    );
  },

  listOfficers(token: string) {
    return apiJson<{ officers: OfficerAccount[]; activeCount: number; maxActive: number }>(
      '/api/officers',
      {},
      token
    );
  },

  createOfficer(
    token: string,
    payload: {
      username: string;
      fullName: string;
      nip: string;
      unit: string;
      role: 'admin' | 'petugas';
      password: string;
    }
  ) {
    return apiJson<{ officer: OfficerAccount; activeCount: number; maxActive: number }>(
      '/api/officers',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateOfficer(
    token: string,
    id: string,
    payload: Partial<{
      active: boolean;
      fullName: string;
      unit: string;
      role: 'admin' | 'petugas';
      password: string;
    }>
  ) {
    return apiJson<{ officer: OfficerAccount; activeCount: number; maxActive: number }>(
      `/api/officers/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deleteOfficer(token: string, id: string) {
    return apiJson<{ ok: boolean; activeCount: number; maxActive: number }>(
      `/api/officers/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
  },

  listAllTrafficInfos(token: string) {
    return apiJson<{ trafficInfos: TrafficInfoBanner[] }>(
      '/api/officer/traffic-infos',
      {},
      token
    );
  },

  createTrafficInfo(
    token: string,
    payload: {
      title: string;
      category: TrafficInfoCategory;
      corridor: string;
      effectiveWindow: string;
      summary: string;
      published: boolean;
    }
  ) {
    return apiJson<{ item: TrafficInfoBanner; allTrafficInfos: TrafficInfoBanner[] }>(
      '/api/officer/traffic-infos',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateTrafficInfo(
    token: string,
    id: string,
    payload: Partial<{
      title: string;
      category: TrafficInfoCategory;
      corridor: string;
      effectiveWindow: string;
      summary: string;
      published: boolean;
    }>
  ) {
    return apiJson<{ item: TrafficInfoBanner; allTrafficInfos: TrafficInfoBanner[] }>(
      `/api/officer/traffic-infos/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deleteTrafficInfo(token: string, id: string) {
    return apiJson<{ ok: boolean; allTrafficInfos: TrafficInfoBanner[] }>(
      `/api/officer/traffic-infos/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
  },

  assignOfficer(token: string, ticketId: string, officerName: string, officerUnit: string) {
    return apiJson<{ ticket: ServiceTicket }>(
      `/api/officer/tickets/${encodeURIComponent(ticketId)}/assign`,
      {
        method: 'PATCH',
        body: JSON.stringify({ officerName, officerUnit }),
      },
      token
    );
  },

  updateBeforeAfter(
    token: string,
    ticketId: string,
    beforeUrl: string | undefined,
    afterUrl: string | undefined,
    markDone: boolean
  ) {
    return apiJson<{ ticket: ServiceTicket }>(
      `/api/officer/tickets/${encodeURIComponent(ticketId)}/before-after`,
      {
        method: 'PATCH',
        body: JSON.stringify({ beforeUrl, afterUrl, markDone }),
      },
      token
    );
  },

  verifyEparkir(
    token: string,
    ticketId: string,
    status: 'Berkas Lengkap' | 'Perlu Revisi' | 'Disetujui',
    notes: string
  ) {
    return apiJson<{ ticket: ServiceTicket }>(
      `/api/officer/tickets/${encodeURIComponent(ticketId)}/eparkir-verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      },
      token
    );
  },

  saveKirInspection(token: string, ticketId: string, inspection: KirInspectionMetrics) {
    return apiJson<{ ticket: ServiceTicket }>(
      `/api/officer/tickets/${encodeURIComponent(ticketId)}/kir-inspection`,
      {
        method: 'PATCH',
        body: JSON.stringify({ inspection }),
      },
      token
    );
  },
};
