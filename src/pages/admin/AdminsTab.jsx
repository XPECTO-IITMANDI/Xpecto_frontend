import toast from 'react-hot-toast';
import api from '../../api';
import useAsync from '../../hooks/useAsync';
import ErrorState from '../../components/ErrorState';
import { useAdminError } from './util';

export default function AdminsTab() {
  const { data, error, reload } = useAsync(api.admin.admins, []);
  const fail = useAdminError();

  const remove = async (a) => {
    if (!window.confirm(`Remove admin access for ${a}?`)) return;
    try {
      await api.admin.removeAdmin(a);
      toast.success(`Removed admin access for ${a}`);
      reload();
    } catch (x) {
      fail(x);
    }
  };

  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div>
      <h2>Admin Accounts</h2>
      <div className="panel">
        <h3>🔒 Admin provisioning policy</h3>
        <p className="muted">
          To protect the fest platform, new admin accounts with password credentials can <b>only be created from the backend terminal</b>:
        </p>
        <code className="code-block">
          cd backend<br />
          cargo run -- create-admin &lt;email&gt; &lt;password&gt; [name]
        </code>
        <p className="muted">
          You can also configure <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> in <code>backend/.env</code> for automatic provisioning.
        </p>
      </div>

      {!data ? (
        <div className="skeleton" style={{ height: 80 }} />
      ) : data.length === 0 ? (
        <p>No admins found.</p>
      ) : (
        <ul className="reg-list">
          {data.map((a) => (
            <li key={a} className="panel">
              <div>
                <b>{a}</b>
                {' '}<span className="badge approved">Admin</span>
              </div>
              <button className="link-btn danger" onClick={() => remove(a)}>
                Revoke Admin
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
