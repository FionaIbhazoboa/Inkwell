import React, { useState, useCallback } from 'react';

let toastFn = null;

export function Toast() {
  const [msg, setMsg] = useState(null);

  toastFn = useCallback((text, duration = 3000) => {
    setMsg(text);
    setTimeout(() => setMsg(null), duration);
  }, []);

  if (!msg) return null;
  return <div className="toast">{msg}</div>;
}

export function toast(text, duration) {
  if (toastFn) toastFn(text, duration);
}
