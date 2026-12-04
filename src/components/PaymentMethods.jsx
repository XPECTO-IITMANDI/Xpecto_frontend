import toast from 'react-hot-toast';
import { PAY_METHODS } from '../config/accommodation';
import { fmtMoney } from '../utils';
import api from '../api';
import useAsync from '../hooks/useAsync';
import ErrorState from './ErrorState';

const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast.success(`${what} copied`)).catch(() => toast.error('Could not copy. Select it manually.'));

function Row({ label, value }) {
  return (<><dt>{label}</dt><dd>{value}</dd><button type="button" className="link-btn" onClick={() => copy(value, label)}>Copy</button></>);
}

/**
 * Shared payment-method picker + payment details (UPI QR / NEFT-RTGS / Cheque).
 * Used by accommodation, events, workshops and mess so every payment looks the same.
 * Props: method ('upi' | 'neft' | 'cheque'), onMethod(id), amount.
 */
export default function PaymentMethods({ method, onMethod, amount }) {
  const { data, error, loading, reload } = useAsync(api.getPaymentInfo);
  if (loading) return <p role="status">Loading payment details…</p>;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return <p>Payment details have not been published yet.</p>;
  return (
    <>
      <p className="amount">Amount: {fmtMoney(amount)}</p>
      <div className="pay-tabs" role="tablist" aria-label="Payment method">
        {PAY_METHODS.map(p => <button key={p.id} type="button" role="tab" aria-selected={method === p.id} className={`chip ${method === p.id ? 'on' : ''}`} onClick={() => onMethod(p.id)}>{p.label}</button>)}
      </div>

      {method === 'upi' && (
        <>
          {data.qrImageUrl && <img className="qr stay-qr" src={data.qrImageUrl} alt="UPI payment QR code" />}
          {data.upiId && <dl className="bank-list"><Row label="UPI ID" value={data.upiId} /></dl>}
        </>
      )}
      {data.note && <p className="muted pay-note" style={{whiteSpace:'pre-line'}}>{data.note}</p>}
      <p className="muted pay-note">Pay the exact amount, then continue. Keep your payment receipt or screenshot ready.</p>
    </>
  );
}
