const IDENTITY_KEY = 'billbuddy_identity_v1';
const GROUPS_KEY = 'billbuddy_groups_v1';
const LAST_CAT_KEY = 'billbuddy_last_category_v1';

function generateId(prefix = 'm') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getIdentity() {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveIdentity({ name, upiId = '', memberId }) {
  const existing = getIdentity();
  const next = {
    memberId: memberId || existing?.memberId || generateId('m'),
    name: name.trim(),
    upiId: upiId.trim(),
  };
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(next));
  return next;
}

export function getSavedGroupIds() {
  try {
    const raw = localStorage.getItem(GROUPS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addSavedGroupId(groupId) {
  const list = getSavedGroupIds();
  if (!list.includes(groupId)) {
    list.unshift(groupId);
    localStorage.setItem(GROUPS_KEY, JSON.stringify(list));
  }
}

export function getLastCategory() {
  return localStorage.getItem(LAST_CAT_KEY) || 'Food Orders';
}

export function saveLastCategory(category) {
  localStorage.setItem(LAST_CAT_KEY, category);
}
