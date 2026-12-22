/* ============================================================
   extras8.js — HUD joylashuvi va boshqaruv tugmalarini tartibga solish
   - Tugmalar bir-biriga tegib/halaqit bermaydi (landscape telefonlar uchun)
   - Chap HUD panellari bitta ustunda chiroyli joylashadi
   - Klaviatura kiritish oynasida o'yin tugmalari ishlamaydi
   Asosiy o'yin kodini o'zgartirmaydi, oxirida ishlaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X8_LOADED) return;
  window.__X8_LOADED = true;

  var css = [
    /* Umumiy HUD */
    '#game-hud{padding:calc(6px + env(safe-area-inset-top,0px)) calc(8px + env(safe-area-inset-right,0px)) calc(6px + env(safe-area-inset-bottom,0px)) calc(8px + env(safe-area-inset-left,0px))!important}',
    '#game-hud .hud-top{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;width:100%;min-width:0}',
    '#game-hud .hud-top-left{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-width:0;flex:1 1 auto;overflow:hidden}',
    '#game-hud .hud-top-right{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;flex:0 0 auto;min-width:0}',
    '#game-hud .hud-top .beylik-panel{padding:2px 6px!important;font-size:9.5px!important;gap:5px!important;line-height:1.25!important;flex-shrink:0}',
    '#game-hud .hud-top .beylik-panel .text-xs{font-size:9.5px!important}',
    '#hud-location{display:inline-block;max-width:92px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}',
    '#hud-mode-tag{font-size:9px!important}',
    '#game-hud #hud-hp-bar{width:46px!important}',
    '#game-hud .hud-top-left .min-w-\\[90px\\]{min-width:68px!important}',
    '#quest-box{max-width:130px!important;padding:2px 6px!important;font-size:9.5px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#game-hud .hud-top-right>div:not(#quest-box){display:flex;align-items:center;gap:4px;flex-shrink:0}',
    '#game-hud #btn-cam-toggle, #game-hud #btn-sound-toggle, #game-hud #btn-fullscreen-hud, #game-hud #btn-map, #game-hud .hud-top-right .beylik-btn{width:27px!important;height:27px!important;padding:0!important;display:inline-flex!important;align-items:center;justify-content:center;font-size:12px!important;line-height:1!important;flex:0 0 auto}',
    '#btn-sound-toggle+button, #btn-cam-toggle+button{width:27px!important;height:27px!important;padding:0!important;font-size:12px!important}',

    /* Pastki qator: joystik, menyu va jang tugmalari */
    '#game-hud .hud-bottom{display:flex;align-items:flex-end;justify-content:space-between;width:100%;gap:6px}',
    '#game-hud .hud-joy{flex:0 0 auto;padding:0 0 2px 0!important}',
    '#joystick-zone{width:86px!important;height:86px!important}',
    '#joystick-knob{width:34px!important;height:34px!important;top:24px!important;left:24px!important}',
    '#game-hud .hud-nav{flex:0 1 auto;min-width:0;padding:3px 4px!important;gap:4px!important;margin:0 auto}',
    '#game-hud .hud-nav button{min-width:0!important;padding:3px 6px!important;flex:0 1 auto}',
    '#game-hud .hud-nav button span:first-child{font-size:12px!important;line-height:1.1!important}',
    '#game-hud .hud-nav button span:last-child{font-size:9px!important;line-height:1.15!important;white-space:nowrap;font-weight:700}',
    '#game-hud .hud-actions{flex:0 0 auto;gap:4px!important;padding:0 0 2px 0!important}',
    '#game-hud .hud-actions>div{gap:7px!important}',
    '#btn-bow{width:46px!important;height:46px!important}',
    '#btn-sword{width:54px!important;height:54px!important}',
    '#btn-bow span:first-child, #btn-sword span:first-child{font-size:17px!important}',
    '#btn-bow span:last-child, #btn-sword span:last-child{font-size:7.5px!important;letter-spacing:.2px}',
    '#btn-mount{padding:3px 8px!important;font-size:10px!important}',

    /* Interaksiya va xabarlar */
    '#btn-interact{max-width:46vw;padding:5px 12px!important;font-size:11px!important;gap:6px!important}',
    '#toast-banner{max-width:56vw;padding:5px 10px!important;font-size:11px!important}',
    '#x3t{left:50%!important;bottom:84px!important;max-width:64vw!important;z-index:9200!important}',
    '#x3t div{font-size:11px!important;padding:4px 10px!important;max-width:64vw!important}',

    /* Chap tarafdagi ma'lumot panellari — bir-biriga tegmaydi */
    '#x8left{position:fixed;left:calc(8px + env(safe-area-inset-left,0px));top:42px;z-index:11;display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:30vw;pointer-events:none}',
    '#x8left>*{position:static!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;transform:none!important;margin:0!important;max-width:100%!important;width:auto!important;pointer-events:none!important}',
    '#needs{padding:3px 6px!important;font-size:10px!important;line-height:1.3!important;font-weight:700!important}',
    '#k4hud{padding:3px 6px!important;font-size:9.5px!important;line-height:1.3!important;max-width:100%!important}',
    '#x6gov{padding:3px 6px!important;font-size:9.5px!important;line-height:1.3!important;max-width:100%!important}',

    /* Yuqori markazdagi buyruq matni */
    '#x3h{left:50%!important;top:42px!important;transform:translateX(-50%)!important;max-width:32vw!important;font-size:9.5px!important;line-height:1.3!important;padding:2px 7px!important;border-radius:8px!important;z-index:11!important}',

    /* O'ng tarafdagi qo'shimcha tugmalar (x3b) — pastdagi jang tugmalaridan yuqorida */
    '#x3b{position:fixed!important;right:calc(7px + env(safe-area-inset-right,0px))!important;top:44%!important;transform:translateY(-50%)!important;display:flex!important;flex-direction:column!important;gap:5px!important;z-index:13!important}',
    '#x3b button{width:36px!important;height:36px!important;font-size:17px!important;border-radius:10px!important;box-shadow:0 2px 8px rgba(0,0,0,.55)}',

    /* Modal ichidagi matn kiritish maydonlari */
    'input:not([type=range]), textarea, [contenteditable]{user-select:text!important;-webkit-user-select:text!important;touch-action:manipulation!important}',

    /* Kichik balandlikdagi telefonlar */
    '@media (max-height:430px){',
    '  #joystick-zone{width:76px!important;height:76px!important}',
    '  #joystick-knob{width:30px!important;height:30px!important;top:21px!important;left:21px!important}',
    '  #btn-bow{width:42px!important;height:42px!important}',
    '  #btn-sword{width:50px!important;height:50px!important}',
    '  #x3b{top:44%!important;gap:4px!important}',
    '  #x3b button{width:32px!important;height:32px!important;font-size:15px!important;border-radius:9px!important}',
    '  #btn-interact{padding:4px 10px!important;font-size:10.5px!important}',
    '  #x3t{bottom:76px!important}',
    '}',
    '@media (max-height:350px){',
    '  #x3b button{width:29px!important;height:29px!important;font-size:14px!important}',
    '  #x3b{gap:3px!important}',
    '  #game-hud .hud-top .beylik-panel{padding:1px 5px!important;font-size:9px!important}',
    '  #quest-box{max-width:110px!important}',
    '}',
    '@media (max-width:760px){',
    '  #quest-box{display:none!important}',
    '  #hud-location{max-width:82px}',
    '}',
    '@media (max-width:560px){',
    '  #hud-location{max-width:70px}',
    '  #game-hud .hud-nav button{padding:2px 4px!important}',
    '  #game-hud .hud-nav button span:last-child{font-size:8px!important}',
    '}',
    '@media (max-width:520px){',
    '  #game-hud .hud-top-left>.beylik-panel:first-child{display:none!important}',
    '}'
  ].join('\n');

  var st = document.createElement('style');
  st.id = 'x8-layout-style';
  st.textContent = css;
  document.head.appendChild(st);

  /* Chap HUD panellarini yagona ustunga yig'ish */
  function stackLeftHud() {
    var box = document.getElementById('x8left');
    if (!box) {
      box = document.createElement('div');
      box.id = 'x8left';
      document.body.appendChild(box);
    }
    ['needs', 'k4hud', 'x6gov'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode !== box) box.appendChild(el);
    });
  }
  stackLeftHud();
  setTimeout(stackLeftHud, 200);

  /* Matn kiritayotganda yoki modal ochiq bo'lganda o'yin tugmalari ishlamasin.
     Input ichidagi Enter kabi target handlerlar ishlashi uchun capture bosqichida
     to'xtatmaymiz — document bubble bosqichida window'dagi o'yin handlerlariga
     yetib borishini bloklaymiz. */
  function isTypingTarget(t) {
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
  }
  window.addEventListener('keydown', function (e) {
    if (isTypingTarget(e.target)) return;
    var ids = ['x6m', 'k4m', 'x3m', 'x3map'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.style.display && el.style.display !== 'none' && el.style.display !== '') {
        e.stopImmediatePropagation();
        return;
      }
    }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (isTypingTarget(e.target)) e.stopImmediatePropagation();
  }, false);

  document.addEventListener('keyup', function (e) {
    if (isTypingTarget(e.target)) e.stopImmediatePropagation();
  }, false);
})();
