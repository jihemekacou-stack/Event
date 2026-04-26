import { useState, useEffect } from 'react';

export function useToast() {
  const [toast, setToast] = useState<{ msg: string; show: boolean }>({ msg: '', show: false });

  const showToast = (msg: string) => {
    setToast({ msg, show: true });
    setTimeout(() => setToast(t => ({ ...t, show: false })), 2800);
  };

  return { toast, showToast };
}

export function Toast({ msg, show }: { msg: string; show: boolean }) {
  return (
    <div id="toast" className={show ? 'show' : ''}>
      {msg}
    </div>
  );
}

export function LoadBar({ loading }: { loading: boolean }) {
  return (
    <div 
      id="loadBar" 
      style={{ 
        opacity: loading ? 1 : 0, 
        width: loading ? '70%' : '100%',
        transition: loading ? 'width 0.4s ease' : 'width 0.35s ease, opacity 0.35s ease'
      }} 
    />
  );
}
