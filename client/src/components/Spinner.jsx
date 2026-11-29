export default function Spinner({ className = '' }) {
  return <span className={`spinner${className ? ` ${className}` : ''}`} aria-hidden="true" />;
}
