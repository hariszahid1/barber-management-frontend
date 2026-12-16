import { Link } from 'react-router-dom';
import { Icon } from '../components/ui';
import { Brand } from '../layouts/PublicLayout';

export default function AuthArt({ title, caption, features = [] }) {
  return (
    <aside className="auth-art">
      <Link to="/" aria-label="ClipBook home">
        <Brand dark size={40} />
      </Link>
      <div className="pole" aria-hidden="true" />
      <div className="quote">
        <p dangerouslySetInnerHTML={{ __html: title }} />
        {caption && <span>{caption}</span>}
        {features.length > 0 && (
          <div className="feature-list">
            {features.map((f) => (
              <div key={f}>
                <Icon name="check" />
                {f}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
