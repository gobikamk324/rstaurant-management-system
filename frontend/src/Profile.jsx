import React, { useRef, useState } from 'react';
import api, { imageUrl } from './api';
import './profile.css';

export default function Profile({ user, onUserUpdate, onLogout, onNotify }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const formatDate = (value) => {
    if (!value) return 'Never';
    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('avatar', file);
    setUploading(true);
    try {
      const res = await api.post('/auth/avatar', form);
      onUserUpdate(res.data.user);
      onNotify?.('Profile photo updated!', 'success');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not upload photo.', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', { name, phone });
      onUserUpdate(res.data.user);
      setEditing(false);
      onNotify?.('Profile updated successfully!', 'success');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onNotify?.('New passwords do not match.', 'error');
      return;
    }
    setChangingPass(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify?.('Password updated securely!', 'success');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not update password.', 'error');
    } finally {
      setChangingPass(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-page-head">
        <div>
          <h2>My Profile</h2>
          <p>Manage your personal information and account settings.</p>
        </div>
        <button
          type="button"
          className="btn-soft-purple"
          onClick={() => {
            setName(user?.name || '');
            setPhone(user?.phone || '');
            setEditing((v) => !v);
          }}
        >
          {editing ? 'Cancel Edit' : '✎ Edit Profile'}
        </button>
      </div>

      <section className="profile-hero-card">
        <div className="profile-avatar-wrap">
          {user?.avatar ? (
            <img src={imageUrl(user.avatar)} alt={user.name} className="profile-avatar-img" />
          ) : (
            <div className="profile-avatar-fallback">{initials}</div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={handleAvatarChange}
          />
          <button
            type="button"
            className="profile-upload-btn"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? 'Uploading…' : '📷 Change Photo'}
          </button>
        </div>

        <div className="profile-hero-info">
          <div className="profile-name-row">
            <h3>{user?.name}</h3>
            <span className="role-badge">{user?.role === 'admin' ? 'Administrator' : 'Staff Member'}</span>
            <span className={`status-pill ${user?.isActive !== false ? 'active' : 'inactive'}`}>
              {user?.isActive !== false ? '● Active' : '● Inactive'}
            </span>
          </div>
          <p className="profile-email-sub">{user?.email}</p>
          <div className="profile-meta-chips">
            <span>📅 Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
            <span>🕒 Last Login: {formatDate(user?.lastLogin)}</span>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <section className="profile-card">
          <div className="profile-card-head">
            <h4>Personal Information</h4>
          </div>

          {editing ? (
            <form onSubmit={handleProfileSave} className="profile-form">
              <label>
                Full Name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={80}
                />
              </label>
              <label>
                Email Address
                <input value={user?.email || ''} disabled />
              </label>
              <label>
                Phone Number
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  maxLength={30}
                />
              </label>
              <div className="profile-form-actions">
                <button type="submit" className="btn-primary-gradient" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-info-list">
              <div className="profile-info-row">
                <span>Full Name</span>
                <strong>{user?.name || '—'}</strong>
              </div>
              <div className="profile-info-row">
                <span>Email</span>
                <strong>{user?.email || '—'}</strong>
              </div>
              <div className="profile-info-row">
                <span>Phone</span>
                <strong>{user?.phone || 'Not added yet'}</strong>
              </div>
              <div className="profile-info-row">
                <span>Role</span>
                <strong>{user?.role === 'admin' ? 'Administrator' : 'Staff Member'}</strong>
              </div>
              <div className="profile-info-row">
                <span>Account Created</span>
                <strong>
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })
                    : '—'}
                </strong>
              </div>
            </div>
          )}
        </section>

        <section className="profile-card">
          <div className="profile-card-head">
            <h4>Account Security</h4>
          </div>

          <form onSubmit={handlePasswordChange} className="profile-form">
            <label>
              Current Password
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
              />
            </label>
            <label>
              New Password
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
            </label>
            <label>
              Confirm New Password
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                minLength={8}
                required
              />
            </label>
            <div className="profile-form-actions">
              <button type="submit" className="btn-primary-gradient" disabled={changingPass}>
                {changingPass ? 'Updating…' : 'Update Password'}
              </button>
              <button type="button" className="btn-danger-soft" onClick={onLogout}>
                Logout
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
