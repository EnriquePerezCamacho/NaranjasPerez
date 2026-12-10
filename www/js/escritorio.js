/* FincApunte en el ordenador: activa el diseño de escritorio (css/escritorio.css) en pantallas grandes.
   Dentro de la APK no hace nada. */
(() => {
  if (nativo()) return;

  /* ---------- Volver a la web de presentación (solo en el navegador, en cualquier tamaño) ---------- */
  const WEB = '../';
  const flecha = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  // En el menú ⋮ (móvil y ordenador)
  $('#mVer').insertAdjacentHTML('beforebegin', `<a class="mweb" href="${WEB}">${flecha}Volver a la web de FincApunte</a>`);
  // En la pantalla de entrada
  $('#bienv .bienv-in').insertAdjacentHTML('afterbegin', `<a class="bienv-web" href="${WEB}">${flecha}Volver a la web</a>`);
  const grande = matchMedia('(min-width: 1100px)');
  const esPC = () => document.body.classList.contains('pc');

  /* ---------- Menú lateral: marca, accesos de la finca y atajos ---------- */
  const nav = $('nav');
  nav.insertAdjacentHTML('afterbegin', '<div class="pc-brand"><img src="icon-192.png" alt="" width="30" height="30">FincApunte</div>');
  /* Botón para plegar el menú y dejar más sitio al mapa; se recuerda para la próxima vez */
  $('.pc-brand').insertAdjacentHTML('beforeend', '<button type="button" class="pc-plegar" id="pcPlegar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg></button>');
  const plegar = cerrado => {
    document.body.classList.toggle('nav-cerrado', cerrado);
    const b = $('#pcPlegar'), txt = cerrado ? 'Abrir el menú' : 'Cerrar el menú';
    b.title = txt; b.setAttribute('aria-label', txt); b.setAttribute('aria-expanded', String(!cerrado));
    try { cerrado ? localStorage.setItem('menuCerrado', '1') : localStorage.removeItem('menuCerrado'); } catch (e) {}
    setTimeout(() => map.invalidateSize(), 220);
  };
  $('#pcPlegar').onclick = e => { e.stopPropagation(); plegar(!document.body.classList.contains('nav-cerrado')); };
  let menuCerrado = false; try { menuCerrado = localStorage.getItem('menuCerrado') === '1'; } catch (e) {}
  plegar(menuCerrado);
  const ICO = {
    mEquipo: '<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.8 3 2.6 3.3 5.2"/>',
    mHist: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mInforme: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
    mExport: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    mImport: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    mCuenta: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    mSalir: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'
  };
  const NOM = { mEquipo: 'Equipo', mHist: 'Historial', mInforme: 'Informes', mExport: 'Exportar copia', mImport: 'Importar copia', mCuenta: 'Sincronización', mSalir: 'Cambiar de cuenta' };
  nav.insertAdjacentHTML('beforeend', '<div class="pc-sec">Finca</div>');
  const enlaces = Object.keys(ICO).map(id => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pc-link'; b.dataset.m = id;
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[id]}</svg>${NOM[id]}`;
    b.onclick = e => { e.stopPropagation(); $('#' + id).click(); };
    nav.appendChild(b); return b;
  });
  const copiarOcultos = () => enlaces.forEach(b => { b.hidden = $('#' + b.dataset.m).hidden; });
  new MutationObserver(copiarOcultos).observe($('#menu'), { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  copiarOcultos();
  nav.insertAdjacentHTML('beforeend', `<a class="pc-link pc-web" href="${WEB}">${flecha}Volver a la web</a>`);
  $$('nav > button, nav .pc-link').forEach(b => { if (!b.title) b.title = b.textContent.trim(); });
  nav.insertAdjacentHTML('beforeend', `<div class="pc-pie"><span><kbd>/</kbd>Buscar incidencia</span><span><kbd>N</kbd>Nueva incidencia</span><span><kbd>L</kbd>Ocultar o mostrar la lista</span><span><kbd>Esc</kbd>Cerrar ventana</span><span><kbd>+</kbd><kbd>−</kbd>Acercar o alejar una foto</span></div>`);

  /* ---------- Resumen encima de la lista ---------- */
  const stats = document.createElement('div'); stats.className = 'pc-stats';
  $('#listView').prepend(stats);
  function pintarResumen() {
    const t = vivos('inc');
    const n = { todas: t.length, pendiente: t.filter(i => i.estado === 'pendiente').length, revisar: t.filter(paraRevisar).length, resuelta: t.filter(i => i.estado === 'resuelta').length };
    const caja = (k, txt, cls = '') => `<button type="button" class="${cls}" data-v="${k}" aria-pressed="${filt.estado === k}"><b>${n[k]}</b><span>${txt}</span></button>`;
    stats.innerHTML = caja('todas', 'Total') + caja('pendiente', 'Pendientes') + caja('revisar', 'Para revisar', 'rv') + caja('resuelta', 'Resueltas', 'ok');
  }
  stats.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setEstadoFiltro(b.dataset.v); });

  /* ---------- Lista plegable: botón en el borde para ver el mapa entero; se recuerda ---------- */
  $('#map').insertAdjacentHTML('afterend', '<button type="button" class="pc-lista-btn" id="pcLista"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>Lista</span></button>');
  const ocultarLista = oculta => {
    document.body.classList.toggle('lista-oculta', oculta);
    const b = $('#pcLista'), txt = oculta ? 'Mostrar la lista de incidencias (L)' : 'Ocultar la lista y ver el mapa entero (L)';
    b.title = txt; b.setAttribute('aria-label', txt); b.setAttribute('aria-expanded', String(!oculta));
    try { oculta ? localStorage.setItem('listaOculta', '1') : localStorage.removeItem('listaOculta'); } catch (e) {}
    setTimeout(() => map.invalidateSize(), 60);
  };
  $('#pcLista').onclick = e => { e.stopPropagation(); ocultarLista(!document.body.classList.contains('lista-oculta')); };
  let listaOculta = false; try { listaOculta = localStorage.getItem('listaOculta') === '1'; } catch (e) {}
  ocultarLista(listaOculta);

  /* ---------- Lista y mapa a la vez ---------- */
  const vistaMovil = vista;
  vista = v => {
    if (esPC() && v === 'lista') v = 'mapa';
    vistaMovil(v);
    const junto = esPC() && v === 'mapa';
    document.body.classList.toggle('split', junto);
    if (junto) { $('#listView').hidden = false; renderInc(); }
    setTimeout(() => map.invalidateSize(), 60);
  };
  const renderIncMovil = renderInc;
  renderInc = () => { renderIncMovil(); if (esPC()) { pintarResumen(); marcarSel(); } };

  /* Tarjeta elegida resaltada mientras su punto está abierto en el mapa */
  let selId = null;
  const irAMovil = irA;
  irA = it => { selId = it.id; irAMovil(it); setTimeout(marcarSel, 0); };
  function marcarSel() {
    const orden = [...$$('#cards .card')];
    orden.forEach(c => c.classList.toggle('sel', !!selId && c.dataset.id === selId));
  }
  map.on('popupclose', () => { selId = null; marcarSel(); });
  // Las tarjetas no llevan id: se lo ponemos al crearlas
  new MutationObserver(() => {
    if (!esPC()) return;
    const v = [...$$('#cards .card')];
    const ids = visiblesOrdenados();
    v.forEach((c, i) => { if (ids[i]) c.dataset.id = ids[i]; });
    marcarSel();
  }).observe($('#cards'), { childList: true });
  function visiblesOrdenados() {
    const orden = filt.estado === 'revisar'
      ? (a, b) => a.revisar.localeCompare(b.revisar)
      : (a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.creado || 0) - (a.creado || 0);
    return [...visibles()].sort(orden).map(i => i.id);
  }

  /* ---------- Visor de fotos: botones para acercar y alejar, rueda hacia el ratón y teclado ---------- */
  const ICZ = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  $('#viewer').insertAdjacentHTML('beforeend', `<div class="pc-vzoom" id="pcVZoom" hidden>
    <button type="button" class="vbtn" data-z="out" title="Alejar (−)" aria-label="Alejar">${ICZ('<path d="M6 12h12"/>')}</button>
    <button type="button" class="vbtn" data-z="fit" title="Ver la foto entera (0)" aria-label="Ver la foto entera">${ICZ('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button>
    <button type="button" class="vbtn" data-z="in" title="Acercar (+)" aria-label="Acercar">${ICZ('<path d="M6 12h12M12 6v12"/>')}</button></div>`);
  // Acerca o aleja manteniendo quieto el punto (mx, my) de la pantalla; sin punto, el centro de la foto
  const zoomA = (s, mx, my) => {
    const im = zoom.img; if (!im) return;
    s = Math.max(1, Math.min(6, s));
    if (mx != null) {
      const r = im.getBoundingClientRect(), cx = r.left + r.width / 2 - zoom.x, cy = r.top + r.height / 2 - zoom.y;
      zoom.x = mx - cx - (s / zoom.s) * (mx - cx - zoom.x); zoom.y = my - cy - (s / zoom.s) * (my - cy - zoom.y);
    } else { zoom.x *= s / zoom.s; zoom.y *= s / zoom.s; }
    zoom.s = s; aplicarZoom();
  };
  $('#pcVZoom').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    const z = b.dataset.z; zoomA(z === 'fit' ? 1 : zoom.s * (z === 'in' ? 1.5 : 1 / 1.5));
  });
  $('#viewer').addEventListener('wheel', e => {
    if (!esPC() || !zoom.img) return;
    e.preventDefault(); e.stopImmediatePropagation();
    zoomA(zoom.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY);
  }, { capture: true, passive: false });
  const aplicarZoomMovil = aplicarZoom;
  aplicarZoom = () => {
    aplicarZoomMovil();
    const caja = $('#pcVZoom'); if (!caja) return;
    caja.hidden = !esPC() || !zoom.img;
    caja.querySelector('[data-z="out"]').disabled = caja.querySelector('[data-z="fit"]').disabled = zoom.s <= 1;
    caja.querySelector('[data-z="in"]').disabled = zoom.s >= 6;
  };
  const hint = $('#vZoomHint'), hintMovil = hint.textContent;
  document.addEventListener('keydown', e => {
    if (!esPC() || $('#viewer').hidden || !zoom.img || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomA(zoom.s * 1.5); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomA(zoom.s / 1.5); }
    else if (e.key === '0') { e.preventDefault(); zoomA(1); }
  });

  /* ---------- Pantalla de entrada ---------- */
  $('#bvSub').insertAdjacentHTML('afterend', `<ul class="pc-ventajas">
    <li><span><b>Mapa y lista a la vez</b>Todas las incidencias de la finca a un lado y su sitio exacto en el mapa al otro.</span></li>
    <li><span><b>Fotos y vídeos en grande</b>Revisa con calma lo que tu equipo ha apuntado en el campo.</span></li>
    <li><span><b>Informes y copias</b>Saca el informe en Excel o PDF y guarda copias de seguridad desde el ordenador.</span></li>
  </ul>`);

  /* ---------- Atajos de teclado ---------- */
  document.addEventListener('keydown', e => {
    if (!esPC() || e.ctrlKey || e.metaKey || e.altKey) return;
    const escribiendo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    const abierto = $$('.sheet').some(s => !s.hidden) || !$('#bienv').hidden || !$('#viewer').hidden;
    if (escribiendo || abierto) return;
    if (e.key === '/') { e.preventDefault(); vista('mapa'); if (document.body.classList.contains('lista-oculta')) ocultarLista(false); $('#q').focus(); }
    else if (e.key === 'l' || e.key === 'L') { e.preventDefault(); if (vistaActual === 'mapa') ocultarLista(!document.body.classList.contains('lista-oculta')); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); $('#btnNew').click(); }
  });

  /* Nueva incidencia: en el ordenador abre la ficha sin lanzar la cámara; las fotos se añaden desde ella */
  const nuevaMovil = $('#btnNew').onclick;
  const nuevaPC = () => { vista('mapa'); abrirForm(null); destinoMedia = { arr: ed.fotos, pintar: () => pintarMedia($('#photos'), ed.fotos) }; };

  /* En la entrada, "solo en este móvil" pasa a "solo en este ordenador" */
  const bvLocal = $('#bvLocal');
  const textoLocal = () => { if (esPC() && /móvil/.test(bvLocal.textContent)) bvLocal.textContent = bvLocal.textContent.replace('móvil', 'ordenador'); };
  new MutationObserver(textoLocal).observe(bvLocal, { childList: true, characterData: true, subtree: true });

  /* ---------- Encender o apagar según el ancho ---------- */
  const lblNueva = $('#btnNew span'), txtMovil = lblNueva.textContent;
  function aplicar() {
    const on = grande.matches;
    document.body.classList.toggle('pc', on);
    lblNueva.textContent = on ? 'Nueva incidencia' : txtMovil;
    $('#btnNew').onclick = on ? nuevaPC : nuevaMovil;
    if (on) textoLocal(); else bvLocal.textContent = bvLocal.textContent.replace('ordenador', 'móvil');
    hint.textContent = on ? 'Rueda del ratón o doble clic para acercar · arrastra para moverte' : hintMovil;
    if (!on) { document.body.classList.remove('split'); vistaMovil(vistaActual); }
    else vista(vistaActual === 'lista' ? 'mapa' : vistaActual);
  }
  grande.addEventListener('change', aplicar);
  aplicar();
})();
