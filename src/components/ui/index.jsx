import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';
import { initials, toneFor, STATUS, toISODate, parseDate, todayISO, DAYS_SHORT } from '../../lib/format';

export { Icon };

export function Button({ variant = 'primary', size, block, loading, icon, iconRight, children, className = '', ...rest }) {
  const cls = [
    'btn',
    variant !== 'primary' && `btn-${variant}`,
    size && `btn-${size}`,
    block && 'btn-block',
    !children && 'btn-icon',
    loading && 'is-loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading ? <span className="spinner" /> : icon && <Icon name={icon} />}
      {children && <span>{children}</span>}
      {iconRight && !loading && <Icon name={iconRight} />}
    </button>
  );
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Input({ icon, className = '', ...rest }) {
  if (!icon) return <input className={`input ${className}`} {...rest} />;
  return (
    <span className="input-wrap">
      <Icon name={icon} />
      <input className={`input ${className}`} {...rest} />
    </span>
  );
}

export function PasswordInput({ icon = 'lock', className = '', ...rest }) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="input-wrap has-action">
      {icon && <Icon name={icon} />}
      <input className={`input ${icon ? '' : 'no-icon'} ${className}`} {...rest} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="input-action"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        title={visible ? 'Hide password' : 'Show password'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} />
      </button>
    </span>
  );
}

