import DOMPurify from 'dompurify';
import api from '../api';
import useAsync from '../hooks/useAsync';
import ErrorState from './ErrorState';

export default function PageSections({ pathname }) {
  const { data, error, reload } = useAsync(api.getPageSections, [pathname]);
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  return data?.filter(s => s.page === pathname).map(section => <section className="page" key={section.id}>
    <h2 className="section-title">{section.title}</h2>
    <div className="panel prose" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(section.body) }} />
  </section>);
}
