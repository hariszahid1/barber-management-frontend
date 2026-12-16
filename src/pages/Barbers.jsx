import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import useApi from '../hooks/useApi';
import BarberCard from '../components/BarberCard';
import { Alert, Button, EmptyState, Input, Select, SkeletonCards } from '../components/ui';
import { openStatus } from '../lib/format';

export default function Barbers() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const city = params.get('city') || '';
  const sort = params.get('sort') || 'recommended';
  const openOnly = params.get('open') === '1';

  const { data, loading, error, reload } = useApi(
    () => api.get('/barbers', { params: { q: params.get('q') || undefined, city: city || undefined } }).then((r) => r.data),
    [params.get('q'), city]
  );

  // Latest params for the debounce timer: a city/sort picked within 300 ms must not be overwritten
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Debounce search text into the URL
  useEffect(() => {
    const t = setTimeout(() => {
      const current = paramsRef.current;
      const next = new URLSearchParams(current);
      if (q.trim()) next.set('q', q.trim());
      else next.delete('q');
      if (next.toString() !== current.toString()) setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    let out = data?.barbers || [];
    if (openOnly) out = out.filter((b) => openStatus(b.workingHours).open);
    if (sort === 'price') out = [...out].sort((a, b) => (a.priceFrom ?? 1e9) - (b.priceFrom ?? 1e9));
    if (sort === 'name') out = [...out].sort((a, b) => a.shopName.localeCompare(b.shopName));
    return out;
  }, [data, sort, openOnly]);

  const hasFilters = params.get('q') || city || openOnly;

  return (
    <div className="container" style={{ paddingTop: 40 }}>
      <div className="page-head">
        <div>
          <div className="eyebrow">Find a barber</div>
          <h1 style={{ marginTop: 8 }}>{city ? `Barbers in ${city}` : 'Every chair, one place'}</h1>
          <p>Compare shops, services and prices. Tap a shop to see live openings.</p>
        </div>
      </div>

      <div className="card" style={{ padding: 14, marginBottom: 24 }}>
        <div className="row wrap">
          <div style={{ flex: '1 1 260px' }}>
            <Input icon="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shop, barber or service" aria-label="Search" />
          </div>
          <div style={{ flex: '0 1 180px' }}>
            <Select
              aria-label="City"
              value={city}
              onChange={(e) => setParam('city', e.target.value)}
              options={[{ value: '', label: 'All cities' }, ...(data?.cities || []).map((c) => ({ value: c, label: c }))]}
            />
          </div>
          <div style={{ flex: '0 1 190px' }}>
            <Select
              aria-label="Sort"
              value={sort}
              onChange={(e) => setParam('sort', e.target.value === 'recommended' ? '' : e.target.value)}
              options={[
                { value: 'recommended', label: 'Recommended' },
                { value: 'price', label: 'Lowest price' },
                { value: 'name', label: 'Name A to Z' },
              ]}
            />
          </div>
          <Button variant={openOnly ? 'primary' : 'secondary'} icon="clock" onClick={() => setParam('open', openOnly ? '' : '1')}>
            Open today
          </Button>
        </div>
      </div>

      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : (
        <>
          {!loading && (
            <p className="muted small" style={{ marginBottom: 14 }}>
              {list.length} {list.length === 1 ? 'shop' : 'shops'}
              {hasFilters ? ' match your filters' : ''}
            </p>
          )}
          <div className="barber-grid stagger">
            {loading ? (
              <SkeletonCards count={6} height={290} />
            ) : list.length ? (
              list.map((b) => <BarberCard key={b.id} barber={b} />)
            ) : (
              <div className="card" style={{ gridColumn: '1 / -1' }}>
                <EmptyState
                  icon="search"
                  title="No barbers found"
                  action={
                    hasFilters && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setQ('');
                          setParams({}, { replace: true });
                        }}
                      >
                        Clear filters
                      </Button>
                    )
                  }
                >
                  Try a different search term or city.
                </EmptyState>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
