import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History, KeyRound, Plus, RotateCcw, Save, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import api from './api';
import notify from './toast';

export default function RolesPermissions() {
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [actions, setActions] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('matrix'); // 'matrix' | 'overrides' | 'history'

  const [selectedRole, setSelectedRole] = useState(null);
  const [matrix, setMatrix] = useState({});
  const [newRole, setNewRole] = useState({ displayName: '', description: '' });
  const [showCreate, setShowCreate] = useState(false);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [userAdded, setUserAdded] = useState({});
  const [userDenied, setUserDenied] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rRes, uRes, lRes] = await Promise.all([
        api.get('/roles'),
        api.get('/auth/users'),
        api.get('/roles/audit-logs'),
      ]);
      const rList = rRes.data.roles || [];
      setRoles(rList);
      setModules(rRes.data.modules || []);
      setActions(rRes.data.actions || []);
      setUsers(uRes.data.users || []);
      setLogs(lRes.data.logs || []);
      if (rList.length && !selectedRole) {
        const initial = rList.find((r) => r.roleName !== 'admin') || rList[0];
        setSelectedRole(initial);
        setMatrix(initial.permissions || {});
      }
    } catch {
      notify.error('Could not load roles & permissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectRole = (role) => {
    setSelectedRole(role);
    setMatrix(role.permissions || {});
  };

  const togglePerm = (mod, act) => {
    if (selectedRole?.roleName === 'admin') return;
    setMatrix((prev) => {
      const cur = prev[mod] || [];
      const next = cur.includes(act) ? cur.filter((a) => a !== act) : [...cur, act];
      return { ...prev, [mod]: next };
    });
  };

  const toggleModuleAll = (mod, enable) => {
    if (selectedRole?.roleName === 'admin') return;
    setMatrix((prev) => ({ ...prev, [mod]: enable ? [...actions] : [] }));
  };

  const saveMatrix = async () => {
    if (!selectedRole) return;
    if (!window.confirm(`Save permission changes for ${selectedRole.displayName}?`)) return;
    try {
      await api.put(`/roles/${selectedRole._id}`, { permissions: matrix });
      notify.success('Permissions saved', `Updated ${selectedRole.displayName} permissions`);
      await loadAll();
    } catch (err) {
      notify.error('Save failed', err.response?.data?.message || 'Could not save permissions.');
    }
  };

  const resetDefaults = async () => {
    if (!window.confirm('Restore default permission templates for all system roles?')) return;
    try {
      await api.post('/roles/reset-defaults');
      notify.info('Defaults restored', 'System role templates have been reset.');
      await loadAll();
    } catch {
      notify.error('Reset failed');
    }
  };

  const createCustomRole = async (e) => {
    e.preventDefault();
    try {
      await api.post('/roles', { ...newRole, permissions: {} });
      setNewRole({ displayName: '', description: '' });
      setShowCreate(false);
      notify.success('Custom role created');
      await loadAll();
    } catch (err) {
      notify.error('Create failed', err.response?.data?.message || 'Could not create role.');
    }
  };

  const deleteRole = async (role) => {
    if (!window.confirm(`Delete custom role "${role.displayName}"?`)) return;
    try {
      await api.delete(`/roles/${role._id}`);
      notify.warning('Role deleted');
      await loadAll();
    } catch (err) {
      notify.error('Delete failed', err.response?.data?.message || 'Cannot delete role.');
    }
  };

  const handleSelectUser = (uid) => {
    setSelectedUserId(uid);
    const u = users.find((x) => x._id === uid);
    setUserAdded(u?.additionalPermissions || {});
    setUserDenied(u?.deniedPermissions || {});
  };

  const toggleOverride = (type, mod, act) => {
    const setter = type === 'add' ? setUserAdded : setUserDenied;
    setter((prev) => {
      const cur = prev[mod] || [];
      const next = cur.includes(act) ? cur.filter((a) => a !== act) : [...cur, act];
      return { ...prev, [mod]: next };
    });
  };

  const saveOverrides = async () => {
    if (!selectedUserId) return;
    try {
      await api.put(`/roles/users/${selectedUserId}/overrides`, {
        additionalPermissions: userAdded,
        deniedPermissions: userDenied,
      });
      notify.success('User overrides saved');
      await loadAll();
    } catch (err) {
      notify.error('Save failed', err.response?.data?.message || 'Could not save overrides.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="roles-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Roles &amp; Permissions</h2>
          <p style={{ margin: '4px 0 0' }}>Dynamic RBAC matrix, custom roles, user overrides, and audit history.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn-table-view" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={15} /> New Role
          </button>
          <button type="button" className="btn-table-view" onClick={resetDefaults}>
            <RotateCcw size={15} /> Reset Defaults
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={createCustomRole} className="panel" style={{ padding: 16, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input required placeholder="Role Name (e.g. Assistant Manager)" value={newRole.displayName} onChange={(e) => setNewRole({ ...newRole, displayName: e.target.value })} />
          <input placeholder="Description" value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} style={{ flex: 1 }} />
          <button type="submit" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }}>Create Role</button>
        </form>
      )}

      <div className="dark-tabs" style={{ marginBottom: 16 }}>
        <button type="button" className={`dark-tab-btn ${subTab === 'matrix' ? 'active' : ''}`} onClick={() => setSubTab('matrix')}>
          <KeyRound size={14} /> Permission Matrix
        </button>
        <button type="button" className={`dark-tab-btn ${subTab === 'overrides' ? 'active' : ''}`} onClick={() => setSubTab('overrides')}>
          <UserCog size={14} /> User Overrides
        </button>
        <button type="button" className={`dark-tab-btn ${subTab === 'history' ? 'active' : ''}`} onClick={() => setSubTab('history')}>
          <History size={14} /> Audit History
        </button>
      </div>

      {loading ? (
        <div className="skeleton-grid"><div className="skeleton-line" /><div className="skeleton-line" /><div className="skeleton-line" /></div>
      ) : subTab === 'matrix' ? (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {roles.map((r) => (
              <div
                key={r._id}
                onClick={() => selectRole(r)}
                className="panel"
                style={{
                  padding: 14,
                  cursor: 'pointer',
                  borderColor: selectedRole?._id === r._id ? '#2dd4bf' : 'rgba(20,184,166,0.2)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{r.displayName}</strong>
                  <span className="id-chip">{r.userCount} users</span>
                </div>
                <p style={{ fontSize: '0.78rem', margin: '6px 0' }}>{r.description || 'Custom role'}</p>
                {!r.isSystemRole && (
                  <button type="button" className="btn-table-edit" onClick={(e) => { e.stopPropagation(); deleteRole(r); }}>
                    <Trash2 size={13} /> Delete
                  </button>
                )}
              </div>
            ))}
          </div>

          {selectedRole && (
            <div className="table-card" style={{ padding: 16, borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                <h3 style={{ margin: 0 }}><ShieldCheck size={17} /> {selectedRole.displayName} — Permission Matrix</h3>
                {selectedRole.roleName !== 'admin' && (
                  <button type="button" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} onClick={saveMatrix}>
                    <Save size={15} /> Save Permissions
                  </button>
                )}
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Module</th>
                      {actions.map((a) => <th key={a}>{a}</th>)}
                      <th>All</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modules.map((mod) => {
                      const modPerms = matrix[mod] || [];
                      return (
                        <tr key={mod}>
                          <td><strong>{mod}</strong></td>
                          {actions.map((act) => (
                            <td key={act}>
                              <input
                                type="checkbox"
                                checked={selectedRole.roleName === 'admin' || modPerms.includes(act)}
                                disabled={selectedRole.roleName === 'admin'}
                                onChange={() => togglePerm(mod, act)}
                              />
                            </td>
                          ))}
                          <td>
                            <button
                              type="button"
                              className="btn-table-view"
                              disabled={selectedRole.roleName === 'admin'}
                              onClick={() => toggleModuleAll(mod, modPerms.length < actions.length)}
                            >
                              {modPerms.length === actions.length ? 'Clear' : 'All'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : subTab === 'overrides' ? (
        <div className="table-card" style={{ padding: 16, borderRadius: 12 }}>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <select value={selectedUserId} onChange={(e) => handleSelectUser(e.target.value)}>
              <option value="">Select a user to override…</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
              ))}
            </select>
            {selectedUserId && (
              <button type="button" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} onClick={saveOverrides}>
                <Save size={15} /> Save Overrides
              </button>
            )}
          </div>
          {selectedUserId && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Module</th>
                    <th>Grant Extra (Additional)</th>
                    <th>Restrict (Denied)</th>
                  </tr>
                </thead>
                <tbody>
                  {modules.map((mod) => (
                    <tr key={mod}>
                      <td><strong>{mod}</strong></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {actions.slice(0, 4).map((act) => (
                            <label key={act} style={{ fontSize: '0.78rem', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                              <input type="checkbox" checked={(userAdded[mod] || []).includes(act)} onChange={() => toggleOverride('add', mod, act)} />
                              {act}
                            </label>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {actions.slice(0, 4).map((act) => (
                            <label key={act} style={{ fontSize: '0.78rem', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                              <input type="checkbox" checked={(userDenied[mod] || []).includes(act)} onChange={() => toggleOverride('deny', mod, act)} />
                              {act}
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="table-card" style={{ padding: 16, borderRadius: 12 }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Target</th>
                  <th>Module</th>
                  <th>Action</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td>{l.adminName}</td>
                    <td>{l.targetType}: <strong>{l.targetName}</strong></td>
                    <td>{l.module}</td>
                    <td>{l.action}</td>
                    <td>{new Date(l.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}
