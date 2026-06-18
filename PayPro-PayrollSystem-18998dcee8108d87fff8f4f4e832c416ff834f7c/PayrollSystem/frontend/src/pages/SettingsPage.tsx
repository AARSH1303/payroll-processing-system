import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Save, X, Shield, Building2, Sliders } from 'lucide-react';

type Tab = 'components' | 'departments' | 'roles';

const INIT_COMPONENTS = [
  { id:1, name:'Basic Salary',         type:'earning',   is_taxable:true },
  { id:2, name:'House Rent Allowance', type:'earning',   is_taxable:true },
  { id:3, name:'Bonus',                type:'earning',   is_taxable:true },
  { id:4, name:'Provident Fund',       type:'deduction', is_taxable:false },
  { id:5, name:'Income Tax (TDS)',     type:'deduction', is_taxable:false },
  { id:6, name:'Professional Tax',     type:'deduction', is_taxable:false },
];

const INIT_DEPTS = [
  { id:1, name:'Engineering',     manager:'Rajesh Kumar', budget:5000000 },
  { id:2, name:'Human Resources', manager:'Priya Sharma', budget:1500000 },
  { id:3, name:'Finance',         manager:'Amit Verma',   budget:2000000 },
];

const INIT_ROLES = [
  { role:'admin',    desc:'Full access to all modules',            users:1 },
  { role:'hr',       desc:'Employee & payroll management',         users:2 },
  { role:'employee', desc:'View own payslip & leave management',   users:10 },
];

export default function SettingsPage() {
  const [tab,        setTab]   = useState<Tab>('components');
  const [components, setComps] = useState(INIT_COMPONENTS);
  const [depts,      setDepts] = useState(INIT_DEPTS);
  const [addComp,    setAddComp] = useState(false);
  const [newComp,    setNewComp] = useState({ name:'', type:'earning', is_taxable:true });

  const addComponent = () => {
    if (!newComp.name.trim()) { toast.error('Name required'); return; }
    setComps(prev => [...prev, { id: Date.now(), ...newComp, is_taxable: !!newComp.is_taxable }]);
    setAddComp(false);
    setNewComp({ name:'', type:'earning', is_taxable:true });
    toast.success('Component added');
  };

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n);

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id:'components',   label:'Salary Components', icon:Sliders },
    { id:'departments',  label:'Departments',        icon:Building2 },
    { id:'roles',        label:'Roles & Permissions',icon:Shield },
  ];

  return (
    <div className="space-y-5">
      {/* Tab bar */}
      <div className="card p-1.5 flex gap-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              tab === t.id
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <t.icon size={15}/> {t.label}
          </button>
        ))}
      </div>

      {/* ── Salary Components ── */}
      {tab === 'components' && (
        <div className="card">
          <div className="px-5 py-4 border-b dark:border-slate-700 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-white">Salary Components</h3>
            <button onClick={() => setAddComp(true)} className="btn-primary text-xs py-1.5">
              <Plus size={14}/> Add
            </button>
          </div>

          {/* Add form */}
          {addComp && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b dark:border-slate-700 flex flex-wrap gap-3 items-end">
              <div>
                <label className="label">Name</label>
                <input className="input w-44" placeholder="e.g. Travel Allowance" value={newComp.name}
                  onChange={(e) => setNewComp(p => ({ ...p, name: e.target.value }))}/>
              </div>
              <div>
                <label className="label">Type</label>
                <select className="select w-32" value={newComp.type}
                  onChange={(e) => setNewComp(p => ({ ...p, type: e.target.value }))}>
                  <option value="earning">Earning</option>
                  <option value="deduction">Deduction</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 pb-1">
                <input type="checkbox" checked={newComp.is_taxable}
                  onChange={(e) => setNewComp(p => ({ ...p, is_taxable: e.target.checked }))}
                  className="accent-primary-500"/>
                Taxable
              </label>
              <div className="flex gap-2">
                <button onClick={addComponent} className="btn-primary text-xs py-1.5"><Save size={13}/> Save</button>
                <button onClick={() => setAddComp(false)} className="btn-secondary text-xs py-1.5"><X size={13}/></button>
              </div>
            </div>
          )}

          <div className="table-container">
            <table className="table">
              <thead><tr><th>Name</th><th>Type</th><th>Taxable</th><th>Actions</th></tr></thead>
              <tbody>
                {components.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td>
                      <span className={c.type==='earning' ? 'badge-green' : 'badge-red'}>{c.type}</span>
                    </td>
                    <td>
                      <span className={c.is_taxable ? 'badge-blue' : 'badge-gray'}>
                        {c.is_taxable ? 'Taxable' : 'Non-taxable'}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn-ghost p-1.5 rounded-lg"><Pencil size={14}/></button>
                        <button
                          onClick={() => { setComps(p => p.filter(x => x.id !== c.id)); toast.success('Removed'); }}
                          className="btn-ghost p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                        ><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Departments ── */}
      {tab === 'departments' && (
        <div className="card">
          <div className="px-5 py-4 border-b dark:border-slate-700 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-white">Department Management</h3>
            <button onClick={() => toast.success('Add dept (connect to API)')} className="btn-primary text-xs py-1.5">
              <Plus size={14}/> Add
            </button>
          </div>
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Department</th><th>Manager</th><th>Budget</th><th>Actions</th></tr></thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d.id}>
                    <td className="font-medium">{d.name}</td>
                    <td>{d.manager}</td>
                    <td>{fmt(d.budget)}</td>
                    <td>
                      <div className="flex gap-1">
                        <button className="btn-ghost p-1.5 rounded-lg"><Pencil size={14}/></button>
                        <button className="btn-ghost p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Roles ── */}
      {tab === 'roles' && (
        <div className="space-y-4">
          {INIT_ROLES.map((r) => (
            <div key={r.role} className="card p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <Shield size={18} className="text-primary-600 dark:text-primary-400"/>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white capitalize">{r.role}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{r.desc}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="badge-blue">{r.users} users</span>
                <button onClick={() => toast.success('Role permissions editor coming soon')} className="btn-secondary text-xs py-1.5">
                  <Pencil size={13}/> Edit
                </button>
              </div>
            </div>
          ))}

          <div className="card p-5 border-dashed border-2 border-slate-200 dark:border-slate-700 text-center">
            <p className="text-sm text-slate-400">Custom role management connects to the users table in PostgreSQL.</p>
            <button onClick={() => toast.success('Custom roles coming soon')} className="btn-secondary text-xs mt-2">
              <Plus size={13}/> Create Custom Role
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
