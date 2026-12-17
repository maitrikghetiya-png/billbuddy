import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { MAX_GROUP_MEMBERS } from './constants';
import { addSavedGroupId, getSavedGroupIds } from './identity';
import { buildDemoSeed } from './seed';

// --- Local fallback store (active only until Firebase config is pasted) ---
const LOCAL_DB_KEY = 'billbuddy_local_db_v1';
const listeners = new Set();

function readLocalDB() {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    return raw ? JSON.parse(raw) : { groups: {} };
  } catch {
    return { groups: {} };
  }
}

function writeLocalDB(data) {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(data));
  listeners.forEach((fn) => fn());
}

function randomInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// --- Public API (works identically with Firestore or local fallback) ---

export async function createGroup({ name, member }) {
  const inviteCode = randomInviteCode();
  const createdAt = Date.now();

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const groupId = makeId('grp');
    dbLocal.groups[groupId] = {
      id: groupId,
      name: name.trim(),
      inviteCode,
      createdAt,
      members: {
        [member.memberId]: {
          name: member.name,
          upiId: member.upiId || '',
          joinedAt: createdAt,
        },
      },
      expenses: {},
      settlements: {},
    };
    writeLocalDB(dbLocal);
    addSavedGroupId(groupId);
    return { id: groupId, name: name.trim(), inviteCode };
  }

  const groupRef = await addDoc(collection(db, 'groups'), {
    name: name.trim(),
    inviteCode,
    createdAt,
  });

  await setDoc(doc(db, 'groups', groupRef.id, 'members', member.memberId), {
    name: member.name,
    upiId: member.upiId || '',
    joinedAt: createdAt,
  });

  addSavedGroupId(groupRef.id);
  return { id: groupRef.id, name: name.trim(), inviteCode };
}

export async function joinGroupByCode({ code, member }) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) throw new Error('Please enter an invite code.');

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const found = Object.values(dbLocal.groups).find(
      (g) => g.inviteCode === cleanCode
    );
    if (!found) throw new Error('No group found with that invite code.');

    const existingMembers = Object.keys(found.members || {});
    if (
      !existingMembers.includes(member.memberId) &&
      existingMembers.length >= MAX_GROUP_MEMBERS
    ) {
      throw new Error(`Group is full (max ${MAX_GROUP_MEMBERS} members).`);
    }

    found.members[member.memberId] = {
      name: member.name,
      upiId: member.upiId || '',
      joinedAt: Date.now(),
    };
    writeLocalDB(dbLocal);
    addSavedGroupId(found.id);
    return { id: found.id, name: found.name, inviteCode: found.inviteCode };
  }

  const q = query(collection(db, 'groups'), where('inviteCode', '==', cleanCode));
  const snap = await getDocs(q);
  if (snap.empty) {
    throw new Error('No group found with that invite code.');
  }

  const groupDoc = snap.docs[0];
  const groupId = groupDoc.id;

  const membersSnap = await getDocs(collection(db, 'groups', groupId, 'members'));
  const alreadyMember = membersSnap.docs.some((d) => d.id === member.memberId);

  if (!alreadyMember && membersSnap.size >= MAX_GROUP_MEMBERS) {
    throw new Error(`Group is full (max ${MAX_GROUP_MEMBERS} members).`);
  }

  await setDoc(doc(db, 'groups', groupId, 'members', member.memberId), {
    name: member.name,
    upiId: member.upiId || '',
    joinedAt: Date.now(),
  });

  addSavedGroupId(groupId);
  return { id: groupId, ...groupDoc.data() };
}

export async function fetchMyGroups() {
  const ids = getSavedGroupIds();
  if (ids.length === 0) return [];

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    return ids
      .map((id) => dbLocal.groups[id])
      .filter(Boolean)
      .map((g) => ({
        id: g.id,
        name: g.name,
        inviteCode: g.inviteCode,
        memberCount: Object.keys(g.members || {}).length,
      }));
  }

  const results = [];
  for (const id of ids) {
    const snap = await getDoc(doc(db, 'groups', id));
    if (snap.exists()) {
      const mSnap = await getDocs(collection(db, 'groups', id, 'members'));
      results.push({
        id: snap.id,
        ...snap.data(),
        memberCount: mSnap.size,
      });
    }
  }
  return results;
}

