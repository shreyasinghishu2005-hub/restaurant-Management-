'use client';

import React, { useEffect, useState } from 'react';
import { Users, Banknote, Calendar, ClipboardCheck, Activity } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function StaffHrPage() {
  const { hasPermission } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any>(null);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [empForm, setEmpForm] = useState({ name: '', email: '', phone: '', role: 'WAITER', department: 'Floor Service', designation: 'Waiter', salary: 22000 });
  const [taskForm, setTaskForm] = useState({ employeeId: '', title: '', priority: 'HIGH' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [e, l, t, a] = await Promise.all([
      apiFetch('/staff/employees'),
      apiFetch('/staff/leaves'),
      apiFetch('/staff/tasks'),
      apiFetch('/staff/activity-logs'),
    ]);
    setEmployees(e);
    setLeaves(l);
    setTasks(t);
    setLogs(a);
    if (e[0] && !taskForm.employeeId) setTaskForm((p) => ({ ...p, employeeId: e[0].id }));
    if (hasPermission('staff:salaries')) {
      apiFetch('/staff/salaries').then(setSalaries).catch(() => {});
    }
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/staff/employees', { method: 'POST', body: JSON.stringify(empForm) });
    setEmpForm({ name: '', email: '', phone: '', role: 'WAITER', department: 'Floor Service', designation: 'Waiter', salary: 22000 });
    setMsg('Employee registered & onboarded!');
    load();
  };

  const assignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/staff/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
    setTaskForm({ ...taskForm, title: '' });
    setMsg('Task assigned!');
    load();
  };

  const handleLeave = async (id: string, status: string) => {
    await apiFetch(`/staff/leaves/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <AppShell
      title="Staff & Employee Management"
      subtitle="Registration · Attendance · Shifts · Salaries (RBAC-locked) · Leaves · Tasks · Performance & Activity Logs"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {hasPermission('staff:salaries') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <form onSubmit={addEmployee} className="lg:col-span-7 glass-panel rounded-3xl p-5 space-y-3">
            <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Users className="w-4 h-4 text-rose-300" /> Register New Staff Member
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <input required placeholder="Full Name" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
              <input required type="email" placeholder="Work Email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
              <input required placeholder="Phone" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
              <select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })} className="glass-input rounded-xl px-3 py-2">
                <option value="WAITER">Waiter</option>
                <option value="CHEF">Chef</option>
                <option value="CASHIER">Cashier</option>
                <option value="MANAGER">Manager</option>
                <option value="INVENTORY_MANAGER">Inventory Manager</option>
                <option value="DELIVERY_STAFF">Delivery Staff</option>
                <option value="ADMIN">Admin</option>
              </select>
              <input required placeholder="Designation" value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
              <input required type="number" placeholder="Monthly Salary" value={empForm.salary} onChange={(e) => setEmpForm({ ...empForm, salary: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            </div>
            <button className="glass-btn-primary px-5 py-2 rounded-xl text-xs">Create Employee Account</button>
          </form>

          <div className="lg:col-span-5 glass-panel rounded-3xl p-5 flex flex-col justify-between">
            <div>
              <h2 className="font-bold text-white text-sm flex items-center gap-1.5 mb-2">
                <Banknote className="w-4 h-4 text-emerald-300" /> Monthly Payroll Summary (Owner/Admin Only)
              </h2>
              <div className="text-3xl font-black text-amber-200">
                {formatINR(salaries?.totalMonthlyPayroll || 0)}
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Across {salaries?.records?.length || 0} active staff members
              </p>
            </div>
            <div className="mt-3 max-h-32 overflow-y-auto space-y-1 text-xs">
              {(salaries?.records || []).map((r: any) => (
                <div key={r.id} className="flex justify-between text-slate-200">
                  <span>{r.name} ({r.designation})</span>
                  <span className="font-bold text-emerald-200">{formatINR(r.salary)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Employee Directory */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto mb-6">
        <h2 className="font-bold text-white mb-3">Staff Directory &amp; Today&apos;s Attendance</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2 pr-4">ID</th>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Role / Designation</th>
              <th className="py-2 pr-4">Branch</th>
              <th className="py-2 pr-4">Shift</th>
              <th className="py-2 pr-4">Attendance Today</th>
              <th className="py-2">Score</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-b border-white/10">
                <td className="py-2.5 pr-4 font-bold text-amber-200">{e.employeeCode}</td>
                <td className="py-2.5 pr-4 text-white font-semibold">{e.name}</td>
                <td className="py-2.5 pr-4">{e.roles.join(', ')} · {e.designation}</td>
                <td className="py-2.5 pr-4">{e.branchName}</td>
                <td className="py-2.5 pr-4">{e.shiftPattern}</td>
                <td className="py-2.5 pr-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${e.todayAttendance ? 'bg-emerald-400/20 text-emerald-100' : 'bg-white/10 text-slate-300'}`}>
                    {e.todayAttendance ? 'PRESENT' : 'NOT CLOCKED IN'}
                  </span>
                </td>
                <td className="py-2.5 font-bold text-rose-200">{e.performanceScore} ★</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tasks & Leaves + Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={assignTask} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4 text-amber-300" /> Staff Tasks
          </h2>
          <select value={taskForm.employeeId} onChange={(e) => setTaskForm({ ...taskForm, employeeId: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs">
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          <input required placeholder="Task Title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
          <button className="glass-btn-primary w-full py-2 rounded-xl text-xs">Assign Task</button>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pt-2">
            {tasks.map((t) => (
              <div key={t.id} className="p-2 rounded-xl bg-white/5 text-xs flex justify-between">
                <span>{t.title} ({t.employee?.user?.name})</span>
                <span className="text-amber-200">{t.status}</span>
              </div>
            ))}
          </div>
        </form>

        <div className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-rose-300" /> Leave Approvals
          </h2>
          {leaves.length === 0 ? (
            <p className="text-xs text-slate-300">No pending leave requests.</p>
          ) : (
            leaves.map((l) => (
              <div key={l.id} className="p-3 rounded-xl bg-white/5 text-xs space-y-1.5">
                <div className="font-bold text-white">{l.employee?.user?.name} ({l.leaveType})</div>
                <div className="text-slate-300">{l.startDate} to {l.endDate} — {l.reason}</div>
                <div className="flex gap-2">
                  <button onClick={() => handleLeave(l.id, 'APPROVED')} className="glass-btn-primary px-2.5 py-1 rounded-lg">Approve</button>
                  <button onClick={() => handleLeave(l.id, 'REJECTED')} className="glass-btn-subtle px-2.5 py-1 rounded-lg">Reject</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-300" /> Staff Activity Logs
          </h2>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {logs.slice(0, 18).map((log) => (
              <div key={log.id} className="p-2 rounded-xl bg-white/5 text-[11px]">
                <div className="font-bold text-amber-200">{log.action} · {log.userName || 'System'}</div>
                <div className="text-slate-300">{log.details}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
