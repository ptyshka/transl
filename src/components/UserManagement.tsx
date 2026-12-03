/** Admin user management */
import { useState, useEffect } from 'react';
import { api } from '../api/client';
import type { User } from '../types';
import { Users, Trash2, Plus, Shield, UserIcon } from 'lucide-react';

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', email: '', password: '', full_name: '', is_admin: false });
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createUser(newUser.username, newUser.email, newUser.password, newUser.full_name || undefined, newUser.is_admin);
      setShowForm(false);
      setNewUser({ username: '', email: '', password: '', full_name: '', is_admin: false });
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить этого пользователя?')) return;
    try {
      await api.deleteUser(id);
      fetchUsers();
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Пользователи</h1>
          <p className="text-slate-400 mt-1">{users.length} пользователей в системе</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Добавить
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-6 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4">Новый пользователь</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1">Имя пользователя *</label>
              <input
                type="text"
                value={newUser.username}
                onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                className="w-full px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
                required
                minLength={3}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Email *</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                className="w-full px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Пароль *</label>
              <input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                className="w-full px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1">Полное имя</label>
              <input
                type="text"
                value={newUser.full_name}
                onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                className="w-full px-3 py-2 bg-[#0f172a] border border-[#334155] rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="is_admin"
                checked={newUser.is_admin}
                onChange={(e) => setNewUser({...newUser, is_admin: e.target.checked})}
                className="w-4 h-4 rounded border-[#334155] bg-[#0f172a] text-emerald-500 focus:ring-emerald-500"
              />
              <label htmlFor="is_admin" className="text-sm text-slate-300">Права администратора</label>
            </div>
            {error && (
              <div className="md:col-span-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}
            <div className="md:col-span-2 flex gap-3">
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors">
                Создать
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-[#334155] hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors">
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users list */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
        <div className="divide-y divide-[#334155]">
          {users.map((user) => (
            <div key={user.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <span className="text-sm font-medium text-emerald-400">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">{user.full_name || user.username}</p>
                    {user.is_admin && (
                      <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded">
                        <Shield className="w-3 h-3" />
                        Админ
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">{user.email} • @{user.username}</p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(user.id)}
                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
