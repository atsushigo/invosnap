const BASE = "/api";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `請求失敗 (${res.status})`);
  }
  if (res.status === 204) return null; // DELETE成功但沒有回傳內容
  return res.json();
}

const DELETE_KEY_STORAGE = "invosnap_delete_key";

// 後端只對DELETE擋密碼（見backend/.env的INVOSNAP_DELETE_KEY），第一次刪除沒帶/帶錯密碼時
// 跳prompt要求輸入，成功後存localStorage，同一瀏覽器之後刪除不用再輸入
async function del(url) {
  const key = localStorage.getItem(DELETE_KEY_STORAGE) || "";
  const res = await fetch(url, {
    method: "DELETE",
    headers: key ? { "x-delete-key": key } : {},
  });
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const input = window.prompt(body.error ? `${body.error}，請輸入密碼：` : "刪除需要密碼，請輸入：");
    if (!input) throw new Error("已取消刪除");
    localStorage.setItem(DELETE_KEY_STORAGE, input);
    return del(url);
  }
  return handle(res);
}

export const api = {
  getHealth: () => fetch(`${BASE}/health`).then(handle),

  getVendors: () => fetch(`${BASE}/catalog/vendors`).then(handle),
  createVendor: (vendor) =>
    fetch(`${BASE}/catalog/vendors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(vendor),
    }).then(handle),
  updateVendor: (id, patch) =>
    fetch(`${BASE}/catalog/vendors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then(handle),
  deleteVendor: (id) => del(`${BASE}/catalog/vendors/${id}`),

  getStoreItems: () => fetch(`${BASE}/catalog/store-items`).then(handle),
  createStoreItem: (item) =>
    fetch(`${BASE}/catalog/store-items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    }).then(handle),
  updateStoreItem: (code, patch) =>
    fetch(`${BASE}/catalog/store-items/${code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then(handle),
  deleteStoreItem: (code) => del(`${BASE}/catalog/store-items/${code}`),

  getMappings: () => fetch(`${BASE}/catalog/mappings`).then(handle),
  createMapping: (mapping) =>
    fetch(`${BASE}/catalog/mappings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mapping),
    }).then(handle),
  updateMapping: (id, patch) =>
    fetch(`${BASE}/catalog/mappings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then(handle),
  deleteMapping: (id) => del(`${BASE}/catalog/mappings/${id}`),

  getReceipts: () => fetch(`${BASE}/receipts`).then(handle),
  getReceipt: (id) => fetch(`${BASE}/receipts/${id}`).then(handle),

  // files: 一或多個File，同一張單據的不同頁依順序傳入
  recognizeReceipt: (files) => {
    const form = new FormData();
    for (const file of files) form.append("photos", file);
    return fetch(`${BASE}/receipts/recognize`, { method: "POST", body: form }).then(handle);
  },

  updateLine: (receiptId, lineId, patch) =>
    fetch(`${BASE}/receipts/${receiptId}/lines/${lineId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then(handle),

  deleteLine: (receiptId, lineId) => del(`${BASE}/receipts/${receiptId}/lines/${lineId}`),

  addLine: (receiptId, line) =>
    fetch(`${BASE}/receipts/${receiptId}/lines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(line),
    }).then(handle),

  confirmReceipt: (receiptId) =>
    fetch(`${BASE}/receipts/${receiptId}/confirm`, { method: "POST" }).then(handle),

  reopenReceipt: (receiptId) =>
    fetch(`${BASE}/receipts/${receiptId}/reopen`, { method: "POST" }).then(handle),

  deleteReceipt: (receiptId) => del(`${BASE}/receipts/${receiptId}`),

  exportCsvUrl: () => `${BASE}/receipts/export/csv`,
};
