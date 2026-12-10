// FincApunte para Windows.
// Es una ventana propia que abre la app web (https://fincapunte.netlify.app/app/), así cada vez que se
// sube la web el programa ya tiene la versión nueva, sin reinstalar. La primera vez necesita internet;
// después la app guarda lo necesario y funciona sin conexión, igual que en el navegador.
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const SIN_CONEXION = path.join(__dirname, 'sin-conexion.html');

const URL_APP = 'https://fincapunte.netlify.app/app/';
const ORIGEN = new URL(URL_APP).origin;
const esDeLaApp = url => typeof url === 'string' && url.startsWith(ORIGEN + '/app/');
const esWeb = url => /^https?:\/\//i.test(url);
const abrirFuera = url => { if (/^(https?|mailto|tel):/i.test(url)) shell.openExternal(url); };

// Una sola ventana: si se abre otra vez, se trae la que ya está
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

function crearVentana() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 960, minHeight: 620,
    title: 'FincApunte', backgroundColor: '#1c3d2b', show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, 'icono.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: true }
  });
  // La app web lo usa para no ofrecer «Instalar» dentro del propio programa
  win.webContents.setUserAgent(win.webContents.getUserAgent() + ' FincApunteEscritorio/' + app.getVersion());
  win.maximize();
  win.once('ready-to-show', () => win.show());

  // Solo se navega dentro de la app; cualquier otra página (la web, WhatsApp, el correo) se abre en el navegador
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (esDeLaApp(url)) { win.loadURL(url); } else { abrirFuera(url); }
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (esDeLaApp(url) || url === pathToFileURL(SIN_CONEXION).href) return;
    e.preventDefault(); abrirFuera(url);
  });
  win.webContents.on('will-redirect', (e, url) => { if (!esDeLaApp(url)) { e.preventDefault(); abrirFuera(url); } });

  // Sin internet la primera vez: pantalla para reintentar
  win.webContents.on('did-fail-load', (_e, codigo, _desc, url, principal) => {
    if (principal && codigo !== -3 && esWeb(url)) win.loadFile(SIN_CONEXION);
  });

  win.loadURL(URL_APP);
}

function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'FincApunte', submenu: [
      { label: 'Recargar', accelerator: 'F5', click: () => win && win.loadURL(URL_APP) },
      { type: 'separator' },
      { label: 'Abrir la web de FincApunte', click: () => shell.openExternal(ORIGEN + '/') },
      { type: 'separator' },
      { role: 'quit', label: 'Salir' }
    ] },
    { label: 'Editar', submenu: [
      { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' },
      { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }
    ] },
    { label: 'Ver', submenu: [
      { role: 'zoomIn', label: 'Ampliar' }, { role: 'zoomOut', label: 'Reducir' }, { role: 'resetZoom', label: 'Tamaño normal' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Pantalla completa' }
    ] }
  ]));
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  // Permisos solo para la app, y solo los que usa
  const permitidos = new Set(['geolocation', 'notifications', 'clipboard-sanitized-write', 'fullscreen', 'media']);
  session.defaultSession.setPermissionRequestHandler((_wc, permiso, cb, detalles) => {
    cb(permitidos.has(permiso) && esDeLaApp(detalles.requestingUrl || ''));
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permiso, origen) => permitidos.has(permiso) && origen === ORIGEN);
  menu();
  crearVentana();
});

app.on('web-contents-created', (_e, contenido) => {
  // Nada de incrustar otras webs ni abrir ventanas nuevas sin control
  contenido.on('will-attach-webview', e => e.preventDefault());
});

app.on('window-all-closed', () => app.quit());