export function Select({ options = [], className = '', ...rest }) {
  return (
    <select className={`select ${className}`} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Textarea(props) {
  return <textarea className="textarea" {...props} />;
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" />
      {label && <span className="switch-label">{label}</span>}
    </label>
  );
}

export function ChipInput({ value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [text, setText] = useState('');
  const add = () => {
    const v = text.trim().replace(/,$/, '');
    if (v && !value.includes(v)) onChange([...value, v]);
    setText('');
  };
  return (
    <div className="chip-input">
      {value.map((v) => (
        <span key={v} className="chip">
          {v}
          <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}>
            <Icon name="x" />
          </button>
        </span>
      ))}
      <input
        value={text}
        placeholder={value.length ? '' : placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={add}
      />
    </div>
  );
}

export function Badge({ tone, children, plain, className = '' }) {
  return <span className={`badge ${tone ? `badge-${tone}` : ''} ${plain ? 'plain' : ''} ${className}`}>{children}</span>;
}

export function StatusBadge({ status, short }) {
  const s = STATUS[status] || { label: status, tone: undefined };
  return (
    <Badge tone={s.tone} className={status === 'pending' ? 'pulse' : ''}>
      {short ? s.short : s.label}
    </Badge>
  );
}

export function Avatar({ name, size, tile, className = '' }) {
  return (
    <span
      className={`avatar ${size ? `avatar-${size}` : ''} ${tile ? 'tile' : ''} ${className}`}
      style={{ '--av': toneFor(name) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Skeleton({ w = '100%', h = 14, r, style }) {
  return <span className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

export function SkeletonCards({ count = 3, height = 220 }) {
  return Array.from({ length: count }, (_, i) => <Skeleton key={i} h={height} r={18} />);
}

export function EmptyState({ icon = 'calendar', title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Alert({ tone = 'info', children, onRetry }) {
  const icon = { error: 'alert', warn: 'alert', success: 'checkCircle', info: 'info' }[tone];
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={icon} />
      <div style={{ flex: 1 }}>{children}</div>
      {onRetry && (
        <button type="button" className="link" onClick={() => onRetry()}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, label, subtitle, children, footer, size }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => ref.current?.querySelector('input,select,textarea,button:not(.modal-x)')?.focus(), 30);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size === 'lg' ? 'modal-lg' : ''}`} role="dialog" aria-modal="true" aria-label={title || label} ref={ref}>
        <div className="modal-head">
          <div style={{ flex: 1 }}>
            {title && <h2>{title}</h2>}
            {subtitle && <p className="muted small" style={{ marginTop: 4 }}>{subtitle}</p>}
          </div>
          <Button variant="ghost" size="sm" icon="x" className="modal-x" aria-label="Close" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Menu({ trigger, children, align = 'right', up = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={`menu ${up ? 'up' : ''} ${className}`}
          style={align === 'left' ? { left: 0, right: 'auto' } : undefined}
          role="menu"
          onClick={(e) => e.target.closest('[data-close]') && setOpen(false)}
        >
          {typeof children === 'function' ? children({ close: () => setOpen(false) }) : children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, danger, ...rest }) {
  return (
    <button type="button" role="menuitem" className={`menu-item ${danger ? 'danger' : ''}`} data-close {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function RowActions({ items }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <Menu
      trigger={({ toggle }) => (
        <Button variant="ghost" size="sm" icon="more" aria-label="Actions" onClick={toggle} />
      )}
    >
      {visible.map((it, i) =>
        it === 'sep' ? (
          <div key={`sep${i}`} className="menu-sep" />
        ) : (
          <MenuItem key={it.label} icon={it.icon} danger={it.danger} onClick={it.onClick} disabled={it.disabled}>
            {it.label}
          </MenuItem>
        )
      )}
    </Menu>
  );
}

export function Tabs({ value, onChange, items }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          role="tab"
          aria-selected={value === it.value}
          className={`tab ${value === it.value ? 'active' : ''}`}
          onClick={() => onChange(it.value)}
        >
          {it.icon && <Icon name={it.icon} width={15} height={15} />}
          {it.label}
          {it.count !== undefined && <span className="tab-count">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow" style={{ marginBottom: 8 }}>{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, sub, dark, loading }) {
  return (
    <div className={`stat ${dark ? 'dark' : ''}`}>
      <div className="stat-label">
        {icon && <Icon name={icon} />}
        {label}
      </div>
      <div className="stat-value">{loading ? <Skeleton w={70} h={34} /> : value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

/**
 * DataTable: columns [{ key, header, render?, sortValue?, className?, width? }]
 */
export function DataTable({ columns, rows, loading, error, onRetry, empty, toolbar, pageSize = 10, rowKey = (r) => r._id || r.id, initialSort }) {
  const [sort, setSort] = useState(initialSort || null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!rows || !sort) return rows || [];
    const col = columns.find((c) => c.key === sort.key);
    const get = col?.sortValue || ((r) => r[sort.key]);
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sort, columns]);

  useEffect(() => {
    setPage(0);
  }, [rows]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = sorted.slice(page * pageSize, page * pageSize + pageSize);

  const toggleSort = (key) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  return (
    <div className="card">
      {toolbar && <div className="table-toolbar">{toolbar}</div>}
      {error ? (
        <div className="card-body">
          <Alert tone="error" onRetry={onRetry}>
            {error}
          </Alert>
        </div>
      ) : loading ? (
        <div className="card-body stack">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} h={36} />
          ))}
        </div>
      ) : !sorted.length ? (
        empty
      ) : (
        <>
          <div className="table-scroll">
            <table className="table table-responsive">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th
                      key={c.key}
                      style={{ width: c.width }}
                      className={c.sortable !== false && c.header ? 'sortable' : ''}
                      onClick={() => c.sortable !== false && c.header && toggleSort(c.key)}
                    >
                      {c.header}
                      {sort?.key === c.key && <span className="sort-ind">{sort.dir === 'asc' ? '↑' : '↓'}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {current.map((r) => (
                  <tr key={rowKey(r)}>
                    {columns.map((c) => (
                      <td key={c.key} data-label={c.header || ''} className={c.className}>
                        {c.render ? c.render(r) : r[c.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sorted.length > pageSize && (
            <div className="table-foot">
              <span className="tnum">
                {page * pageSize + 1} to {Math.min(sorted.length, (page + 1) * pageSize)} of {sorted.length}
              </span>
              <span className="spacer" />
              <Button variant="secondary" size="sm" icon="left" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((p) => p - 1)} />
              <Button variant="secondary" size="sm" icon="right" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Month calendar. isDisabled(dateISO) -> false | 'closed' | true
 */
export function Calendar({ value, onChange, isDisabled, minDate, maxDate, marked = [] }) {
  const id = useId();
  const initial = parseDate(value || minDate || todayISO());
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const today = todayISO();
  const markedSet = useMemo(() => new Set(marked), [marked]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const label = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const canPrev = !minDate || toISODate(new Date(year, month, 0)) >= minDate;
  const canNext = !maxDate || toISODate(new Date(year, month + 1, 1)) <= maxDate;

  return (
    <div className="cal">
      <div className="cal-head">
        <div className="cal-title" id={id}>
          {label}
        </div>
        <Button variant="secondary" size="sm" icon="left" aria-label="Previous month" disabled={!canPrev} onClick={() => setCursor(new Date(year, month - 1, 1))} />
        <Button variant="secondary" size="sm" icon="right" aria-label="Next month" disabled={!canNext} onClick={() => setCursor(new Date(year, month + 1, 1))} />
      </div>
      <div className="cal-grid" role="grid" aria-labelledby={id}>
        {DAYS_SHORT.map((d) => (
          <div key={d} className="cal-dow">
            {d.slice(0, 2)}
          </div>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <div key={`b${i}`} className="cal-blank" />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const iso = toISODate(new Date(year, month, i + 1));
          const outOfRange = (minDate && iso < minDate) || (maxDate && iso > maxDate);
          const dis = outOfRange || (isDisabled ? isDisabled(iso) : false);
          return (
            <button
              key={iso}
              type="button"
              className={`cal-day ${iso === today ? 'today' : ''} ${iso === value ? 'selected' : ''} ${dis === 'closed' ? 'closed' : ''} ${markedSet.has(iso) ? 'has-dot' : ''}`}
              disabled={Boolean(dis)}
              aria-pressed={iso === value}
              aria-label={parseDate(iso).toDateString()}
              onClick={() => onChange(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
