import Logo from './Logo';
import Spinner from './Spinner';

export default function PageLoader({ label = 'Проверяем доступ…' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader__brand">
        <Logo />
      </div>
      <Spinner />
      <p>{label}</p>
    </div>
  );
}
