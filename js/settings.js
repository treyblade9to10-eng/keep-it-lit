// Pause menu, settings (sound, look speed, vibration) and the buzz helper.
const $ = id => document.getElementById(id), SFX = window.SFX;
export const opt = { vol: 1, look: 1, buzz: true }, CAN_BUZZ = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
try { const o = JSON.parse(localStorage.kil_opt || '{}'); if (o.vol >= 0 && o.vol <= 1) opt.vol = o.vol; if (o.look >= 0.4 && o.look <= 2) opt.look = o.look; if (typeof o.buzz === 'boolean') opt.buzz = o.buzz; } catch {}
SFX.volume(opt.vol);
// iPhones have no vibration for web pages, so this quietly does nothing there
export const buzz = p => { if (CAN_BUZZ && opt.buzz) try { navigator.vibrate(p); } catch {} };
export function createPause({ can, lock, phone, onPause }) {
  const P = { on: false }, el = $('pause'), save = () => { try { localStorage.kil_opt = JSON.stringify(opt); } catch {} };
  const vol = $('vol'), look = $('look'), bz = $('buzz'), show = () => { vol.value = Math.round(opt.vol * 100); look.value = Math.round(opt.look * 100); bz.textContent = `Vibration: ${opt.buzz ? 'On' : 'Off'}`; };
  bz.style.display = CAN_BUZZ ? '' : 'none';
  vol.addEventListener('input', () => { opt.vol = vol.value / 100; SFX.volume(opt.vol); save(); }); look.addEventListener('input', () => { opt.look = look.value / 100; save(); });
  bz.addEventListener('click', () => { opt.buzz = !opt.buzz; save(); show(); buzz(60); });
  P.pause = () => { if (P.on || !can()) return; P.on = true; onPause(); show(); el.style.display = 'flex'; SFX.sleep(true); buzz(0); if (document.pointerLockElement) document.exitPointerLock(); };
  P.resume = () => { if (!P.on) return; P.on = false; el.style.display = 'none'; SFX.sleep(false); if (!phone) lock(); };
  $('resume').addEventListener('click', P.resume); $('pbtn').style.display = phone ? 'flex' : 'none';
  $('pbtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); P.pause(); });
  addEventListener('keydown', e => { if (e.repeat || e.code !== 'Escape' && e.code !== 'KeyP') return; P.on ? P.resume() : P.pause(); });
  // Esc lets go of the mouse without sending a key press, so watch for the mouse coming free
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) P.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) P.pause(); });
  return P;
}
