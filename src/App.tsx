import { useState, useEffect } from 'react';
import { SetupOverlay } from './components/SetupOverlay';
import { PublicPage } from './components/PublicPage';
import { LoginPage } from './components/LoginPage';
import { AdminPage } from './components/AdminPage';
import { Toast, LoadBar, useToast } from './components/ui';
import { getCfg, placesLeft as getPlacesLeft, DEFAULT_CFG } from './lib/data';
import { SB_URL, SB_KEY } from './lib/supabase';
import { applyColor } from './lib/utils';

export default function App() {
  const { toast, showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<'setup' | 'public' | 'login' | 'admin'>('setup');
  
  const [cfg, setCfg] = useState<any>(DEFAULT_CFG);
  const [placesLeft, setPlacesLeft] = useState(0);

  useEffect(() => {
    if (SB_URL && SB_KEY) {
      loadPublicPage();
    }
  }, []);

  const loadPublicPage = async () => {
    setLoading(true);
    try {
      const config = await getCfg();
      setCfg(config);
      applyColor(config.color);
      const left = await getPlacesLeft();
      setPlacesLeft(left);
      setPage('public');
    } catch (e) {
      console.error(e);
      setPage('setup');
    } finally {
      setLoading(false);
    }
  };

  const onSetupComplete = () => {
    loadPublicPage();
  };

  return (
    <>
      <LoadBar loading={loading} />
      
      {page === 'setup' && (
        <SetupOverlay onSetupComplete={onSetupComplete} showToast={showToast} />
      )}
      
      {page === 'public' && (
        <div className="page active">
          <PublicPage 
            cfg={cfg} 
            placesLeft={placesLeft} 
            onAdminClick={() => setPage('login')} 
            showToast={showToast} 
            setLoading={setLoading} 
          />
        </div>
      )}
      
      {page === 'login' && (
        <div className="page active">
          <LoginPage 
            onLogin={() => setPage('admin')} 
            onBack={() => setPage('public')} 
          />
        </div>
      )}
      
      {page === 'admin' && (
        <div className="page active" style={{ minHeight: '100vh', background: 'var(--bg2)' }}>
          <AdminPage 
            cfg={cfg} 
            setCfg={setCfg}
            onLogout={() => { showToast('👋 Déconnecté'); setPage('public'); }} 
            showToast={showToast} 
            setLoading={setLoading} 
          />
        </div>
      )}

      <Toast msg={toast.msg} show={toast.show} />
    </>
  );
}
