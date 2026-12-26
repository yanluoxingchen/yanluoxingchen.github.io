/* Tona Static — self-hosted APlayer, ported from the tona-geek footer. */
(function () {
  'use strict';

  var configNode = document.getElementById('tona-music-config');
  if (!configNode) return;

  var config = {};
  try {
    config = JSON.parse(configNode.textContent || '{}') || {};
  } catch (error) {
    console.warn('[tona music] 无法读取播放器配置。');
    return;
  }

  var list = Array.isArray(config.audio) ? config.audio : [];
  var audio = list.filter(function (item) {
    if (!item || typeof item.url !== 'string') return false;
    return /^(?:\/|https:\/\/)/i.test(item.url) && item.url.indexOf('download=true') === -1;
  });

  if (!audio.length) return;

  if (typeof window.APlayer !== 'function') {
    console.warn('[tona music] APlayer 没有加载成功，播放器未创建。');
    return;
  }

  var container = document.createElement('div');
  container.id = 'tona-player';
  container.className = 'aplayer';
  document.body.appendChild(container);

  var player;
  try {
    player = new window.APlayer({
      container: container,
      fixed: true,
      preload: 'none',
      autoplay: config.autoplay === true,
      order: config.order === 'random' ? 'random' : 'list',
      loop: config.loop === 'one' || config.loop === 'none' ? config.loop : 'all',
      volume: typeof config.volume === 'number' ? config.volume : 0.4,
      theme: config.theme || '#18181b',
      lrcType: 0,
      audio: audio,
    });
  } catch (error) {
    console.warn('[tona music] 播放器初始化失败。', error);
    return;
  }

  /* Browsers only allow audible autoplay after a user gesture. Try once on
     load, then retry on the first pointer / keyboard interaction if needed. */
  if (config.autoplay === true) {
    var removeAutoplayGesture = function () {
      document.removeEventListener('pointerdown', tryAutoplay, true);
      document.removeEventListener('keydown', tryAutoplay, true);
    };

    var tryAutoplay = function () {
      if (!player.audio) return;
      if (!player.audio.paused) {
        removeAutoplayGesture();
        return;
      }
      try {
        var played = player.play();
        if (played && typeof played.catch === 'function') {
          played.catch(function () {});
        }
      } catch (error) {
        /* Waiting for the first user gesture. */
      }
    };

    tryAutoplay();
    if (player.audio) {
      player.audio.addEventListener('play', removeAutoplayGesture);
    }
    document.addEventListener('pointerdown', tryAutoplay, true);
    document.addEventListener('keydown', tryAutoplay, true);
  }
})();
