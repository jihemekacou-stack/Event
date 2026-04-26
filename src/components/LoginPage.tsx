import { useState } from 'react';
import { ADMIN_PW } from '../lib/data';

interface Props {
  onLogin: () => void;
  onBack: () => void;
}

export function LoginPage({ onLogin, onBack }: Props) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState(false);

  const doLogin = () => {
    if (pw === ADMIN_PW) {
      setError(false);
      onLogin();
    } else {
      setError(true);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon">🔐</div>
        <h2 className="login-title">Accès Admin</h2>
        <p className="login-sub">Connectez-vous pour gérer vos réservations</p>
        
        {error && <div className="login-error" style={{ display: 'block' }}>Mot de passe incorrect.</div>}
        
        <div className="form-group" style={{ textAlign: 'left' }}>
          <label className="form-label">Mot de passe</label>
          <input 
            type="password" 
            className="form-input" 
            value={pw} 
            onChange={e => setPw(e.target.value)} 
            placeholder="••••••••" 
            onKeyDown={e => e.key === 'Enter' && doLogin()} 
          />
        </div>
        
        <button className="btn-login" onClick={doLogin}>Connexion →</button>
        <br /><br />
        <button className="btn-secondary" onClick={onBack}>← Retour au site</button>
      </div>
    </div>
  );
}
