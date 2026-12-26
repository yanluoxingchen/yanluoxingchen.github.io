/* Tona Static — small, dependency-free interactions. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  if (!root || !body) return;

  var motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  var darkQuery = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : { matches: false };
  var reduceMotion = function () {
    return !!(motionQuery && motionQuery.matches);
  };

  /* ---------------------------------------------------------------------
     Theme: system / light / dark
     --------------------------------------------------------------------- */

  var THEME_KEY = 'theme';
  var THEMES = ['system', 'light', 'dark'];

  function normalizeTheme(value) {
    return THEMES.indexOf(value) >= 0 ? value : 'system';
  }

  function storedTheme() {
    try {
      return normalizeTheme(window.localStorage.getItem(THEME_KEY));
    } catch (error) {
      return 'system';
    }
  }

  function applyTheme(choice) {
    var theme = normalizeTheme(choice);
    var isDark = theme === 'dark' || (theme === 'system' && !!darkQuery.matches);
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.dataset.theme = theme;
    root.style.colorScheme = isDark ? 'dark' : 'light';
    document.querySelectorAll('[data-theme-option]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme));
    });
  }

  function initTheme() {
    var current = storedTheme();
    applyTheme(current);

    document.querySelectorAll('[data-theme-option]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = normalizeTheme(button.dataset.themeOption);
        try {
          window.localStorage.setItem(THEME_KEY, next);
        } catch (error) {
          /* Private mode / blocked storage: the choice still applies on this page. */
        }
        applyTheme(next);
      });
    });

    var onSystemThemeChange = function () {
      if (storedTheme() === 'system') applyTheme('system');
    };

    if (darkQuery.addEventListener) {
      darkQuery.addEventListener('change', onSystemThemeChange);
    } else if (darkQuery.addListener) {
      darkQuery.addListener(onSystemThemeChange);
    }
  }

  /* ---------------------------------------------------------------------
     Sticky header, back-to-top and the line-style table of contents
     --------------------------------------------------------------------- */

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  }

  function initScrollUI() {
    var nav = document.querySelector('.top-nav');
    var backToTop = document.querySelector('.back-to-top');
    var toc = document.querySelector('.post-toc');
    var tocProgress = toc ? toc.querySelector('.toc-progress-text') : null;
    var tocRail = toc ? toc.querySelector('.toc-rail') : null;
    var tocLinks = toc ? toc.querySelector('.toc-links') : null;
    var tocTop = toc ? toc.querySelector('.toc-top') : null;
    var tocEntries = [];
    var lastActive = null;

    function safeDecode(value) {
      try {
        return decodeURIComponent(value);
      } catch (error) {
        return value;
      }
    }

    if (toc && tocRail && tocLinks) {
      var sourceLinks = Array.prototype.slice.call(tocLinks.querySelectorAll('a'));
      sourceLinks.forEach(function (link) {
        var href = link.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return;
        var id = safeDecode(href.slice(1));
        var target = document.getElementById(id);
        if (!target) return;

        var depth = 0;
        var parent = link.parentElement;
        while (parent && parent !== tocLinks) {
          if (parent.tagName === 'UL') depth += 1;
          parent = parent.parentElement;
        }
        depth = clamp(depth || 1, 1, 4);

        var hit = document.createElement('a');
        hit.className = 'toc-mark-hit';
        hit.href = href;
        hit.setAttribute('aria-label', '跳转到：' + link.textContent.replace(/\s+/g, ' ').trim());
        var mark = document.createElement('span');
        mark.className = 'toc-mark depth-' + depth;
        mark.setAttribute('aria-hidden', 'true');
        hit.appendChild(mark);
        tocRail.appendChild(hit);

        tocEntries.push({ link: link, mark: mark, target: target });
      });
    }

    if (tocTop) {
      tocTop.addEventListener('click', scrollToTop);
    }

    if (backToTop) {
      backToTop.addEventListener('click', scrollToTop);
    }

    function updateToc() {
      if (!toc || !tocEntries.length) return;

      /* Nothing has crossed the reading line yet at the very top of an
         article, so highlight the first entry as a cue. */
      var activeIndex = tocEntries.length ? 0 : -1;
      for (var i = 0; i < tocEntries.length; i += 1) {
        if (tocEntries[i].target.getBoundingClientRect().top <= 150) {
          activeIndex = i;
        } else {
          break;
        }
      }

      if (activeIndex !== lastActive) {
        lastActive = activeIndex;
        tocEntries.forEach(function (entry, index) {
          var active = index === activeIndex;
          entry.mark.classList.toggle('is-active', active);
          entry.link.classList.toggle('is-active', active);
          if (active) {
            entry.link.setAttribute('aria-current', 'location');
          } else {
            entry.link.removeAttribute('aria-current');
          }
        });
      }

      if (tocProgress) {
        var scrollable = document.documentElement.scrollHeight - window.innerHeight;
        var percent = scrollable > 0 ? clamp(Math.round((window.scrollY / scrollable) * 100), 0, 100) : 100;
        tocProgress.textContent = percent + '%';
      }
    }

    function updateScrollUI() {
      if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8);
      if (backToTop) backToTop.classList.toggle('is-visible', window.scrollY > 300);
      updateToc();
    }

    var scheduled = false;
    function scheduleScrollUpdate() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(function () {
        scheduled = false;
        updateScrollUI();
      });
    }

    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
    updateScrollUI();
  }

  /* ---------------------------------------------------------------------
     Rotating tagline under the profile name
     --------------------------------------------------------------------- */

  function initFlipSentences() {
    var groups = document.querySelectorAll('.flip-sentences');
    groups.forEach(function (group) {
      var sentences = Array.prototype.slice.call(group.children).filter(function (child) {
        return child.classList.contains('flip-sentence');
      });
      if (sentences.length < 2 || reduceMotion()) return;

      var interval = clamp(parseInt(group.dataset.interval, 10) || 2600, 600, 20000);
      var index = 0;
      sentences.forEach(function (sentence, i) {
        sentence.classList.toggle('is-active', i === 0);
      });

      window.setInterval(function () {
        if (document.hidden) return;
        sentences[index].classList.remove('is-active');
        index = (index + 1) % sentences.length;
        sentences[index].classList.add('is-active');
      }, interval);
    });
  }

  /* ---------------------------------------------------------------------
     Hyper text cover title: decode the original characters once on load
     (and again on hover), after Tona's HyperText component.
     --------------------------------------------------------------------- */

  function initHyperText() {
    var targets = document.querySelectorAll('[data-hypertext]');
    if (!targets.length) return;

    var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var duration = 800;

    targets.forEach(function (target) {
      var chars = Array.prototype.slice.call(target.querySelectorAll('.cover-char')).filter(function (span) {
        return !span.classList.contains('cover-char--space');
      });
      if (!chars.length) return;

      var originals = chars.map(function (span) {
        return span.textContent;
      });
      var frame = null;
      var startedAt = 0;

      function stop() {
        if (frame !== null) {
          window.cancelAnimationFrame(frame);
          frame = null;
        }
      }

      function draw(now) {
        if (!startedAt) startedAt = now;
        var progress = Math.min((now - startedAt) / duration, 1);
        var decoded = progress * chars.length;

        chars.forEach(function (span, index) {
          if (progress >= 1 || index < decoded) {
            span.textContent = originals[index];
          } else {
            span.textContent = letters.charAt(Math.floor(Math.random() * letters.length));
          }
        });

        if (progress < 1) {
          frame = window.requestAnimationFrame(draw);
        } else {
          frame = null;
        }
      }

      function start() {
        if (reduceMotion()) return;
        stop();
        startedAt = 0;
        frame = window.requestAnimationFrame(draw);
      }

      target.addEventListener('mouseenter', start);
      start();
    });
  }

  /* ---------------------------------------------------------------------
     Flickering grid on the cover (after Tona / Magic UI)
     --------------------------------------------------------------------- */

  function initFlickeringGrid() {
    var canvas = document.querySelector('.flickering-grid');
    if (!canvas) return;
    var context = canvas.getContext('2d');
    if (!context) return;

    var squareSize = 4;
    var gridGap = 6;
    var cell = squareSize + gridGap;
    var maxOpacity = 0.5;
    var flickerChance = 0.1;
    var color = '107, 114, 128';
    var width = 0;
    var height = 0;
    var columns = 0;
    var rows = 0;
    var startX = 0;
    var startY = 0;
    var opacities = new Float32Array(0);
    var timer = null;

    function setup() {
      var bounds = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      if (!width || !height) return;

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      columns = Math.max(1, Math.ceil(width / cell));
      rows = Math.max(1, Math.ceil(height / cell));
      startX = (width - ((columns - 1) * cell + squareSize)) / 2;
      startY = (height - ((rows - 1) * cell + squareSize)) / 2;
      opacities = new Float32Array(columns * rows);

      for (var i = 0; i < opacities.length; i += 1) {
        opacities[i] = Math.random() * maxOpacity;
      }
      draw();
    }

    function draw() {
      if (!width || !height || !opacities.length) return;
      context.clearRect(0, 0, width, height);
      for (var row = 0; row < rows; row += 1) {
        for (var column = 0; column < columns; column += 1) {
          var index = row * columns + column;
          if (Math.random() < flickerChance) {
            opacities[index] = Math.random() * maxOpacity;
          }
          var opacity = opacities[index];
          if (opacity < 0.01) continue;
          context.fillStyle = 'rgba(' + color + ', ' + opacity.toFixed(3) + ')';
          context.fillRect(
            Math.round(startX + column * cell),
            Math.round(startY + row * cell),
            squareSize,
            squareSize
          );
        }
      }
    }

    function start() {
      if (timer || reduceMotion()) return;
      timer = window.setInterval(function () {
        if (!document.hidden) draw();
      }, 110);
    }

    setup();
    start();

    if ('ResizeObserver' in window) {
      var resizeObserver = new ResizeObserver(function () {
        window.requestAnimationFrame(setup);
      });
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', setup, { passive: true });
    }
  }

  /* ---------------------------------------------------------------------
     Copy button for fenced code blocks
     --------------------------------------------------------------------- */

  function initCodeCopy() {
    var blocks = document.querySelectorAll('.custom-markdown pre');
    blocks.forEach(function (pre) {
      var code = pre.querySelector('code') || pre;
      var frame = pre.closest('.highlight');
      if (frame) {
        frame.classList.add('code-frame');
      } else {
        frame = document.createElement('div');
        frame.className = 'code-frame';
        pre.parentNode.insertBefore(frame, pre);
        frame.appendChild(pre);
      }
      if (frame.querySelector('.copy-code')) return;

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.textContent = '复制';
      button.setAttribute('aria-label', '复制代码');
      button.title = '复制代码';

      var resetTimer = null;
      var fallbackCopy = function (text) {
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        var success = false;
        try {
          success = document.execCommand('copy');
        } catch (error) {
          success = false;
        }
        textarea.remove();
        return success;
      };

      var feedback = function (success) {
        window.clearTimeout(resetTimer);
        button.textContent = success ? '已复制' : '复制失败';
        button.classList.toggle('copied', success);
        resetTimer = window.setTimeout(function () {
          button.textContent = '复制';
          button.classList.remove('copied');
        }, 1600);
      };

      button.addEventListener('click', function () {
        var text = code.innerText.replace(/\n$/, '');
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(function () {
            feedback(true);
          }).catch(function () {
            feedback(fallbackCopy(text));
          });
        } else {
          feedback(fallbackCopy(text));
        }
      });

      frame.appendChild(button);
    });
  }

  initTheme();
  initScrollUI();
  initFlipSentences();
  initHyperText();
  initFlickeringGrid();
  initCodeCopy();
})();
