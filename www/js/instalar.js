/* Instalar FincApunte en el ordenador desde el navegador (Chrome y Edge).
   El navegador avisa con «beforeinstallprompt» cuando se puede instalar; guardamos ese aviso y mostramos
   el botón. No se ofrece en el APK, en el programa de Windows ni si ya está instalada. */
(() => {
  const yaInstalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const enPrograma = /FincApunteEscritorio/.test(navigator.userAgent);
  const enMovil = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
  if (yaInstalada() || enPrograma || (typeof nativo === 'function' && nativo())) return;

  const WEB_EXE = 'https://fincapunte.netlify.app/instalar.html#ordenador';
  let aviso = null;
  const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M12 7v6M9.5 10.5 12 13l2.5-2.5"/></svg>';

  // Ventana con la explicación: se abre al pulsar el botón o al llegar desde la web con ?instalar
  document.body.insertAdjacentHTML('beforeend', `
    <div class="inst-capa" id="instCapa" hidden>
      <div class="inst-caja" role="dialog" aria-modal="true" aria-labelledby="instTit">
        <img src="icon-192.png" alt="" width="64" height="64">
        <h2 id="instTit">Instalar FincApunte en este ordenador</h2>
        <p id="instTxt">Tendrás FincApunte en el escritorio y en el menú de inicio, en su propia ventana. Se actualiza sola.</p>
        <div class="inst-btns">
          <button type="button" class="btn primary" id="instSi">Instalar</button>
          <button type="button" class="btn" id="instNo">Ahora no</button>
        </div>
        <p class="inst-nota" id="instNota" hidden></p>
      </div>
    </div>`);
  const capa = document.getElementById('instCapa'), si = document.getElementById('instSi'), nota = document.getElementById('instNota');

  const pintarNota = () => {
    const edge = /Edg\//.test(navigator.userAgent), chrome = /Chrome\//.test(navigator.userAgent) && !edge;
    if (aviso) { nota.hidden = true; si.hidden = false; return; }
    si.hidden = true; nota.hidden = false;
    nota.innerHTML = (chrome || edge)
      ? `Pulsa el icono de instalar <b>${ICO}</b> que sale a la derecha de la barra de direcciones${edge ? ' (en Edge, también desde el menú «…» › Aplicaciones)' : ''}.`
      : `Este navegador no permite instalarla. Ábrela en <b>Chrome</b> o <b>Edge</b>, o <a href="${WEB_EXE}" target="_blank" rel="noopener">descarga el programa para Windows</a>.`;
  };
  const abrir = () => { pintarNota(); capa.hidden = false; (aviso ? si : document.getElementById('instNo')).focus(); };
  const cerrar = () => { capa.hidden = true; };

  si.onclick = async () => {
    if (!aviso) return;
    aviso.prompt();
    try { await aviso.userChoice; } catch (e) {}
    aviso = null; cerrar(); mostrar(false);
  };
  document.getElementById('instNo').onclick = cerrar;
  capa.addEventListener('click', e => { if (e.target === capa) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !capa.hidden) cerrar(); });

  // Botones en el menú: en el lateral del ordenador y en el menú de tres puntos
  const mostrar = on => document.querySelectorAll('.js-instalar').forEach(b => { b.hidden = !on; });
  const boton = clase => { const b = document.createElement('button'); b.type = 'button'; b.className = clase + ' js-instalar'; b.hidden = true; b.innerHTML = ICO + 'Instalar en el ordenador'; b.onclick = () => { document.getElementById('menu').hidden = true; abrir(); }; return b; };
  const salir = document.getElementById('mSalir');
  if (salir) salir.insertAdjacentElement('beforebegin', boton('mi minst'));
  const ponerEnLateral = () => {
    const web = document.querySelector('nav .pc-web');
    if (web && !document.querySelector('nav .js-instalar')) { const b = boton('pc-link pc-inst'); b.title = 'Instalar en el ordenador'; web.insertAdjacentElement('beforebegin', b); }
  };
  ponerEnLateral(); setTimeout(ponerEnLateral, 0);

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); aviso = e;
    if (!enMovil()) mostrar(true);
    if (!capa.hidden) pintarNota();
  });
  window.addEventListener('appinstalled', () => { aviso = null; mostrar(false); cerrar(); });

  // Desde la web: app/?instalar abre la explicación directamente
  if (/[?&]instalar\b/.test(location.search)) {
    history.replaceState(null, '', location.pathname + location.hash);
    setTimeout(abrir, 600);
  }
})();
