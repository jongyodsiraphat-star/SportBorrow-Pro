import type { BorrowForm, BorrowRecord, Equipment } from '../types';

const TOKEN_KEY = 'sb_admin_token';

export function getToken(): string {
  try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
export function setToken(t: string) {
  try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['x-admin-token'] = token;
  const res = await fetch(url, { ...options, headers: { ...headers, ...(options.headers as any) } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์');
  return json.data as T;
}

export const api = {
  login: (password: string) =>
    request<{ token: string }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),

  getEquipment: () => request<Equipment[]>('/api/equipment'),
  createEquipment: (e: Partial<Equipment>) =>
    request<Equipment>('/api/equipment', { method: 'POST', body: JSON.stringify(e) }),
  updateEquipment: (id: string, e: Partial<Equipment>) =>
    request<Equipment>(`/api/equipment/${id}`, { method: 'PUT', body: JSON.stringify(e) }),
  deleteEquipment: (id: string) => request<null>(`/api/equipment/${id}`, { method: 'DELETE' }),

  getRecords: () => request<BorrowRecord[]>('/api/records'),
  getActiveRecords: () => request<BorrowRecord[]>('/api/records/active'),
  submitBorrow: (f: BorrowForm) =>
    request<BorrowRecord>('/api/borrow', { method: 'POST', body: JSON.stringify(f) }),
  requestReturn: (id: string, returnPhoto: string) =>
    request<BorrowRecord>(`/api/records/${id}/request-return`, {
      method: 'PATCH',
      body: JSON.stringify({ returnPhoto }),
    }),
  approve: (id: string) => request<BorrowRecord>(`/api/records/${id}/approve`, { method: 'PATCH' }),
  reject: (id: string, reason: string) =>
    request<BorrowRecord>(`/api/records/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ reason }) }),
  returnItem: (id: string) => request<BorrowRecord>(`/api/records/${id}/return`, { method: 'PATCH' }),

  async downloadCsv() {
    const res = await fetch('/api/export/csv', { headers: { 'x-admin-token': getToken() } });
    if (!res.ok) throw new Error('ส่งออกไฟล์ไม่สำเร็จ');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sportborrow_report.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }
};
