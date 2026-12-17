import { useEffect, useState } from 'react';
import { Users, Plus, LogIn, ChevronRight, Share2 } from 'lucide-react';
import { createGroup, fetchMyGroups, joinGroupByCode } from '../lib/dataService';
import { buildWhatsAppLink, inviteMessage } from '../lib/whatsapp';

export default function Groups({ identity, onSelectGroup, onEditProfile }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function refreshGroups() {
    setLoading(true);
    try {
      const list = await fetchMyGroups();
      setGroups(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshGroups();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!groupName.trim()) return;
    setBusy(true);
    setError('');
    try {
      const created = await createGroup({ name: groupName, member: identity });
      setGroupName('');
      onSelectGroup(created.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setBusy(true);
    setError('');
    try {
      const joined = await joinGroupByCode({ code: inviteCode, member: identity });
      setInviteCode('');
      onSelectGroup(joined.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-5 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            BillBuddy
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hi, {identity.name}
          </h1>
        </div>
        <button
          onClick={onEditProfile}
          className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-slate-200"
        >
          Edit profile
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
          {error}
        </div>
      )}

      {/* My Groups */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
          Your Hostel Groups
        </h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading groups...</p>
        ) : groups.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-5 text-center text-sm text-slate-500">
            No groups yet. Create one for your hostel room or join with a friend's code below.
          </div>
        ) : (
          <div className="space-y-2.5">
            {groups.map((g) => (
              <div
                key={g.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm"
              >
                <button
                  onClick={() => onSelectGroup(g.id)}
                  className="flex-1 text-left flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{g.name}</p>
                    <p className="text-xs text-slate-500">
                      Code: <span className="font-mono font-semibold">{g.inviteCode}</span> · {g.memberCount} member{g.memberCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={buildWhatsAppLink(inviteMessage(g.name, g.inviteCode))}
                    target="_blank"
                    rel="noreferrer"
                    title="Share on WhatsApp"
                    className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    <Share2 className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => onSelectGroup(g.id)}
                    className="p-2 text-slate-400"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create Group */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm"
      >
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-600" /> Create a new group
        </h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="e.g. Room 304 Gang"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || !groupName.trim()}
            className="bg-emerald-600 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-sm"
          >
            Create
          </button>
        </div>
      </form>

      {/* Join Group */}
      <form
        onSubmit={handleJoin}
        className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm"
      >
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <LogIn className="w-4 h-4 text-emerald-600" /> Join with invite code
        </h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="6-char code (e.g. A7K9P2)"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            maxLength={6}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || inviteCode.trim().length < 4}
            className="bg-slate-900 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-sm"
          >
            Join
          </button>
        </div>
      </form>
    </div>
  );
}
