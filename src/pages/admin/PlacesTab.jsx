import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api';
import useAsync from '../../hooks/useAsync';
import CampusMap from '../../components/CampusMap';
import ErrorState from '../../components/ErrorState';
import { KIND_LABELS } from '../../utils';
import { PLACE_CATEGORIES, findPlace, scheduleItems } from '../../lib/places';
import { useAdminError } from './util';

const blank = { id: '', name: '', category: '', description: '', aliases: '', lat: NaN, lng: NaN };

async function loadAll() {
  const [places, events, workshops, pronites, mess] = await Promise.all([
    api.getPlaces(), api.getEvents(), api.getWorkshops(), api.getPronites(), api.getMessOptions(),
  ]);
  return { places, items: scheduleItems({ events, workshops, pronites, mess }) };
}

export default function PlacesTab() {
  const data = useAsync(loadAll, []);
  const fail = useAdminError();
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));

  const places = useMemo(() => data.data?.places || [], [data.data]);
  // Which sessions each place gets, and the venues no place matches yet.
  const { linked, unmatched } = useMemo(() => {
    const linked = new Map(), unmatched = new Map();
    for (const item of data.data?.items || []) {
      const place = findPlace(item.venue, places);
      if (place) linked.set(place.id, [...(linked.get(place.id) || []), item]);
      else if (item.venue?.trim()) unmatched.set(item.venue.trim(), [...(unmatched.get(item.venue.trim()) || []), item]);
    }
    return { linked, unmatched: [...unmatched.entries()] };
  }, [data.data, places]);

  const edit = p => setForm({ ...p, aliases: p.aliases.join(', ') });
  const located = Number.isFinite(form.lat) && Number.isFinite(form.lng);

  const save = async e => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Enter the place\'s name.'); return; }
    if (!located) { toast.error('Click the map where this place is.'); return; }
    const body = { name: form.name.trim(), category: form.category.trim(), description: form.description.trim(), lat: form.lat, lng: form.lng,
      aliases: form.aliases.split(',').map(a => a.trim()).filter(Boolean) };
    setBusy(true);
    try {
      await (form.id ? api.admin.places.update(form.id, body) : api.admin.places.create(body));
      toast.success(form.id ? 'Place updated' : 'Place added');
      setForm(blank); data.reload();
    } catch (x) { fail(x); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${form.name} from the map?`)) return;
    setBusy(true);
    try { await api.admin.places.remove(form.id); toast.success('Place deleted'); setForm(blank); data.reload(); }
    catch (x) { fail(x); } finally { setBusy(false); }
  };

  if (data.error) return <ErrorState message={data.error.message} onRetry={data.reload} />;
  if (!data.data) return <div className="skeleton" style={{ height: 360 }} />;

  return (
    <div>
      <h2>Campus map</h2>
      <p className="muted">Add the buildings participants need to find. Click the map to place a pin, then save. Events, workshops, pronites and messes appear at a place when their venue (or the mess name) contains the place's name or one of its aliases.</p>
      <div className="map-admin">
        <div className="map-frame">
          <CampusMap places={places} selectedId={form.id} draft={form.id ? null : (located ? form : null)}
            onSelect={id => { const p = places.find(x => x.id === id); if (p) edit(p); }}
            onPick={({ lat, lng }) => setForm(f => ({ ...f, lat, lng }))} label="Campus map: click to place a pin" />
          <p className="muted">{located ? `Pin at ${form.lat}, ${form.lng}. Click elsewhere to move it.` : 'Click the map to place a pin.'}</p>
        </div>

        <form className="manga-panel" onSubmit={save}>
          <h3>{form.id ? `Edit ${form.name || 'place'}` : 'New place'}</h3>
          <div className="field"><label htmlFor="place-name">Name</label>
            <input id="place-name" required value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Lecture Theatre Complex" /></div>
          <div className="field"><label htmlFor="place-aliases">Also written as (comma separated)</label>
            <input id="place-aliases" value={form.aliases} onChange={e => set('aliases', e.target.value)} placeholder="e.g. LT, LTC, A-13" /></div>
          <div className="field"><label htmlFor="place-category">Category</label>
            <input id="place-category" list="place-categories" value={form.category} onChange={e => set('category', e.target.value)} />
            <datalist id="place-categories">{PLACE_CATEGORIES.map(c => <option key={c} value={c} />)}</datalist></div>
          <div className="field"><label htmlFor="place-description">Directions or notes</label>
            <textarea id="place-description" rows={2} value={form.description} onChange={e => set('description', e.target.value)} placeholder="e.g. Second floor, next to the library" /></div>
          {form.id && linked.get(form.id)?.length > 0 && <p className="muted">Here: {linked.get(form.id).map(i => i.name).join(', ')}</p>}
          <div className="row-inline">
            <button className="btn-slash" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Save changes' : 'Add place'}</button>
            {(form.id || form.name || located) && <button type="button" className="link-btn" onClick={() => setForm(blank)}>Cancel</button>}
            {form.id && <button type="button" className="link-btn danger" disabled={busy} onClick={remove}>Delete</button>}
          </div>
        </form>
      </div>

      {unmatched.length > 0 && <section>
        <h3>Venues not on the map ({unmatched.length})</h3>
        <p className="muted">Participants can't be guided to these. Add a place, or add the venue text as an alias of an existing place.</p>
        <ul className="map-stops">
          {unmatched.map(([venue, list]) => <li key={venue} className="map-stop">
            <div><strong>{venue}</strong><small>{list.map(i => `${i.name} (${KIND_LABELS[i.kind] || i.kind})`).join(', ')}</small></div>
            <div className="map-stop-actions"><button type="button" className="link-btn" onClick={() => setForm({ ...blank, name: venue })}>Add as place</button></div>
          </li>)}
        </ul>
      </section>}

      <section>
        <h3>Places ({places.length})</h3>
        {places.length === 0 ? <p>No places yet.</p> : <div className="table-wrap"><table className="admin-table">
          <thead><tr><th>Name</th><th>Category</th><th>Aliases</th><th>Linked</th><th /></tr></thead>
          <tbody>{places.map(p => <tr key={p.id}>
            <td>{p.name}</td><td>{p.category}</td><td><small>{p.aliases.join(', ')}</small></td>
            <td>{linked.get(p.id)?.length || 0}</td>
            <td><button type="button" className="link-btn" onClick={() => edit(p)}>Edit</button></td>
          </tr>)}</tbody>
        </table></div>}
      </section>
    </div>
  );
}
