import { useState } from 'react';
import { SQL_SCHEMA } from '../lib/data';
import { setCredentials, SB_URL, SB_KEY } from '../lib/supabase';

export function SetupOverlay({ onSetupComplete, showToast }: { onSetupComplete: () => void, showToast: (msg: string) => void }) {
  const [url, setUrl] = useState(SB_URL);
  const [key, setKey] = useState(SB_KEY);
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);

  const copySql = () => {
    navigator.clipboard.writeText(SQL_SCHEMA)
      .then(() => showToast('📋 SQL copié !'))
      .catch(() => {});
  };

  const doSetup = async () => {
    setError('');
    const cleanUrl = url.trim().replace(/\/$/, '');
    const cleanKey = key.trim();
    if (!cleanUrl || !cleanKey) {
      setError('⚠️ Veuillez remplir les deux champs.');
      return;
    }

    setTesting(true);
    try {
      const res = await fetch(`${cleanUrl}/rest/v1/ev_config?id=eq.1&select=id`, {
        method: 'GET',
        headers: {
          'apikey': cleanKey,
          'Authorization': 'Bearer ' + cleanKey,
          'Accept': 'application/json'
        }
      });
      if (res.status === 401) throw new Error('Clé invalide (401 Unauthorized).\nVérifiez votre clé anon.');
      if (res.status === 404) throw new Error("Table introuvable (404).\nExécutez d'abord le SQL de l'étape 1.");
      if (!res.ok) throw new Error(`Erreur HTTP ${res.status} : ${res.statusText}`);
      
      setCredentials(cleanUrl, cleanKey);
      onSetupComplete();
    } catch (e: any) {
      setError('❌ ' + e.message);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="setup-overlay">
      <div className="setup-card">
        <div className="setup-logo">🗄️</div>
        <h2 className="setup-title">Connexion Supabase</h2>
        <p className="setup-sub">Connectez votre base de données en 2 étapes simples</p>
        
        <div className="setup-step">
          <div className="step-head"><div className="step-num">1</div>Exécutez ce SQL dans Supabase → SQL Editor</div>
          <div className="sql-box">
            <button className="sql-copy" onClick={copySql}>📋 Copier</button>
            <pre className="sql-pre">{SQL_SCHEMA}</pre>
          </div>
        </div>
        
        <div className="setup-step">
          <div className="step-head"><div className="step-num">2</div>Entrez vos identifiants Supabase</div>
          <div style={{ marginTop: 10 }}>
            <div className="form-group">
              <label className="form-label">URL du projet <span style={{ textTransform: 'none', fontSize: 11 }}>(Settings → API → Project URL)</span></label>
              <input type="url" className="form-input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://xxxxxxxxxxxx.supabase.co" />
            </div>
            <div className="form-group">
              <label className="form-label">Clé anon publique <span style={{ textTransform: 'none', fontSize: 11 }}>(Settings → API → anon / public)</span></label>
              <input type="text" className="form-input" value={key} onChange={e => setKey(e.target.value)} placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." />
            </div>
            {error && <div className="setup-error" style={{ display: 'block' }}>{error}</div>}
            <button className="btn-login" onClick={doSetup} disabled={testing}>
              {testing ? '⏳ Test en cours…' : '🔌 Tester et se connecter →'}
            </button>
          </div>
        </div>
        <p className="setup-note">🔒 Vos identifiants sont stockés localement dans votre navigateur</p>
      </div>
    </div>
  );
}