export function subscribeToGroup(groupId, onData) {
  if (!isFirebaseConfigured) {
    const emit = () => {
      const dbLocal = readLocalDB();
      const g = dbLocal.groups[groupId];
      if (!g) {
        onData({ group: null, members: [], expenses: [], settlements: [] });
        return;
      }
      const members = Object.entries(g.members || {}).map(([id, m]) => ({
        id,
        ...m,
      }));
      const expenses = Object.entries(g.expenses || {})
        .map(([id, e]) => ({ id, ...e }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const settlements = Object.entries(g.settlements || {})
        .map(([id, s]) => ({ id, ...s }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onData({
        group: { id: g.id, name: g.name, inviteCode: g.inviteCode },
        members,
        expenses,
        settlements,
      });
    };

    emit();
    listeners.add(emit);
    return () => listeners.delete(emit);
  }

  let state = { group: null, members: [], expenses: [], settlements: [] };

  const unsubGroup = onSnapshot(doc(db, 'groups', groupId), (snap) => {
    state = {
      ...state,
      group: snap.exists() ? { id: snap.id, ...snap.data() } : null,
    };
    onData({ ...state });
  });

  const unsubMembers = onSnapshot(
    collection(db, 'groups', groupId, 'members'),
    (snap) => {
      state = {
        ...state,
        members: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      };
      onData({ ...state });
    }
  );

  const unsubExpenses = onSnapshot(
    query(
      collection(db, 'groups', groupId, 'expenses'),
      orderBy('createdAt', 'desc')
    ),
    (snap) => {
      state = {
        ...state,
        expenses: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      };
      onData({ ...state });
    }
  );

  const unsubSettlements = onSnapshot(
    query(
      collection(db, 'groups', groupId, 'settlements'),
      orderBy('createdAt', 'desc')
    ),
    (snap) => {
      state = {
        ...state,
        settlements: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      };
      onData({ ...state });
    }
  );

  return () => {
    unsubGroup();
    unsubMembers();
    unsubExpenses();
    unsubSettlements();
  };
}

export async function addExpense(groupId, expense) {
  const payload = {
    ...expense,
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const id = makeId('exp');
    dbLocal.groups[groupId].expenses[id] = payload;
    writeLocalDB(dbLocal);
    return id;
  }

  const ref = await addDoc(collection(db, 'groups', groupId, 'expenses'), payload);
  return ref.id;
}

export async function deleteExpense(groupId, expenseId) {
  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    delete dbLocal.groups[groupId]?.expenses[expenseId];
    writeLocalDB(dbLocal);
    return;
  }

  await deleteDoc(doc(db, 'groups', groupId, 'expenses', expenseId));
}

export async function addSettlement(groupId, settlement) {
  const payload = {
    ...settlement,
    status: 'pending',
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const id = makeId('set');
    dbLocal.groups[groupId].settlements[id] = payload;
    writeLocalDB(dbLocal);
    return id;
  }

  const ref = await addDoc(
    collection(db, 'groups', groupId, 'settlements'),
    payload
  );
  return ref.id;
}

export async function confirmSettlement(groupId, settlementId) {
  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const st = dbLocal.groups[groupId]?.settlements[settlementId];
    if (st) st.status = 'confirmed';
    writeLocalDB(dbLocal);
    return;
  }

  await updateDoc(doc(db, 'groups', groupId, 'settlements', settlementId), {
    status: 'confirmed',
  });
}

export async function updateMemberUpi(groupId, memberId, upiId) {
  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    if (dbLocal.groups[groupId]?.members[memberId]) {
      dbLocal.groups[groupId].members[memberId].upiId = upiId.trim();
      writeLocalDB(dbLocal);
    }
    return;
  }

  await updateDoc(doc(db, 'groups', groupId, 'members', memberId), {
    upiId: upiId.trim(),
  });
}

export async function loadDemoDataIntoGroup(groupId, myId, myName) {
  const { demoMembers, expenses } = buildDemoSeed(myId, myName);

  if (!isFirebaseConfigured) {
    const dbLocal = readLocalDB();
    const g = dbLocal.groups[groupId];
    if (!g) return;
    for (const m of demoMembers) {
      if (!g.members[m.id]) {
        g.members[m.id] = {
          name: m.name,
          upiId: m.upiId,
          joinedAt: Date.now(),
        };
      }
    }
    for (const exp of expenses) {
      g.expenses[exp.id] = exp;
    }
    writeLocalDB(dbLocal);
    return;
  }

  const batch = writeBatch(db);
  for (const m of demoMembers) {
    batch.set(
      doc(db, 'groups', groupId, 'members', m.id),
      { name: m.name, upiId: m.upiId, joinedAt: Date.now() },
      { merge: true }
    );
  }
  for (const exp of expenses) {
    const { id, ...rest } = exp;
    batch.set(doc(db, 'groups', groupId, 'expenses', id), rest);
  }
  await batch.commit();
}
