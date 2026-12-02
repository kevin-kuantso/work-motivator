'use strict';

const { contextBridge, ipcRenderer } = require('electron');
const widget = process.argv.includes('--work-motivator-widget');

contextBridge.exposeInMainWorld('workMotivatorDesktop', {
  widget,
  openWidget: () => ipcRenderer.invoke('widget:open'),
  closeWidget: () => ipcRenderer.invoke('widget:close'),
  focusMain: () => ipcRenderer.invoke('widget:focus-main'),
  reportMeasure: (size) => ipcRenderer.send('widget:measure', size),
  requestPreviewFit: (scale) => ipcRenderer.send('desktop:request-preview-fit', { scale }),
  previewSize: (size) => ipcRenderer.send('widget:preview-size', size),
  onWidgetBounds: (listener) => ipcRenderer.on('widget:bounds', (_event, value) => listener(value)),
  loginItem: { get: () => ipcRenderer.invoke('login-item:get'), set: (enabled) => ipcRenderer.invoke('login-item:set', Boolean(enabled)), onChange: (listener) => ipcRenderer.on('login-item:changed', (_event, value) => listener(value)) },
  openSettings: () => ipcRenderer.invoke('main:open-settings'),
  onOpenSettings: (listener) => ipcRenderer.on('desktop:open-settings', () => listener()),
});

