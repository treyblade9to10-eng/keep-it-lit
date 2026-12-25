// Desktop app. Plays the bundled copy of the game, no internet needed.
const { app, BrowserWindow, protocol, net, shell, Menu, session } = require('electron'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, 'www');
protocol.registerSchemesAsPrivileged([{ scheme: 'kil', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('force_high_performance_gpu');
let win; if (!app.requestSingleInstanceLock()) app.quit(); app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('kil', q => { const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url).pathname))); if (f !== ROOT && !f.startsWith(ROOT + path.sep)) return new Response('', { status: 403 }); return net.fetch(pathToFileURL(f).href); });
  session.defaultSession.setPermissionRequestHandler((w, p, ok) => ok(p === 'pointerLock' || p === 'fullscreen'));
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 640, minHeight: 400, backgroundColor: '#000000', title: 'Keep It Lit', show: false, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setUserAgent(win.webContents.getUserAgent() + ' KeepItLitApp');
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  const ext = u => { if (/^https:\/\//.test(u)) shell.openExternal(u); }; win.webContents.setWindowOpenHandler(({ url }) => { ext(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('kil://')) { e.preventDefault(); ext(u); } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); }); win.loadURL('kil://game/index.html');
  if (process.env.KIL_TEST) setTimeout(async () => { console.log('TEST', win.webContents.getURL(), await win.webContents.executeJavaScript('JSON.stringify([!!window.READY,!!window.HOME,!document.getElementById("ga"),navigator.userAgent.includes("KeepItLitApp")])')); app.quit(); }, 20000);
});
app.on('window-all-closed', () => app.quit());
