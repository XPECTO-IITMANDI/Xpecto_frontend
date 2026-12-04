import api from '../../api';
import CrudTab from './CrudTab';

const fields = [
  { path: 'name', label: 'Item name', required: true },
  { path: 'imageUrl', label: 'Product photo', type: 'image', hint: 'Recommended: 800 x 1000 px (portrait).' },
  { path: 'description', label: 'Description', type: 'textarea' },
];

const load = async () => Object.entries(await api.getMerchandise()).map(([id, item]) => ({ ...item, id }));
const resource = {
  create: item => api.admin.merchandise.save(crypto.randomUUID(), item),
  update: api.admin.merchandise.save,
  remove: api.admin.merchandise.remove,
};

export default function MerchandiseTab() {
  return <CrudTab title="Merchandise" load={load} resource={resource} fields={fields}
    blank={{ name: '', imageUrl: '', description: '' }} label={item => item.name} />;
}
