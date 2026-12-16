import { useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import { Avatar, Icon, Menu, MenuItem } from './ui';

export default function UserMenu({ compact }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const accountPath = user.role === 'barber' ? '/barber/profile' : user.role === 'admin' ? '/admin/account' : '/account';

  return (
    <Menu
      trigger={({ toggle }) => (
        <button type="button" className="user-btn" onClick={toggle} aria-label="Account menu">
          <Avatar name={user.name} size="sm" />
          {!compact && <span className="hide-sm">{user.name.split(' ')[0]}</span>}
          <Icon name="down" />
        </button>
      )}
    >
      <div className="menu-head">
        <strong>{user.name}</strong>
        <div className="muted small">{user.email}</div>
      </div>
      <div className="menu-sep" />
      <MenuItem icon="grid" onClick={() => navigate(homeFor(user))}>
        {user.role === 'customer' ? 'My appointments' : 'Dashboard'}
      </MenuItem>
      {user.role === 'customer' && (
        <MenuItem icon="search" onClick={() => navigate('/barbers')}>
          Find a barber
        </MenuItem>
      )}
      <MenuItem icon="user" onClick={() => navigate(accountPath)}>
        Account settings
      </MenuItem>
      <div className="menu-sep" />
      <MenuItem
        icon="logout"
        onClick={() => {
          logout();
          navigate('/');
        }}
      >
        Sign out
      </MenuItem>
    </Menu>
  );
}