window.addEventListener('DOMContentLoaded', () => {
  if (!widget) {
    // Keep the web build's normal flow, but route its PiP action to the native widget.
    document.addEventListener('click', (event) => {
      const button = event.target.closest?.('#btn-float');
      if (!button || button.disabled) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      ipcRenderer.invoke('widget:open');
    }, true);
    const reportState = () => {
      const value = localStorage.getItem('work-motivator-v1');
      if (typeof value === 'string') ipcRenderer.send('desktop:state', value);
    };
    window.addEventListener('load', reportState, { once: true });
    document.addEventListener('change', () => setTimeout(reportState, 0), true);
    // The native widget may be closed (or not exist after a relaunch).  In that
    // state, measure a small-card clone in the main renderer so its next open
    // and its main-page preview use the same natural content size.
    const measureMainCard = ({ reason = 'measure', width, scale } = {}) => {
      const card = document.querySelector('#status-card');
      if (!card || !Number.isFinite(width) || width <= 0) return;
      const clone = card.cloneNode(true);
      for (const node of [clone, ...clone.querySelectorAll('[id]')]) node.removeAttribute('id');
      clone.dataset.size = 'sm';
      clone.setAttribute('aria-hidden', 'true');
      clone.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:-99999px;top:0;width:${Math.round(width)}px;height:auto;min-height:0;`;
      document.body.append(clone);
      const measured = { width: Math.ceil(clone.scrollWidth), height: Math.ceil(Math.max(clone.getBoundingClientRect().height, clone.scrollHeight)) };
      clone.remove();
      ipcRenderer.send('widget:measure', { measured, reason, scale });
    };
    ipcRenderer.on('desktop:measure-main-card', (_event, request) => measureMainCard(request));
    let lastChange = 0;
    const reportMainChange = () => {
      const now = Date.now();
      if (now - lastChange < 80) return;
      lastChange = now;
      ipcRenderer.send('desktop:main-card-changed');
    };
    const watchMainCard = () => {
      const card = document.querySelector('#status-card');
      if (!card) return requestAnimationFrame(watchMainCard);
      new ResizeObserver(reportMainChange).observe(card);
      reportMainChange();
    };
    requestAnimationFrame(watchMainCard);
    return;
  }
  document.documentElement.dataset.desktopWidget = 'true';
  const style = document.createElement('style');
  style.textContent = `
    html[data-desktop-widget] body { margin:0; min-width:0; overflow:auto; }
    html[data-desktop-widget] .app-header, html[data-desktop-widget] .main-panel, html[data-desktop-widget] .float-control, html[data-desktop-widget] #card-slot > :not(#status-card) { display:none !important; }
    html[data-desktop-widget] .app, html[data-desktop-widget] .card-col, html[data-desktop-widget] #card-slot { display:block !important; width:auto !important; min-height:0 !important; padding:0 !important; }
    html[data-desktop-widget] #status-card { border-radius:0; min-height:0 !important; }
    html[data-desktop-widget] .desktop-widget-toolbar { position:fixed; top:8px; right:8px; z-index:2147483000; display:flex; gap:4px; padding:4px; border-radius:999px; background:rgba(255,255,255,.9); box-shadow:0 1px 4px rgba(0,0,0,.18); opacity:0; transition:opacity .15s ease; }
    html[data-desktop-widget] body:hover .desktop-widget-toolbar, html[data-desktop-widget] .desktop-widget-toolbar:focus-within { opacity:1; }
    html[data-desktop-widget] .desktop-widget-btn { display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; padding:0; border:0; border-radius:999px; background:transparent; color:#5b392a; font:13px/1 system-ui,sans-serif; cursor:pointer; }
    html[data-desktop-widget] .desktop-widget-btn:hover { background:rgba(240,138,96,.18); }
    html[data-desktop-widget] .desktop-widget-btn:focus-visible { outline:2px solid #f08a60; outline-offset:1px; }
    html[data-desktop-widget] .desktop-widget-drag { cursor:grab; touch-action:none; }
    html[data-desktop-widget] .desktop-widget-drag:active { cursor:grabbing; }
    @media (prefers-reduced-motion: reduce) { html[data-desktop-widget] .desktop-widget-toolbar { transition:none; } }
  `;
  document.head.append(style);
  const card = document.querySelector('#status-card');
  if (card) card.dataset.size = 'sm';
  const toolbar = document.createElement('div');
  toolbar.className = 'desktop-widget-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  const makeButton = (className, glyph) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `desktop-widget-btn ${className}`;
    button.textContent = glyph;
    return button;
  };
  const drag = makeButton('desktop-widget-drag', '⠿');
  const focus = makeButton('desktop-widget-focus', '↗');
  const close = makeButton('desktop-widget-close', '×');
  const updateLabels = () => {
    const cn = document.documentElement.lang === 'zh-CN';
    const labels = cn ? ['拖动移动小窗', '显示主窗口', '关闭小窗'] : ['拖曳移動小窗', '顯示主視窗', '關閉小窗'];
    toolbar.setAttribute('aria-label', labels[0]);
    [drag, focus, close].forEach((button, i) => { button.title = labels[i]; button.setAttribute('aria-label', labels[i]); });
  };
  updateLabels();
  new MutationObserver(updateLabels).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  toolbar.append(drag, focus, close);
  document.body.append(toolbar);
  let dragPointer = null;
  drag.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || dragPointer !== null) return;
    dragPointer = event.pointerId;
    try { drag.setPointerCapture(event.pointerId); } catch {}
    ipcRenderer.send('widget:drag-start', { screenX:event.screenX, screenY:event.screenY });
    event.preventDefault();
  });
  const endDrag = () => { if (dragPointer !== null) { dragPointer = null; ipcRenderer.send('widget:drag-end'); } };
  window.addEventListener('pointermove', (event) => {
    if (event.pointerId === dragPointer) ipcRenderer.send('widget:drag-move', { screenX:event.screenX, screenY:event.screenY });
  });
  window.addEventListener('pointerup', (event) => { if (event.pointerId === dragPointer) endDrag(); });
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('lostpointercapture', endDrag);
  window.addEventListener('blur', endDrag);
  focus.addEventListener('click', () => ipcRenderer.invoke('widget:focus-main'));
  close.addEventListener('click', () => ipcRenderer.invoke('widget:close'));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') ipcRenderer.invoke('widget:close'); });
  const report = () => {
    const card = document.querySelector('#status-card');
    if (card) ipcRenderer.send('widget:measure', { width: Math.ceil(card.scrollWidth), height: Math.ceil(card.scrollHeight) });
  };
  new ResizeObserver(report).observe(document.documentElement);
  setTimeout(report, 0);
  ipcRenderer.on('desktop:measure-widget-content', (_event, { reason = 'content', scale } = {}) => {
    const card = document.querySelector('#status-card');
    if (card) ipcRenderer.send('widget:measure', { measured: { width: Math.ceil(card.scrollWidth), height: Math.ceil(card.scrollHeight) }, reason, scale });
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('.card-gear')) { event.preventDefault(); ipcRenderer.invoke('widget:focus-main'); }
  }, true);
});
