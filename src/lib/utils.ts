export function hex2rgb(h: string) {
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16)
  };
}

export function lch(c: number, p: number) {
  return Math.min(255, Math.round(c + (255 - c) * p / 100));
}

export function colorVariants(hex: string) {
  const { r, g, b } = hex2rgb(hex);
  return {
    light: `rgb(${lch(r, 20)},${lch(g, 20)},${lch(b, 20)})`,
    pale: `rgb(${lch(r, 75)},${lch(g, 75)},${lch(b, 75)})`
  };
}

export function applyColor(hex: string, updatePicker = true) {
  const { light, pale } = colorVariants(hex);
  const root = document.documentElement;
  root.style.setProperty('--gold', hex);
  root.style.setProperty('--gold-light', light);
  root.style.setProperty('--gold-pale', pale);
  
  const bar = document.getElementById('colorBar');
  if (bar) bar.style.background = `linear-gradient(90deg,${hex},${light})`;
  
  if (updatePicker) {
    const pk = document.getElementById('colorPick') as HTMLInputElement;
    if (pk) pk.value = hex;
  }
}

export function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR').format(n) + ' FCFA';
}

export function pad(n: number | string) {
  return String(n).padStart(2, '0');
}
