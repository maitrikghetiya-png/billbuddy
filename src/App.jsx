import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Home,
  Scale,
} from 'lucide-react';
import { isFirebaseConfigured } from './firebase';
import { computeNetBalances } from './lib/balances';
import { subscribeToGroup } from './lib/dataService';
import { getIdentity } from './lib/identity';
import Activity from './screens/Activity';
import AddExpense from './screens/AddExpense';
import Balances from './screens/Balances';
import GroupHome from './screens/GroupHome';
import Groups from './screens/Groups';
import Report from './screens/Report';
import Welcome from './screens/Welcome';

export default function App() {
  const [identity, setIdentity] = useState(() => getIdentity());
  const [editingProfile, setEditingProfile] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [tab, setTab] = useState('home'); // 'home' | 'balances' | 'report' | 'activity'
  const [addingExpense, setAddingExpense] = useState(false);

  const [groupData, setGroupData] = useState({
    group: null,
    members: [],
    expenses: [],
    settlements: [],
  });

  useEffect(() => {
    if (!activeGroupId) return;
    const unsub = subscribeToGroup(activeGroupId, setGroupData);
    return () => unsub();
  }, [activeGroupId]);

  const netBalances = useMemo(
    () =>
      computeNetBalances(
        groupData.members,
        groupData.expenses,
        groupData.settlements
      ),
    [groupData.members, groupData.expenses, groupData.settlements]
  );

  // Mobile-first 390px-centered container
  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-[420px] min-h-screen bg-white shadow-sm flex flex-col relative">
        {!isFirebaseConfigured && (
          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] font-medium text-amber-800 text-center">
            Local demo mode · Paste Firebase config in <code>src/firebase.js</code> for 2-phone sync
          </div>
        )}

        {!identity || editingProfile ? (
          <Welcome
            onDone={(id) => {
              setIdentity(id);
              setEditingProfile(false);
            }}
          />
        ) : !activeGroupId ? (
          <Groups
            identity={identity}
            onSelectGroup={(gid) => {
              setActiveGroupId(gid);
              setTab('home');
            }}
            onEditProfile={() => setEditingProfile(true)}
          />
        ) : !groupData.group ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading group...
          </div>
        ) : addingExpense ? (
          <AddExpense
            groupId={groupData.group.id}
            members={groupData.members}
            myId={identity.memberId}
            onClose={() => setAddingExpense(false)}
          />
        ) : (
          <>
            {/* Top Bar */}
            <header className="px-4 py-3 border-b border-slate-200 flex items-center gap-3 sticky top-0 bg-white z-20">
              <button
                onClick={() => setActiveGroupId(null)}
                className="p-1.5 -ml-1.5 rounded-full hover:bg-slate-100"
                title="All groups"
              >
                <ArrowLeft className="w-5 h-5 text-slate-700" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="font-extrabold text-slate-900 truncate">
                  {groupData.group.name}
                </h1>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                {identity.name}
              </span>
            </header>

            {/* Screen Body */}
            <main className="flex-1 overflow-y-auto">
              {tab === 'home' && (
                <GroupHome
                  group={groupData.group}
                  members={groupData.members}
                  expenses={groupData.expenses}
                  settlements={groupData.settlements}
                  myId={identity.memberId}
                  myNet={netBalances[identity.memberId] || 0}
                  onAddExpense={() => setAddingExpense(true)}
                />
              )}
              {tab === 'balances' && (
                <Balances
                  group={groupData.group}
                  members={groupData.members}
                  expenses={groupData.expenses}
                  settlements={groupData.settlements}
                  netBalances={netBalances}
                  myId={identity.memberId}
                />
              )}
              {tab === 'report' && (
                <Report
                  group={groupData.group}
                  expenses={groupData.expenses}
                  myId={identity.memberId}
                  myName={identity.name}
                />
              )}
              {tab === 'activity' && (
                <Activity
                  members={groupData.members}
                  expenses={groupData.expenses}
                  settlements={groupData.settlements}
                  myId={identity.memberId}
                />
              )}
            </main>

            {/* Bottom Navigation */}
            <nav className="fixed bottom-0 w-full max-w-[420px] bg-white border-t border-slate-200 grid grid-cols-4 py-2 z-20">
              {[
                { id: 'home', label: 'Home', icon: Home },
                { id: 'balances', label: 'Balances', icon: Scale },
                { id: 'report', label: 'Report', icon: BarChart3 },
                { id: 'activity', label: 'Activity', icon: Bell },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-bold ${
                      active ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
