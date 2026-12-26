export default function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="panel error-state" role="alert">
      <h2>That didn't load</h2><p>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}
