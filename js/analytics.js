(function () {
  if (typeof gtag !== 'function') return;

  // Click tracking via event delegation
  document.body.addEventListener('click', function (e) {
    var el = e.target.closest('[data-analytics]');
    if (!el) return;
    var tag = el.getAttribute('data-analytics');
    var parts = tag.split('_');
    var type = parts[0];

    if (type === 'cta') {
      gtag('event', 'cta_click', {
        cta_name: tag,
        cta_location: parts[parts.length - 1]
      });
    } else if (type === 'nav') {
      gtag('event', 'nav_click', {
        link_name: tag,
        link_location: parts[parts.length - 1]
      });
    }
  });

  // Scroll depth tracking
  var scrollFired = {};
  var scrollThresholds = [25, 50, 75, 100];
  var scrollTicking = false;

  window.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      var scrollTop = window.scrollY;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;

      for (var i = 0; i < scrollThresholds.length; i++) {
        var t = scrollThresholds[i];
        if (pct >= t && !scrollFired[t]) {
          scrollFired[t] = true;
          gtag('event', 'scroll_depth', { depth_threshold: t });
        }
      }
      scrollTicking = false;
    });
  });

  // Time on page tracking with visibility pause/resume
  var milestones = [15, 30, 60, 120];
  var milestoneIdx = 0;
  var elapsed = 0;
  var timer = null;

  function scheduleNext() {
    if (milestoneIdx >= milestones.length) return;
    var target = milestones[milestoneIdx];
    var remaining = (target - elapsed) * 1000;
    timer = setTimeout(function () {
      elapsed = target;
      gtag('event', 'time_on_page', { milestone_seconds: target });
      milestoneIdx++;
      scheduleNext();
    }, remaining);
  }

  scheduleNext();

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (timer) { clearTimeout(timer); timer = null; }
      elapsed += (milestoneIdx > 0 ? 0 : 0);
    } else {
      scheduleNext();
    }
  });

  // Section visibility tracking
  var sectionSeen = {};
  var sectionObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var name = entry.target.getAttribute('data-analytics-section');
      if (!name || sectionSeen[name]) return;
      sectionSeen[name] = true;
      gtag('event', 'section_view', { section_name: name });
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('[data-analytics-section]').forEach(function (el) {
    sectionObserver.observe(el);
  });

  // Slideshow tracking
  var dots = document.querySelectorAll('.screenshot-dot');
  var slideViewCount = 0;
  var maxAutoViews = 4; // cap at first full rotation

  if (dots.length) {
    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        gtag('event', 'slideshow_click', { slide_index: i });
      });
    });

    var mutObs = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type !== 'attributes' || m.attributeName !== 'class') return;
        var el = m.target;
        if (el.classList.contains('active') && slideViewCount < maxAutoViews) {
          slideViewCount++;
          var idx = el.getAttribute('data-slide');
          gtag('event', 'slideshow_view', { slide_index: Number(idx) });
        }
      });
    });

    dots.forEach(function (dot) {
      mutObs.observe(dot, { attributes: true, attributeFilter: ['class'] });
    });
  }

  // UTM arrival tracking
  var params = new URLSearchParams(window.location.search);
  var utmSource = params.get('utm_source');
  if (utmSource) {
    gtag('event', 'utm_arrival', {
      utm_source: utmSource,
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_term: params.get('utm_term') || '',
      utm_content: params.get('utm_content') || ''
    });
  }
})();
