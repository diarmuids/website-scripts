// Last updated: 2026-12-02 18:50:02

// Last updated: 2026-09-10 15:18:50

function sentenceCaseSidebarLabel(value) {
  const lowerCaseLabel = String(value || '').trim().toLowerCase();
  const sentenceCaseLabel = lowerCaseLabel.charAt(0).toUpperCase() + lowerCaseLabel.slice(1);

  return sentenceCaseLabel.replace(/\b(?:ii|i)\b/g, function (romanNumeral) {
    return romanNumeral.toUpperCase();
  });
}

const WEBFLOW_PAGE_IDS = {
  home: '6a28130a9f765f9bc4698235',
  faq: '6a298df45cd69f1a53c202a7',
  faqDetail: '6a298ea7a63a9ab62f883c43',
  diseaseDetail: '6a282dae1696fde426e181d9',
  dosingGuide: '6a292541aac8585a2a153456',
  videos: '6a29b82a83695807b19eda76',
  videoDetail: '6a31681be502b04dd0cceeb3',
  blog: '6a29b80bed0ef116784e6870',
  blogArticle: '6a29b38982b15a3fd705423b',
  products: '6a5512935c6e71d87c982ec7',
  productDetail: '6a55f738d48eaa72bc8b9f4e',
  learnCpd: '6a292536d120dc8df39722ce',
  retailers: '6a57bce442180c02d24933e7',
  contact: '6a293da118e494568ea9bc54'
};

const SCHEMA_SITE_URL = 'https://www.farmhealthfirst.com/';

function getSchemaPageUrl() {
  const canonical = document.querySelector('link[rel="canonical"]');
  const pathname = canonical
    ? new URL(canonical.href, SCHEMA_SITE_URL).pathname
    : location.pathname;

  return new URL(pathname, SCHEMA_SITE_URL).href;
}

function isIncludedInUkSchema(element) {
  const countryElement = element.closest('[data-country]');
  const country = countryElement?.getAttribute('data-country')?.toUpperCase();

  return !country || country === 'UK' || country === 'GB' || country === 'BOTH';
}

// Generate UK schema from the complete Webflow DOM before country filtering
// or unrelated interface initialisers can modify the page or stop execution.
generateHomePageSchema();
generateFaqPageSchema();
generateFaqDetailSchema();
generateDiseaseDetailSchema();
generateDosingGuideSchema();
generateVideosCollectionSchema();
generateVideoDetailSchema();
generateBlogCollectionSchema();
generateBlogArticleSchema();
generateProductsCollectionSchema();
generateProductDetailSchema();
generateLearnCpdCollectionSchema();
generateRetailersCollectionSchema();
generateContactPageSchema();

// COUNTRY LOGIC, THEN LOAD FINSWEET
const countryContentReady = (async function () {
  const countryCacheKey = 'farm-health-first-country';
  const countryCacheLifetime = 24 * 60 * 60 * 1000;
  let selectedCountry = 'UK';

  function readCachedCountry() {
    try {
      const cached = JSON.parse(localStorage.getItem(countryCacheKey));

      if (!cached || !['UK', 'IE'].includes(cached.country)) return null;

      return {
        country: cached.country,
        isFresh: Date.now() - Number(cached.checkedAt) < countryCacheLifetime
      };
    } catch (error) {
      return null;
    }
  }

  function cacheCountry(country) {
    try {
      localStorage.setItem(countryCacheKey, JSON.stringify({
        country: country,
        checkedAt: Date.now()
      }));
    } catch (error) {
      // Country selection still works when storage is unavailable.
    }
  }

  function applyCountry(country, removeOtherCountry) {
    const isIreland = country === 'IE';
    const selectedSelector = '[data-country="' + (isIreland ? 'IE' : 'UK') + '"]';
    const otherSelector = '[data-country="' + (isIreland ? 'UK' : 'IE') + '"]';

    selectedCountry = isIreland ? 'IE' : 'UK';
    $(otherSelector).hide();
    $(selectedSelector).show();
    $('[name="COUNTRY"]').val(isIreland ? 'Ireland' : 'UK');

    if (removeOtherCountry) $(otherSelector).remove();
  }

  const cachedCountry = readCachedCountry();

  // Time out so a stalled lookup cannot block everything waiting on country content.
  function lookUpCountry() {
    return $.ajax({
      url: 'https://ipapi.co/json/',
      dataType: 'json',
      timeout: 3000
    }).then(function (response) {
      const resolvedCountry = response.country_code === 'IE' ? 'IE' : 'UK';

      cacheCountry(resolvedCountry);
      return resolvedCountry;
    });
  }

  try {
    const searchParams = new URLSearchParams(location.search);
    const queryFlags = location.search
      .slice(1)
      .split('&')
      .map(function (part) {
        return decodeURIComponent(part.split('=')[0] || '').toUpperCase();
      });
    let test = queryFlags.includes('UK')
      ? 'UK'
      : queryFlags.includes('IE')
        ? 'IE'
        : searchParams.get('test-country')?.toUpperCase();

    if (test === 'UK') test = 'GB';

    if (test) {
      const testFlag = test === 'IE' ? 'IE' : 'UK';

      $(document).on('click', 'a[href]', function () {
        const url = new URL(this.href, location.origin);

        if (url.origin === location.origin) {
          url.search = '?' + testFlag;
          this.href = url;
        }
      });
    }

    if (test) {
      applyCountry(test === 'IE' ? 'IE' : 'UK', true);
    } else if (cachedCountry) {
      // Use the last known country straight away and refresh it for the next
      // page, so the article never swaps or waits mid-page.
      applyCountry(cachedCountry.country, true);
      if (!cachedCountry.isFresh) lookUpCountry().catch(function () {});
    } else {
      // On a first visit, use UK as the immediate fallback instead of showing both.
      applyCountry('UK', false);
      applyCountry(await lookUpCountry(), true);
    }
  } catch (error) {
    console.warn('Country lookup unavailable');
    applyCountry(cachedCountry?.country || 'UK', true);
  }

  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://cdn.jsdelivr.net/npm/@finsweet/attributes@2/attributes.js';
  script.setAttribute('fs-list', '');
  document.body.appendChild(script);

  return selectedCountry;
})();

// TESTING IP
document.addEventListener('click', function (event) {
  const trigger = event.target instanceof Element
    ? event.target.closest('[data-test-country]')
    : null;

  if (!trigger) return;

  event.preventDefault();
  event.stopImmediatePropagation();

  const url = new URL(location.href);
  const country = String(trigger.getAttribute('data-test-country') || '').toUpperCase();

  url.search = '?' + (country === 'IE' ? 'IE' : 'UK');
  location.assign(url.href);
}, true);

// USEBASIN MESSAGE FORM - RECAPTCHA V3
(function () {
  const formSelector =
    '#wf-form-Message-Form[action*="usebasin.com/f/"]';
  const siteKey = '6Les66kUAAAAANyLrgkl7iuN4JUpNlB5upaMovI4';
  let isSubmitting = false;

  function getForm() {
    return document.querySelector(formSelector);
  }

  function getFormUi(form) {
    const wrapper = form.closest('.w-form');

    return {
      success: wrapper && wrapper.querySelector('.w-form-done'),
      error: wrapper && wrapper.querySelector('.w-form-fail')
    };
  }

  function setSubmitState(form, submitting) {
    const button = form.querySelector('[type="submit"]');
    const wrapper = form.closest('.w-form');

    if (wrapper) {
      wrapper.classList.toggle('is-basin-submitting', submitting);
    }

    if (!button) return;

    if (submitting) {
      button.dataset.recaptchaOriginalValue =
        button.value || button.textContent || '';

      if (button.matches('input')) {
        button.value = button.getAttribute('data-wait') || 'One moment...';
      } else {
        button.textContent =
          button.getAttribute('data-wait') || 'One moment...';
      }
    } else {
      const originalValue = button.dataset.recaptchaOriginalValue;

      if (originalValue !== undefined) {
        if (button.matches('input')) {
          button.value = originalValue;
        } else {
          button.textContent = originalValue;
        }
      }
    }

    button.disabled = submitting;
  }

  function showFormResult(form, succeeded) {
    const ui = getFormUi(form);

    form.style.display = succeeded ? 'none' : '';

    if (ui.success) {
      ui.success.style.display = succeeded ? 'block' : 'none';
      if (succeeded) ui.success.focus();
    }

    if (ui.error) {
      ui.error.style.display = succeeded ? 'none' : 'block';
      if (!succeeded) ui.error.focus();
    }
  }

  async function submitToBasin(token) {
    const form = getForm();

    if (!form) return;

    try {
      const formData = new FormData(form);
      formData.set('g-recaptcha-response', token);
      formData.set('g-recaptcha-version', 'v3');

      const response = await fetch(form.action.replace(/\/$/, '') + '.json', {
        method: 'POST',
        headers: {
          Accept: 'application/json'
        },
        body: formData
      });

      if (!response.ok) throw new Error('Basin rejected the form submission');

      showFormResult(form, true);
      form.reset();
    } catch (error) {
      console.error('[FHF message form]', error);
      showFormResult(form, false);
    } finally {
      isSubmitting = false;
      setSubmitState(form, false);
    }
  }

  function init() {
    const form = getForm();

    if (!form || form.dataset.recaptchaV3Ready === 'true') return;

    if (!document.getElementById('fhf-basin-form-styles')) {
      const style = document.createElement('style');

      style.id = 'fhf-basin-form-styles';
      style.textContent =
        '.w-form.is-basin-submitting .w-form-fail {' +
        'display: none !important;' +
        '}';
      document.head.appendChild(style);
    }

    form.dataset.recaptchaV3Ready = 'true';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      event.stopPropagation();

      if (isSubmitting || !form.reportValidity()) return;

      if (typeof window.plausible === 'function') {
        window.plausible('Message Us');
      }

      if (
        !window.grecaptcha ||
        typeof window.grecaptcha.ready !== 'function' ||
        typeof window.grecaptcha.execute !== 'function'
      ) {
        console.error('[FHF message form] Google reCAPTCHA v3 has not loaded');
        showFormResult(form, false);
        return;
      }

      isSubmitting = true;
      setSubmitState(form, true);

      window.grecaptcha.ready(function () {
        window.grecaptcha.execute(siteKey, {
          action: 'message_form'
        }).then(submitToBasin).catch(function (error) {
          console.error('[FHF message form]', error);
          isSubmitting = false;
          setSubmitState(form, false);
          showFormResult(form, false);
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// SUBSCRIBE FORMS - USEBASIN, MAILCHIMP AND RECAPTCHA V3
(function () {
  const formSelector =
    'form[data-name="Subscribe"], form[name="wf-form-Subscribe"], #wf-form-Subscribe';
  const basinEndpoint = 'https://usebasin.com/f/cf9912257375';
  const siteKey = '6Les66kUAAAAANyLrgkl7iuN4JUpNlB5upaMovI4';
  const gatePopupSelector =
    '.learn_email-gate-popup, .learn-video_email-gate-popup';

  function getFormUi(form) {
    const wrapper = form.closest('.w-form');

    return {
      wrapper: wrapper,
      success: wrapper && wrapper.querySelector('.w-form-done'),
      error: wrapper && wrapper.querySelector('.w-form-fail')
    };
  }

  function setSubmitState(form, submitting) {
    const ui = getFormUi(form);
    const button = form.querySelector('[type="submit"]');

    if (ui.wrapper) {
      ui.wrapper.classList.toggle('is-basin-submitting', submitting);
    }

    if (!button) return;

    if (submitting) {
      button.dataset.recaptchaOriginalValue =
        button.value || button.textContent || '';

      if (button.matches('input')) {
        button.value = button.getAttribute('data-wait') || 'One moment...';
      } else {
        button.textContent =
          button.getAttribute('data-wait') || 'One moment...';
      }
    } else {
      const originalValue = button.dataset.recaptchaOriginalValue;

      if (originalValue !== undefined) {
        if (button.matches('input')) {
          button.value = originalValue;
        } else {
          button.textContent = originalValue;
        }
      }
    }

    button.disabled = submitting;
  }

  function showFormResult(form, succeeded) {
    const ui = getFormUi(form);

    form.style.display = succeeded ? 'none' : '';

    if (ui.success) {
      ui.success.style.display = succeeded ? 'block' : 'none';
      if (succeeded) ui.success.focus();
    }

    if (ui.error) {
      ui.error.style.display = succeeded ? 'none' : 'block';
      if (!succeeded) ui.error.focus();
    }
  }

  async function submitToBasin(form, token, email) {
    try {
      const formData = new FormData(form);

      formData.set('g-recaptcha-response', token);
      formData.set('g-recaptcha-version', 'v3');

      const response = await fetch(basinEndpoint + '.json', {
        method: 'POST',
        headers: {
          Accept: 'application/json'
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Basin rejected the subscription');
      }

      showFormResult(form, true);
      document.dispatchEvent(new CustomEvent('fhf:subscription-success', {
        detail: {
          form: form,
          email: email
        }
      }));

      window.setTimeout(function () {
        form.reset();
      }, 0);
    } catch (error) {
      console.error('[FHF subscribe form]', error);
      showFormResult(form, false);
    } finally {
      form.dataset.basinSubmitting = 'false';
      setSubmitState(form, false);
    }
  }

  function initForm(form) {
    if (form.dataset.basinSubscribeReady === 'true') return;

    form.dataset.basinSubscribeReady = 'true';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      event.stopPropagation();

      if (
        form.dataset.basinSubmitting === 'true' ||
        !form.reportValidity()
      ) {
        return;
      }

      const emailInput =
        form.querySelector('input[type="email"], input[name="EMAIL"]');
      const email = emailInput && emailInput.value.trim();

      if (!email) return;

      if (typeof window.plausible === 'function') {
        window.plausible(
          form.closest(gatePopupSelector)
            ? 'Subscribe to watch CPD video'
            : 'Subscribe'
        );
      }

      if (
        !window.grecaptcha ||
        typeof window.grecaptcha.ready !== 'function' ||
        typeof window.grecaptcha.execute !== 'function'
      ) {
        console.error('[FHF subscribe form] Google reCAPTCHA v3 has not loaded');
        showFormResult(form, false);
        return;
      }

      form.dataset.basinSubmitting = 'true';
      setSubmitState(form, true);

      window.grecaptcha.ready(function () {
        window.grecaptcha.execute(siteKey, {
          action: 'subscribe'
        }).then(function (token) {
          return submitToBasin(form, token, email);
        }).catch(function (error) {
          console.error('[FHF subscribe form]', error);
          form.dataset.basinSubmitting = 'false';
          setSubmitState(form, false);
          showFormResult(form, false);
        });
      });
    });
  }

  function init() {
    document.querySelectorAll(formSelector).forEach(initForm);

    new MutationObserver(function () {
      document.querySelectorAll(formSelector).forEach(initForm);
    }).observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// SUBSCRIBE POPUP - OPEN ON ARRIVAL EVERY 48 HOURS UNTIL SUBSCRIBED
(function () {
  const storageKey = 'farm-health-first-subscribe-popup';
  const gateEmailKey = 'fhfLearnVideoEmail';
  const popupSelector = '.global_subscribe-popup';
  const gatePopupSelector =
    '.learn_email-gate-popup, .learn-video_email-gate-popup';
  const showInterval = 48 * 60 * 60 * 1000;
  const openDelay = 1000;

  function readState() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {};
    } catch (error) {
      return {};
    }
  }

  function saveState(changes) {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(Object.assign(readState(), changes))
      );
      return true;
    } catch (error) {
      return false;
    }
  }

  function hasSubscribed() {
    if (readState().subscribed) return true;

    // Visitors who subscribed through the CPD video gate are already on the list.
    try {
      return !!localStorage.getItem(gateEmailKey);
    } catch (error) {
      return false;
    }
  }

  function openPopup() {
    const popup = document.querySelector(popupSelector);

    if (!popup || getComputedStyle(popup).display !== 'none') return;

    const container = popup.querySelector('.global_subscribe-container');
    const timing = { duration: 400, easing: 'ease' };

    // Leave the same inline styles as the Webflow open interaction, so its
    // close interaction and the Subscribe buttons keep working afterwards.
    popup.style.display = 'flex';
    popup.style.opacity = '1';
    popup.animate([{ opacity: 0 }, { opacity: 1 }], timing);

    if (container) {
      container.style.transform = 'translate3d(0px, 0px, 0px)';
      container.animate([
        { transform: 'translate3d(0px, 10px, 0px)' },
        { transform: 'translate3d(0px, 0px, 0px)' }
      ], timing);
    }
  }

  // Stop the page behind scrolling while the popup is open, however it was
  // opened or closed (arrival, Subscribe button, close button, underlay).
  function lockScrollWhileOpen(popup) {
    function sync() {
      const isOpen = getComputedStyle(popup).display !== 'none';

      document.documentElement.style.overflow = isOpen ? 'hidden' : '';
    }

    new MutationObserver(sync).observe(popup, {
      attributes: true,
      attributeFilter: ['style']
    });
    sync();
  }

  function init() {
    const popup = document.querySelector(popupSelector);

    if (!popup) return;

    lockScrollWhileOpen(popup);

    // Add ?popup to any page address to open it straight away when checking it.
    if (new URLSearchParams(location.search).has('popup')) {
      openPopup();
      return;
    }

    if (
      hasSubscribed() ||
      Date.now() - Number(readState().shownAt) < showInterval ||
      document.querySelector(gatePopupSelector) ||
      location.pathname.replace(/\/$/, '') === '/subscribe'
    ) {
      return;
    }

    window.setTimeout(function () {
      // Without storage the popup would reopen on every page, so skip it.
      if (hasSubscribed() || !saveState({ shownAt: Date.now() })) return;

      openPopup();
    }, openDelay);
  }

  document.addEventListener('fhf:subscription-success', function () {
    saveState({ subscribed: true });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// SHOW ALTERNATING FOOTER IMAGE DEPENDING ON EVEN/ODD SECOND
$(function () {
  const isEvenSecond = new Date().getSeconds() % 2 === 0;
  $('.footer_img').hide();
  $('.footer_img' + (isEvenSecond ? ':not(.is-alt)' : '.is-alt')).show();
});

// LIMIT CURATOR FEED TO FIVE MEDIA-ONLY POSTS
function initCuratorFeedLayout() {
  let updateFrame = null;
  const observedFeeds = new WeakSet();
  const feedResizeObserver = new ResizeObserver(requestCuratorFeedUpdate);

  if (!document.getElementById('curator-feed-overrides')) {
    const style = document.createElement('style');
    style.id = 'curator-feed-overrides';
    style.textContent =
      '.crt-feed .crt-post,' +
      '.crt-feed .crt-grid-post {' +
      'cursor: pointer;' +
      'transition: opacity 300ms ease;' +
      '}' +
      '.crt-feed .crt-post:hover,' +
      '.crt-feed .crt-grid-post:hover {' +
      'opacity: 0.8;' +
      '}' +
      '@media (max-width: 767px) {' +
      '.crt-feed {' +
      'display: grid !important;' +
      'grid-template-columns: repeat(2, minmax(0, 1fr)) !important;' +
      'gap: 1rem !important;' +
      '}' +
      '.crt-feed > [class*="crt-col-"] {' +
      'display: contents !important;' +
      'width: auto !important;' +
      'float: none !important;' +
      '}' +
      '.crt-feed .crt-post,' +
      '.crt-feed .crt-grid-post {' +
      'width: auto !important;' +
      'min-width: 0 !important;' +
      'margin: 0 !important;' +
      'display: none !important;' +
      '}' +
      '.crt-feed .crt-post[data-position="1"],' +
      '.crt-feed .crt-post[data-position="2"],' +
      '.crt-feed .crt-post[data-position="3"],' +
      '.crt-feed .crt-post[data-position="4"],' +
      '.crt-feed .crt-grid-post[data-position="1"],' +
      '.crt-feed .crt-grid-post[data-position="2"],' +
      '.crt-feed .crt-grid-post[data-position="3"],' +
      '.crt-feed .crt-grid-post[data-position="4"] {' +
      'display: block !important;' +
      '}' +
      '}';
    document.head.appendChild(style);
  }

  function getCuratorColumnCount(feed) {
    const firstColumn = Array.from(feed.children).find(function (element) {
      return /(^|\s)crt-col-\d+(\s|$)/.test(element.className);
    });

    if (!firstColumn) return 1;

    const widthPercent = parseFloat(firstColumn.style.width);

    if (widthPercent > 0) {
      return Math.max(1, Math.round(100 / widthPercent));
    }

    return Math.max(1, Math.round(feed.clientWidth / firstColumn.getBoundingClientRect().width));
  }

  function getCuratorPostLimit(columnCount) {
    if (columnCount >= 5) return 5;
    if (columnCount === 4) return 8;
    if (columnCount === 3) return 6;
    if (columnCount === 2) return 4;
    return 2;
  }

  function preserveCuratorGridPostAspectRatio(post) {
    if (!post.classList.contains('crt-grid-post')) return;

    const postContent = post.querySelector('.crt-grid-post-content');
    const postImage = post.querySelector('.crt-grid-post-image');

    if (!postContent || !postImage) return;

    const backgroundImage =
      postImage.style.backgroundImage ||
      window.getComputedStyle(postImage).backgroundImage;
    const imageUrlMatch = backgroundImage.match(/^url\(["']?(.*?)["']?\)$/);

    if (!imageUrlMatch || !imageUrlMatch[1]) return;

    const imageUrl = imageUrlMatch[1];

    if (post.dataset.curatorAspectRatioSource === imageUrl) return;
    post.dataset.curatorAspectRatioSource = imageUrl;

    const image = new Image();

    image.onload = function () {
      if (!image.naturalWidth || !image.naturalHeight) return;

      postContent.style.setProperty(
        'padding-bottom',
        (image.naturalHeight / image.naturalWidth * 100) + '%',
        'important'
      );
    };

    image.src = imageUrl;
  }

  function updateCuratorFeeds() {
    updateFrame = null;

    document.querySelectorAll('.crt-feed').forEach(function (feed) {
      if (!observedFeeds.has(feed)) {
        observedFeeds.add(feed);
        feedResizeObserver.observe(feed);
      }

      const posts = Array.from(feed.querySelectorAll('.crt-post, .crt-grid-post')).sort(function (a, b) {
        return Number(a.dataset.position || Infinity) - Number(b.dataset.position || Infinity);
      });
      const curatorColumnCount = getCuratorColumnCount(feed);
      const forceTwoColumns =
        window.matchMedia('(max-width: 767px)').matches ||
        curatorColumnCount < 2;
      const columns = Array.from(feed.children).filter(function (element) {
        return /(^|\s)crt-col-\d+(\s|$)/.test(element.className);
      });

      feed.style.display = forceTwoColumns ? 'grid' : '';
      feed.style.gridTemplateColumns = forceTwoColumns ? 'repeat(2, minmax(0, 1fr))' : '';

      columns.forEach(function (column) {
        column.style.setProperty('display', forceTwoColumns ? 'contents' : '');
      });

      posts.forEach(function (post) {
        post.style.order = forceTwoColumns ? String(Number(post.dataset.position || 0)) : '';
        post.style.width = forceTwoColumns ? 'auto' : '';
        post.style.minWidth = forceTwoColumns ? '0' : '';
        preserveCuratorGridPostAspectRatio(post);
      });

      const postLimit = getCuratorPostLimit(Math.max(2, curatorColumnCount));
      const visiblePosts = new Set(posts.slice(0, postLimit));

      posts.forEach(function (post) {
        post.style.display = visiblePosts.has(post) ? '' : 'none';

        const postContent = post.querySelector('.crt-post-content');
        const postCard = post.querySelector('.crt-post-c');

        if (postCard) {
          postCard.style.border = '0';
          postCard.style.boxShadow = 'none';
          postCard.style.background = 'transparent';
          postCard.style.borderRadius = '8px';
          postCard.style.overflow = 'hidden';
        }

        if (postContent) {
          postContent.style.borderRadius = '8px';
          postContent.style.overflow = 'hidden';
        }

        post.querySelectorAll(
          '.crt-post-header, .crt-post-text, .crt-post-footer, ' +
          '.crt-post-max-height-read-more, .crt-sr-only'
        ).forEach(function (element) {
          element.style.display = 'none';
        });
      });
    });
  }

  function requestCuratorFeedUpdate() {
    if (updateFrame !== null) return;
    updateFrame = window.requestAnimationFrame(updateCuratorFeeds);
  }

  new MutationObserver(requestCuratorFeedUpdate).observe(document.body, {
    childList: true,
    subtree: true
  });

  window.addEventListener('resize', requestCuratorFeedUpdate);

  updateCuratorFeeds();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCuratorFeedLayout);
} else {
  initCuratorFeedLayout();
}

// DOSING LINKS
$(function () {
  const dosingSections = [];

  $('.dosing_link-num').each(function () {
    const $num = $(this);
    const slug = $.trim($num.attr('link-slug') || '');

    if (!slug) return;

    // $num.text(String($num.text()).padStart(2, '0'));
    const $link = $num.closest('a');
    const target = document.getElementById(slug);

    $link.attr('href', '#' + slug);

    if ($link.length && target) {
      dosingSections.push({ link: $link[0], target: target });
    }
  });

  let scrollFrame = null;

  function updateCurrentDosingLink() {
    scrollFrame = null;

    const marker = window.innerHeight * 0.3;
    let currentIndex = -1;

    dosingSections.forEach(function (section, index) {
      if (section.target.getBoundingClientRect().top <= marker) {
        currentIndex = index;
      }
    });

    dosingSections.forEach(function (section, index) {
      section.link.classList.toggle('is-current', index === currentIndex);
    });
  }

  function requestCurrentDosingLinkUpdate() {
    if (scrollFrame !== null) return;
    scrollFrame = window.requestAnimationFrame(updateCurrentDosingLink);
  }

  window.addEventListener('scroll', requestCurrentDosingLinkUpdate, { passive: true });
  window.addEventListener('resize', requestCurrentDosingLinkUpdate);
  updateCurrentDosingLink();
});

// DISEASE PAGE HEADING LINKS
function initDiseaseHeadingLinks() {
  document.querySelectorAll('.disease_row').forEach(function (row) {
    if (row.dataset.diseaseHeadingLinksReady === 'true') return;

    const sidebar = row.querySelector('.disease_sidebar-inner');
    const richText = row.querySelector('.disease_rich-text');
    const template = sidebar && Array.from(sidebar.querySelectorAll('.disease_sidebar-link'))
      .find(function (link) {
        return link.getAttribute('href') === '#';
      });

    if (!sidebar || !richText || !template) return;

    let headings = [];

    for (let level = 1; level <= 6; level += 1) {
      headings = Array.from(richText.querySelectorAll('h' + level));
      if (headings.length) break;
    }

    if (!headings.length) return;

    const usedIds = new Set(Array.from(document.querySelectorAll('[id]')).map(function (element) {
      return element.id;
    }));
    const sectionLinks = [];

    headings.forEach(function (heading, index) {
      const isFirstRichTextElement = heading === richText.firstElementChild;
      const baseId = heading.textContent.trim().toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'section-' + (index + 1);
      let anchorId = baseId;
      let suffix = 2;

      while (usedIds.has(anchorId)) {
        anchorId = baseId + '-' + suffix;
        suffix += 1;
      }

      usedIds.add(anchorId);

      const anchor = document.createElement('div');
      anchor.id = anchorId;
      anchor.className = 'anchor-link is-disease-heading';
      anchor.style.marginTop = '-70px';
      heading.before(anchor);

      if (isFirstRichTextElement) {
        heading.style.marginTop = '0px';
      }

      const link = template.cloneNode(true);
      link.href = '#' + anchorId;
      const linkText = link.querySelector('.disease_sidebar-link-text');

      if (!linkText) return;

      linkText.textContent = sentenceCaseSidebarLabel(heading.textContent);
      sidebar.insertBefore(link, template);
      sectionLinks.push({ heading: heading, link: link });
    });

    template.remove();

    let scrollFrame = null;

    function updateCurrentDiseaseLink() {
      scrollFrame = null;

      const marker = window.innerHeight * 0.3;
      const rowBounds = row.getBoundingClientRect();
      let currentIndex = -1;

      if (rowBounds.top <= marker && rowBounds.bottom > marker) {
        sectionLinks.forEach(function (section, index) {
          if (section.heading.getBoundingClientRect().top <= marker) {
            currentIndex = index;
          }
        });
      }

      sectionLinks.forEach(function (section, index) {
        section.link.classList.toggle('is-current', index === currentIndex);
      });
    }

    function requestCurrentDiseaseLinkUpdate() {
      if (scrollFrame !== null) return;
      scrollFrame = window.requestAnimationFrame(updateCurrentDiseaseLink);
    }

    window.addEventListener('scroll', requestCurrentDiseaseLinkUpdate, { passive: true });
    window.addEventListener('resize', requestCurrentDiseaseLinkUpdate);
    updateCurrentDiseaseLink();
    row.dataset.diseaseHeadingLinksReady = 'true';
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDiseaseHeadingLinks);
} else {
  initDiseaseHeadingLinks();
}

// BLOG POST HEADING LINKS
function initBlogHeadingLinks() {
  document.querySelectorAll('.blog_row').forEach(function (row) {
    if (row.dataset.blogHeadingLinksReady === 'true') return;

    const sidebar = row.querySelector('.blog_sidebar-inner');
    const richText = row.querySelector('.blog_text-rich-text');
    const template = sidebar && Array.from(sidebar.querySelectorAll('.blog_sidebar-link'))
      .find(function (link) {
        return link.getAttribute('href') === '#';
      });

    if (!sidebar || !richText || !template) return;

    let headings = [];

    for (let level = 1; level <= 6; level += 1) {
      headings = Array.from(richText.querySelectorAll('h' + level));
      if (headings.length) break;
    }

    if (!headings.length) return;

    const usedIds = new Set(Array.from(document.querySelectorAll('[id]')).map(function (element) {
      return element.id;
    }));
    const sectionLinks = [];

    if (headings[0] !== richText.firstElementChild) {
      let introId = richText.id || 'blog-intro';
      let introSuffix = 2;

      while (!richText.id && usedIds.has(introId)) {
        introId = 'blog-intro-' + introSuffix;
        introSuffix += 1;
      }

      if (!richText.id) {
        richText.id = introId;
        usedIds.add(introId);
      }

      richText.style.scrollMarginTop = '70px';

      const introLink = template.cloneNode(true);
      const introLinkText = introLink.querySelector('.blog_sidebar-link-text');

      if (introLinkText) {
        introLink.href = '#' + richText.id;
        introLinkText.textContent = 'Intro';
        sidebar.insertBefore(introLink, template);
        sectionLinks.push({ heading: richText, link: introLink });
      }
    }

    headings.forEach(function (heading, index) {
      const isFirstRichTextElement = heading === richText.firstElementChild;
      const headingLabel = heading.textContent.trim();
      const baseId = headingLabel.toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'blog-section-' + (index + 1);
      let anchorId = baseId;
      let suffix = 2;

      while (usedIds.has(anchorId)) {
        anchorId = baseId + '-' + suffix;
        suffix += 1;
      }

      usedIds.add(anchorId);

      const anchor = document.createElement('div');
      anchor.id = anchorId;
      anchor.className = 'anchor-link is-blog-heading';
      anchor.style.marginTop = '-70px';
      heading.before(anchor);

      if (isFirstRichTextElement) {
        heading.style.marginTop = '0px';
      }

      const link = template.cloneNode(true);
      const linkText = link.querySelector('.blog_sidebar-link-text');

      if (!linkText) return;

      link.href = '#' + anchorId;
      linkText.textContent = sentenceCaseSidebarLabel(headingLabel);
      sidebar.insertBefore(link, template);
      sectionLinks.push({ heading: heading, link: link });
    });

    template.remove();

    let scrollFrame = null;

    function updateCurrentBlogLink() {
      scrollFrame = null;

      const marker = window.innerHeight * 0.3;
      const rowBounds = row.getBoundingClientRect();
      let currentIndex = -1;

      if (rowBounds.top <= marker && rowBounds.bottom > marker) {
        sectionLinks.forEach(function (section, index) {
          if (section.heading.getBoundingClientRect().top <= marker) {
            currentIndex = index;
          }
        });
      }

      sectionLinks.forEach(function (section, index) {
        section.link.classList.toggle('is-current', index === currentIndex);
      });
    }

    function requestCurrentBlogLinkUpdate() {
      if (scrollFrame !== null) return;
      scrollFrame = window.requestAnimationFrame(updateCurrentBlogLink);
    }

    window.addEventListener('scroll', requestCurrentBlogLinkUpdate, { passive: true });
    window.addEventListener('resize', requestCurrentBlogLinkUpdate);
    updateCurrentBlogLink();
    row.dataset.blogHeadingLinksReady = 'true';
  });
}

countryContentReady.then(function () {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBlogHeadingLinks, { once: true });
  } else {
    initBlogHeadingLinks();
  }
});

// RELATED SECTION SIDEBAR LINKS
function initRelatedSectionSidebarLinks() {
  if (document.documentElement.dataset.relatedSectionLinksReady === 'true') return;

  let scrollCorrectionTimers = [];
  let scrollAnimationFrame = null;

  const sections = [
    {
      href: '#related-products',
      section: '.section_related-products',
      item: '.product-slider_item'
    },
    {
      href: '#related-videos',
      section: '.section_related-videos',
      item: '.video-list_item'
    },
    {
      href: '#related-blogs',
      section: '.section_related-blogs',
      item: '.blog-list_item.is-slider'
    }
  ];

  function stopRelatedSectionScrollCorrection() {
    scrollCorrectionTimers.forEach(window.clearTimeout);
    scrollCorrectionTimers = [];

    if (scrollAnimationFrame !== null) {
      window.cancelAnimationFrame(scrollAnimationFrame);
      scrollAnimationFrame = null;
    }
  }

  function alignRelatedSection(target) {
    target.scrollIntoView({
      behavior: 'auto',
      block: 'start'
    });
  }

  function animateRelatedSectionScroll(target) {
    const startY = window.scrollY;
    const scrollMarginTop = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const targetY = target.getBoundingClientRect().top + startY - scrollMarginTop;
    const distance = targetY - startY;
    const duration = 500;
    const startTime = performance.now();

    function easeInOutCubic(progress) {
      return progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    }

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);

      window.scrollTo(0, startY + distance * easeInOutCubic(progress));

      if (progress < 1) {
        scrollAnimationFrame = window.requestAnimationFrame(step);
      } else {
        scrollAnimationFrame = null;
      }
    }

    scrollAnimationFrame = window.requestAnimationFrame(step);
  }

  document.addEventListener('click', function (event) {
    const link = event.target instanceof Element
      ? event.target.closest('.disease_sidebar-link-section[href^="#related-"]')
      : null;
    const target = link && document.querySelector(link.hash);

    if (!link || !target) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    stopRelatedSectionScrollCorrection();
    history.pushState(null, '', link.href);
    animateRelatedSectionScroll(target);

    [650, 1000, 1500].forEach(function (delay) {
      scrollCorrectionTimers.push(window.setTimeout(function () {
        alignRelatedSection(target);
      }, delay));
    });
  }, true);

  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (eventName) {
    window.addEventListener(eventName, stopRelatedSectionScrollCorrection, {
      passive: true
    });
  });

  function updateRelatedSectionSidebarLinks() {
    sections.forEach(function (config) {
      const link = document.querySelector(
        '.disease_sidebar-link-section[href="' + config.href + '"]'
      );
      const section = document.querySelector(config.section);

      if (!link) return;

      const hasItems = !!(section && section.querySelector(config.item));

      link.hidden = !hasItems;
      link.style.display = hasItems ? '' : 'none';
    });
  }

  sections.forEach(function (config) {
    const section = document.querySelector(config.section);

    if (section) {
      new MutationObserver(updateRelatedSectionSidebarLinks).observe(section, {
        childList: true,
        subtree: true
      });
    }
  });

  document.documentElement.dataset.relatedSectionLinksReady = 'true';
  updateRelatedSectionSidebarLinks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRelatedSectionSidebarLinks);
} else {
  initRelatedSectionSidebarLinks();
}

window.addEventListener('load', initRelatedSectionSidebarLinks);

// RICH TEXT IMAGE LIGHTBOXES
$(function () {
  $('.w-richtext').each(function (richTextIndex) {
    const galleryName = 'rich-text-images-' + richTextIndex;
    const $allImages = $(this).find('figure.w-richtext-figure-type-image img');
    const $linkedImages = $allImages.filter(function () {
      return $(this).closest('a[href]').length > 0;
    });
    const $images = $allImages.not($linkedImages);

    $linkedImages.removeAttr('data-fancybox data-src data-caption');

    $images.each(function () {
      const $image = $(this);
      const caption = $.trim($image.closest('figure').find('figcaption').first().text());

      $image.attr({
        'data-fancybox': galleryName,
        'data-src': $image.attr('src'),
        'data-caption': caption
      });
    });

    $images.fancybox({
      loop: false,
      arrows: true,
      infobar: false,
      buttons: ['close'],
      animationEffect: 'zoom',
      animationDuration: 500,
      transitionEffect: 'fade',
      transitionDuration: 500,
      clickContent: function (current) {
        return current.type === 'image' ? 'next' : false;
      }
    });
  });
});

// SET FILTER VALUES, OPERATORS, NAMES AND UNIQUE IDS
$('.button.is-filter').each(function (index) {
  const $input = $(this).find('input[type="checkbox"]');
  const field = $input.attr('fs-list-field');
  const value = $.trim($(this).find('.w-form-label').text());
  const id = `${field}-${value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  if (!field) return;

  $input.attr({
    'fs-list-value': value,
    'fs-list-operator': 'contain',
    name: field,
    id: id
  });

  $(this).find('.w-form-label').attr('for', id);
});

// ONLY ALLOW ONE SPECIES AT A TIME
$(document).on(
  'change',
  'input[type="checkbox"][fs-list-field="animal"], input[type="checkbox"][fs-list-field="region"]',
  function () {
    if (!this.checked) return;

    const field = $(this).attr('fs-list-field');

    $(`input[type="checkbox"][fs-list-field="${field}"]`)
      .not(this)
      .filter(':checked')
      .each(function () {
        this.click();
      });
  }
);

// BLOG RELATED LOGIC
document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const related = document.querySelector(
    '.blog-list_list-wrapper.is-related .blog-list_list');
  const main = document.querySelector(
    '.blog-list_list-wrapper:not(.is-related) .blog-list_list');
  const loadMore = main?.closest('.blog-list_list-wrapper')?.querySelector(
    '.w-pagination-next');

  if (!related || !main) return;

  const pins = [...related.children];
  let visible = Math.max(0, 6 - pins.length);

  pins.forEach(item => {
    item.dataset.pinned = '';
    main.append(item);
  });

  main.prepend(...pins);

  function update() {
    const used = new Set();

    [...main.children].forEach(item => {
      const link = item.querySelector('.blog-list_link');
      const url = link && new URL(link.href, location.origin).pathname;

      if (!url || used.has(url)) item.remove();
      else used.add(url);
    });

    [...main.children]
      .filter(item => !item.hasAttribute('data-pinned'))
      .forEach((item, i) => {
        item.style.display = i < visible ? '' : 'none';
      });
  }

  loadMore?.addEventListener('click', () => {
    visible += 6;
    setTimeout(update, 50);
  });

  new MutationObserver(update).observe(main, { childList: true });
  update();
}, 300));

// VIDEO, PRODUCT AND BLOG SWIPER JS
function initContentSwipers() {
  if (typeof Swiper === 'undefined') return;

  document.querySelectorAll(
    '.video-list_list-wrapper.is-slider, .product-slider_list-wrapper, .blog-list_list-wrapper'
  ).forEach(function (wrapper) {
    if (wrapper.dataset.swiperReady === 'true') return;

    var isProductSlider = wrapper.classList.contains('product-slider_list-wrapper');
    var isBlogSlider = wrapper.classList.contains('blog-list_list-wrapper');
    var listSelector = isProductSlider
      ? '.product-slider_list'
      : isBlogSlider
        ? '.blog-list_list.is-slider'
        : '.video-list_list';
    var itemSelector = isProductSlider
      ? '.product-slider_item'
      : isBlogSlider
        ? '.blog-list_item.is-slider'
        : '.video-list_item';
    var list = wrapper.querySelector(listSelector);
    var items = wrapper.querySelectorAll(itemSelector);
    var section = wrapper.closest('.container-large');
    var prev = section && section.querySelector('[slider-arrow="prev"]');
    var next = section && section.querySelector('[slider-arrow="next"]');

    if (!list || !items.length || !section || !prev || !next) return;

    wrapper.dataset.swiperReady = 'true';

    function getSetup() {
      list.style.gap = '';

      items.forEach(function (item) {
        item.style.width = '';
      });

      var styles = getComputedStyle(list);
      var gap = parseFloat(styles.columnGap || styles.gap) || 0;
      var measurementItem = Array.from(items).find(function (item) {
        return item.getClientRects().length && item.getBoundingClientRect().width > 0;
      });
      var width = measurementItem
        ? measurementItem.getBoundingClientRect().width
        : 0;
      var itemMarginRight = 0;

      if (!width) return null;

      if (!isProductSlider && !isBlogSlider) {
        var inlineMarginRight = measurementItem.style.marginRight;

        measurementItem.style.marginRight = '';
        itemMarginRight = parseFloat(getComputedStyle(measurementItem).marginRight) || 0;
        measurementItem.style.marginRight = inlineMarginRight;
      }

      list.style.gap = '0px';

      items.forEach(function (item) {
        item.style.width = width + 'px';
      });

      return {
        gap: gap,
        swiperGap: Math.max(0, gap - itemMarginRight),
        width: width
      };
    }

    wrapper.classList.add('swiper');
    list.classList.add('swiper-wrapper');

    items.forEach(function (item) {
      item.classList.add('swiper-slide');
      item.style.flex = 'none';
    });

    var setup = getSetup();

    if (!setup) {
      wrapper.dataset.swiperReady = '';
      return;
    }

    var swiper = new Swiper(wrapper, {
      slidesPerView: 'auto',
      spaceBetween: setup.swiperGap,
      loop: false,
      speed: 500,
      watchOverflow: true,
      allowTouchMove: true,
      simulateTouch: true,
      navigation: {
        prevEl: prev,
        nextEl: next,
        disabledClass: 'is-disabled'
      },
      observer: true,
      observeParents: true
    });

    function setArrowDisabledState(arrow, disabled) {
      arrow.classList.toggle('is-disabled', disabled);
      arrow.setAttribute('aria-disabled', disabled ? 'true' : 'false');
      arrow.setAttribute('tabindex', disabled ? '-1' : '0');
      arrow.style.pointerEvents = disabled ? 'none' : '';
      arrow.style.opacity = disabled ? '0.4' : '';
    }

    function updateSliderArrowStates() {
      setArrowDisabledState(prev, swiper.isBeginning || swiper.isLocked);
      setArrowDisabledState(next, swiper.isEnd || swiper.isLocked);
    }

    swiper.on('slideChange', updateSliderArrowStates);
    swiper.on('reachBeginning', updateSliderArrowStates);
    swiper.on('reachEnd', updateSliderArrowStates);
    swiper.on('fromEdge', updateSliderArrowStates);
    swiper.on('lock', updateSliderArrowStates);
    swiper.on('unlock', updateSliderArrowStates);
    swiper.on('update', updateSliderArrowStates);
    updateSliderArrowStates();

    wrapper.addEventListener('wheel', function (event) {
      if (!event.shiftKey || swiper.isLocked) return;

      var wheelDelta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX
        : event.deltaY;

      if (!wheelDelta) return;

      if (event.deltaMode === 1) wheelDelta *= 16;
      if (event.deltaMode === 2) wheelDelta *= wrapper.clientWidth;

      var nextTranslate = Math.max(
        swiper.maxTranslate(),
        Math.min(swiper.minTranslate(), swiper.translate - wheelDelta)
      );

      if (nextTranslate === swiper.translate) return;

      event.preventDefault();
      swiper.setTransition(0);
      swiper.setTranslate(nextTranslate);
      swiper.updateProgress(nextTranslate);
      swiper.updateActiveIndex();
      swiper.updateSlidesClasses();
      updateSliderArrowStates();
    }, { passive: false });

    window.addEventListener('resize', function () {
      var nextSetup = getSetup();

      if (!nextSetup) return;

      setup = nextSetup;
      swiper.params.spaceBetween = nextSetup.swiperGap;
      swiper.update();
      swiper.navigation.update();
      updateSliderArrowStates();
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initContentSwipers);
} else {
  initContentSwipers();
}

window.addEventListener('load', initContentSwipers);

// FAQ PAGE SCHEMA
function generateFaqPageSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.faq) return;

  const questions = new Map();

  document.querySelectorAll('.faq_item').forEach(function (item) {
    if (!isIncludedInUkSchema(item)) return;

    const questionElement = item.querySelector('.faq_question-text');
    const answer = item.querySelector('.faq_answer');

    if (!questionElement || !answer) return;

    const question = questionElement.textContent.replace(/\s+/g, ' ').trim();

    if (!question) return;

    if (!questions.has(question)) questions.set(question, new Set());

    const countryAnswer = answer.querySelector(
      '.text-rich-text.is-faq[data-country="UK"]:not(.is-faq-buttons)'
    ) || answer.querySelector(
      '.text-rich-text.is-faq:not([data-country]):not(.is-faq-buttons)'
    );

    if (!countryAnswer) return;

    const answerText = countryAnswer.textContent.replace(/\s+/g, ' ').trim();
    if (answerText) questions.get(question).add(answerText);
  });

  const mainEntity = Array.from(questions, function ([question, answerTexts]) {
    const acceptedAnswers = Array.from(answerTexts, function (answerText) {
      return {
        '@type': 'Answer',
        text: answerText
      };
    });

    if (!acceptedAnswers.length) return null;

    return {
      '@type': 'Question',
      name: question,
      acceptedAnswer: acceptedAnswers.length === 1 ? acceptedAnswers[0] : acceptedAnswers
    };
  }).filter(Boolean);

  if (!mainEntity.length) return;

  const existingSchema = document.getElementById('faq-page-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'faq-page-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: mainEntity
  });
  document.head.appendChild(schema);
}

// FAQ DETAIL SCHEMA
function generateFaqDetailSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.faqDetail) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = pageUrl + '#webpage';
  const questionId = pageUrl + '#question';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const question = document.querySelector('.faq_question-text.is-page')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const answerElement = document.querySelector(
    '.faq_answer .text-rich-text.is-faq[data-country="UK"]:not(.is-faq-buttons)'
  ) || document.querySelector(
    '.faq_answer .text-rich-text.is-faq:not([data-country]):not(.is-faq-buttons)'
  );
  const answer = answerElement?.textContent.replace(/\s+/g, ' ').trim();

  if (!question || !answer) return;

  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const description = document.querySelector('meta[name="description"]')?.content.trim() || answer;
  const logo = document.querySelector('.footer_logo[src]');
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (logo) {
    const logoUrl = new URL(logo.getAttribute('src'), pageUrl).href;

    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: logoUrl,
      contentUrl: logoUrl,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }

  const existingSchema = document.getElementById('faq-detail-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'faq-detail-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        publisher: { '@id': organizationId },
        inLanguage: document.documentElement.lang || 'en'
      },
      {
        '@type': 'FAQPage',
        '@id': webpageId,
        url: pageUrl,
        name: document.title,
        headline: question,
        description: description,
        isPartOf: { '@id': websiteId },
        publisher: { '@id': organizationId },
        breadcrumb: { '@id': breadcrumbId },
        mainEntity: { '@id': questionId },
        inLanguage: document.documentElement.lang || 'en'
      },
      {
        '@type': 'Question',
        '@id': questionId,
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer
        }
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'FAQ',
            item: new URL('/faq', siteUrl).href
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: question,
            item: pageUrl
          }
        ]
      }
    ]
  });
  document.head.appendChild(schema);
}

// DISEASE DETAIL SCHEMA
function generateDiseaseDetailSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.diseaseDetail) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = pageUrl + '#webpage';
  const conditionId = pageUrl + '#condition';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const diseaseSection = document.querySelector('.section_disease-page');
  const heading = diseaseSection?.querySelector('.heading_wrap.is-disease h1')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const richText = diseaseSection?.querySelector('.disease_rich-text[data-country="UK"]') ||
    Array.from(diseaseSection?.querySelectorAll('.disease_rich-text:not([data-country])') || [])
      .find(function (element) {
        return !element.closest('.disease_ref-wrap');
      });

  if (!diseaseSection || !heading || !richText) return;

  const articleBody = richText.textContent.replace(/\s+/g, ' ').trim();
  const firstParagraph = richText.querySelector('p')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const metaDescription = document.querySelector('meta[name="description"]')?.content.trim();
  const description = metaDescription || firstParagraph;
  const factValues = {};

  diseaseSection.querySelectorAll('.disease_detail-item').forEach(function (item) {
    const labelElement = item.querySelector('.disease_detail-title');
    const valueElement = Array.from(item.children).find(function (element) {
      return element !== labelElement;
    });
    const label = labelElement?.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
    const value = valueElement?.textContent.replace(/\s+/g, ' ').trim();

    if (
      !label ||
      !value ||
      /^(?:n\/a|filler(?: text)?|not set|none)$/i.test(value)
    ) return;

    factValues[label] = value;
  });

  function getFactValue(labelStart) {
    const key = Object.keys(factValues).find(function (label) {
      return label.startsWith(labelStart);
    });

    return key ? factValues[key] : '';
  }

  const diseaseName = getFactValue('disease') || heading;
  const otherNames = getFactValue('other names');
  const cause = getFactValue('caused by');
  const mainSpecies = getFactValue('main species');
  const mostAtRisk = getFactValue('most at risk');
  const riskFactors = getFactValue('risk factors');
  const spread = getFactValue('spread');
  const signs = getFactValue('key signs');
  const monitoring = getFactValue('monitoring tools');
  const control = getFactValue('control');
  const logo = document.querySelector('.footer_logo[src]');
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const socialUrls = Array.from(document.querySelectorAll(
    '.section_socials-cta a[href^="http"], .footer_component .social_link[href^="http"]'
  ))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (logo) {
    const logoUrl = new URL(logo.getAttribute('src'), pageUrl).href;

    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: logoUrl,
      contentUrl: logoUrl,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }
  if (socialUrls.length) organization.sameAs = socialUrls;

  const condition = {
    '@type': 'MedicalCondition',
    '@id': conditionId,
    url: pageUrl,
    name: diseaseName,
    mainEntityOfPage: { '@id': webpageId }
  };

  if (description) condition.description = description;
  if (otherNames) condition.alternateName = otherNames;
  if (cause) {
    condition.cause = {
      '@type': 'MedicalCause',
      name: cause
    };
  }
  const conditionRiskFactors = [mostAtRisk, riskFactors]
    .filter(Boolean)
    .filter(function (value, index, values) {
      return values.indexOf(value) === index;
    })
    .map(function (value) {
      return {
        '@type': 'MedicalRiskFactor',
        name: value
      };
    });

  if (conditionRiskFactors.length) {
    condition.riskFactor = conditionRiskFactors;
  }
  if (spread) condition.epidemiology = spread;
  if (signs) {
    condition.signOrSymptom = {
      '@type': 'MedicalSignOrSymptom',
      name: signs
    };
  }
  if (monitoring) {
    condition.typicalTest = {
      '@type': 'MedicalTest',
      name: monitoring
    };
  }
  if (control) {
    condition.primaryPrevention = {
      '@type': 'MedicalTherapy',
      name: control
    };
  }

  const speciesEntities = mainSpecies
    ? mainSpecies.split(/\s*(?:,|;|\band\b)\s*/i)
      .map(function (species) {
        return species.trim();
      })
      .filter(Boolean)
      .map(function (species) {
        return {
          '@type': 'Taxon',
          name: species
        };
      })
    : [];

  const webPage = {
    '@type': ['WebPage', 'MedicalWebPage'],
    '@id': webpageId,
    url: pageUrl,
    name: document.title,
    headline: heading,
    isPartOf: { '@id': websiteId },
    mainEntity: { '@id': conditionId },
    about: [
      { '@id': conditionId }
    ].concat(speciesEntities),
    publisher: { '@id': organizationId },
    breadcrumb: { '@id': breadcrumbId },
    inLanguage: document.documentElement.lang || 'en'
  };

  if (description) webPage.description = description;
  if (articleBody) webPage.text = articleBody;

  function removeLegacyProductSchema(root) {
    const scripts = root.matches?.('script[type="application/ld+json"]')
      ? [root]
      : root.querySelectorAll?.('script[type="application/ld+json"]') || [];

    scripts.forEach(function (script) {
    // Never remove this page's own schema (the observer below sees it being added).
    if (script.id === 'disease-detail-schema') return;

    try {
      const existingSchema = JSON.parse(script.textContent);
      const graph = Array.isArray(existingSchema['@graph'])
        ? existingSchema['@graph']
        : [existingSchema];

      if (graph.some(function (item) {
        const types = Array.isArray(item?.['@type']) ? item['@type'] : [item?.['@type']];

        return item && (
          types.includes('MedicalCondition') ||
          item['@id'] === conditionId
        );
      })) {
        script.remove();
      }
    } catch (error) {
      // Leave unrelated invalid JSON-LD untouched.
    }
    });
  }

  removeLegacyProductSchema(document);

  const productSchemaObserver = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      mutation.addedNodes.forEach(function (node) {
        if (node.nodeType === Node.ELEMENT_NODE) removeLegacyProductSchema(node);
      });
    });
  });

  productSchemaObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
  window.setTimeout(function () {
    productSchemaObserver.disconnect();
  }, 10000);

  const schema = document.createElement('script');
  schema.id = 'disease-detail-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        publisher: { '@id': organizationId },
        inLanguage: document.documentElement.lang || 'en'
      },
      webPage,
      condition,
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: heading,
            item: pageUrl
          }
        ]
      }
    ]
  });
  document.head.appendChild(schema);
}

// DOSING GUIDE SCHEMA
function generateDosingGuideSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.dosingGuide) return;

  const pageUrl = getSchemaPageUrl();
  const pageHeading = document.querySelector('.section_header .heading-style-h1');
  const steps = [];

  document.querySelectorAll('.dosing_item').forEach(function (item, index) {
    if (!isIncludedInUkSchema(item)) return;

    const title = item.querySelector('.dosing_title');
    const content = item.querySelector(
      '.dosing_content .text-rich-text[data-country="UK"]:not(.is-blog-buttons)'
    ) || item.querySelector(
      '.dosing_content .text-rich-text:not([data-country]):not(.is-blog-buttons)'
    );
    const anchor = item.querySelector('.anchor-link.is-dosing-guide[id]');
    const image = item.querySelector('.dosing_img[src]');

    if (!title || !content) return;

    const name = title.textContent.replace(/\s+/g, ' ').trim();
    const text = content.textContent.replace(/\s+/g, ' ').trim();

    if (!name || !text) return;

    const step = {
      '@type': 'HowToStep',
      position: index + 1,
      name: name,
      text: text
    };

    if (anchor) step.url = pageUrl + '#' + encodeURIComponent(anchor.id);
    if (image) step.image = new URL(image.src, pageUrl).href;

    steps.push(step);
  });

  if (!steps.length) return;

  const existingSchema = document.getElementById('dosing-guide-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'dosing-guide-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    '@id': pageUrl + '#howto',
    name: pageHeading
      ? pageHeading.textContent.replace(/\s+/g, ' ').trim()
      : document.title,
    url: pageUrl,
    step: steps
  });
  document.head.appendChild(schema);
}

// VIDEOS COLLECTION SCHEMA
function generateVideosCollectionSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.videos) return;

  const pageUrl = getSchemaPageUrl();
  const itemListElement = [];
  const usedUrls = new Set();

  document.querySelectorAll('.section_video-list .video-list_item.is-wrap').forEach(function (card) {
    if (!isIncludedInUkSchema(card)) return;

    const link = card.querySelector('a.video-list_link[href]');
    const title = card.querySelector('.blog-list_title.is-video-list');

    if (!link || !title) return;

    const url = new URL(link.getAttribute('href'), pageUrl).href;
    const name = title.textContent.replace(/\s+/g, ' ').trim();

    if (!name || usedUrls.has(url)) return;

    usedUrls.add(url);

    const listItem = {
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      name: name,
      url: url
    };
    const description = card.querySelector('.blog-list_meta');
    const image = card.querySelector('.video-list_img[src]');

    if (description) {
      const descriptionText = description.textContent.replace(/\s+/g, ' ').trim();
      if (descriptionText) listItem.description = descriptionText;
    }

    if (image) listItem.image = new URL(image.src, pageUrl).href;

    itemListElement.push(listItem);
  });

  if (!itemListElement.length) return;

  const existingSchema = document.getElementById('videos-collection-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'videos-collection-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl + '#collection',
    name: document.title,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    }
  });
  document.head.appendChild(schema);
}

// VIDEO DETAIL SCHEMA
function generateVideoDetailSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.videoDetail) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = pageUrl + '#webpage';
  const videoId = pageUrl + '#video';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const heading = document.querySelector('.section_header h1')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const description = (
    document.querySelector('.section_video-descr [data-country="UK"]') ||
    document.querySelector('.section_video-descr .blog_text-rich-text:not([data-country])')
  )?.textContent.replace(/\s+/g, ' ').trim() ||
    document.querySelector('meta[name="description"]')?.content.trim() ||
    '';
  const iframe = document.querySelector('.section_header .blog_video-embed iframe');
  const embedUrl = iframe?.getAttribute('src')
    ? new URL(iframe.getAttribute('src'), pageUrl).href
    : '';

  if (!heading || !embedUrl) return;

  const youtubeMatch = embedUrl.match(
    /(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([^?&/]+)/
  );
  const youtubeId = youtubeMatch ? youtubeMatch[1] : '';
  const dateText = document.querySelector('.section_header .blog_date')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const monthNumbers = {
    january: '01',
    february: '02',
    march: '03',
    april: '04',
    may: '05',
    june: '06',
    july: '07',
    august: '08',
    september: '09',
    october: '10',
    november: '11',
    december: '12'
  };
  const dateMatch = dateText.match(/^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/);
  const uploadDate = dateMatch && monthNumbers[dateMatch[1].toLowerCase()]
    ? dateMatch[3] + '-' +
      monthNumbers[dateMatch[1].toLowerCase()] + '-' +
      dateMatch[2].padStart(2, '0')
    : '';
  const authorRow = document.querySelector('.section_header .blog_detail-row.is-author');
  const authorName = authorRow
    ? authorRow.textContent.replace(/\s+/g, ' ').replace(/^By\s+/i, '').trim()
    : '';
  const categories = Array.from(document.querySelectorAll(
    '.section_header .category_tag'
  ))
    .map(function (category) {
      return category.textContent.replace(/\s+/g, ' ').trim();
    })
    .filter(function (category, index, categoryNames) {
      return category && categoryNames.indexOf(category) === index;
    });
  const logo = document.querySelector('.footer_logo[src]');
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const socialUrls = Array.from(document.querySelectorAll(
    '.section_socials-cta a[href^="http"], .footer_component .social_link[href^="http"]'
  ))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (logo) {
    const logoUrl = new URL(logo.getAttribute('src'), pageUrl).href;

    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: logoUrl,
      contentUrl: logoUrl,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }
  if (socialUrls.length) organization.sameAs = socialUrls;

  const video = {
    '@type': 'VideoObject',
    '@id': videoId,
    url: pageUrl,
    name: heading,
    description: description || heading,
    embedUrl: embedUrl,
    mainEntityOfPage: { '@id': webpageId },
    publisher: { '@id': organizationId },
    isFamilyFriendly: true,
    inLanguage: document.documentElement.lang || 'en'
  };

  if (youtubeId) {
    video.thumbnailUrl = 'https://img.youtube.com/vi/' + youtubeId + '/hqdefault.jpg';
  }
  if (uploadDate) video.uploadDate = uploadDate;
  if (authorName) {
    video.creator = {
      '@type': 'Person',
      name: authorName
    };
  }
  if (categories.length) {
    video.keywords = categories;
    video.about = categories.map(function (category) {
      return {
        '@type': 'Thing',
        name: category
      };
    });
  }

  const webPage = {
    '@type': 'WebPage',
    '@id': webpageId,
    url: pageUrl,
    name: document.title,
    headline: heading,
    description: description || heading,
    isPartOf: { '@id': websiteId },
    mainEntity: { '@id': videoId },
    publisher: { '@id': organizationId },
    breadcrumb: { '@id': breadcrumbId },
    inLanguage: document.documentElement.lang || 'en'
  };

  if (youtubeId) {
    webPage.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: 'https://img.youtube.com/vi/' + youtubeId + '/hqdefault.jpg'
    };
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
    try {
      const existingSchema = JSON.parse(script.textContent);
      const graph = Array.isArray(existingSchema['@graph'])
        ? existingSchema['@graph']
        : [existingSchema];

      if (graph.some(function (item) {
        const types = Array.isArray(item?.['@type']) ? item['@type'] : [item?.['@type']];

        return item && (
          types.includes('VideoObject') ||
          item['@id'] === videoId
        );
      })) {
        script.remove();
      }
    } catch (error) {
      // Leave unrelated invalid JSON-LD untouched.
    }
  });

  const schema = document.createElement('script');
  schema.id = 'video-detail-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        publisher: { '@id': organizationId },
        inLanguage: document.documentElement.lang || 'en'
      },
      webPage,
      video,
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Videos',
            item: new URL('/videos', siteUrl).href
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: heading,
            item: pageUrl
          }
        ]
      }
    ]
  });
  document.head.appendChild(schema);
}

// BLOG COLLECTION SCHEMA
function generateBlogCollectionSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.blog) return;

  const pageUrl = getSchemaPageUrl();
  const itemListElement = [];
  const usedUrls = new Set();

  document.querySelectorAll(
    '.section_blog-list-featured .blog-list_item, .section_blog-list .blog-list_item'
  ).forEach(function (card) {
    if (!isIncludedInUkSchema(card)) return;

    const link = card.querySelector('a.blog-list_link[href]');
    const title = card.querySelector('.blog-list_title');

    if (!link || !title) return;

    const url = new URL(link.getAttribute('href'), pageUrl).href;
    const name = title.textContent.replace(/\s+/g, ' ').trim();

    if (!name || usedUrls.has(url)) return;

    usedUrls.add(url);

    const listItem = {
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      name: name,
      url: url
    };
    const description = card.querySelector('.blog-list_meta');
    const image = card.querySelector('.blog-list_img[src]');

    if (description) {
      const descriptionText = description.textContent.replace(/\s+/g, ' ').trim();
      if (descriptionText) listItem.description = descriptionText;
    }

    if (image) listItem.image = new URL(image.src, pageUrl).href;

    itemListElement.push(listItem);
  });

  if (!itemListElement.length) return;

  const existingSchema = document.getElementById('blog-collection-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'blog-collection-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl + '#collection',
    name: document.title,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    }
  });
  document.head.appendChild(schema);
}

// BLOG ARTICLE SCHEMA
function generateBlogArticleSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.blogArticle) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = pageUrl + '#webpage';
  const articleId = pageUrl + '#article';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const headline = document.querySelector('.section_blog-header h1')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const description = document.querySelector('meta[name="description"]')?.content.trim();
  const imageElement = document.querySelector('.section_blog-header .blog_main-img[src]');
  const metaImage = document.querySelector('meta[property="og:image"]')?.content;
  const imageUrl = imageElement
    ? new URL(imageElement.getAttribute('src'), pageUrl).href
    : metaImage
      ? new URL(metaImage, pageUrl).href
      : '';
  const authorRow = document.querySelector('.blog_detail-row.is-author');
  const authorName = authorRow
    ? authorRow.textContent.replace(/\s+/g, ' ').replace(/^By\s+/i, '').trim()
    : '';
  const categoryNames = Array.from(document.querySelectorAll(
    '.section_blog-header .category_tag'
  ))
    .map(function (category) {
      return category.textContent.replace(/\s+/g, ' ').trim();
    })
    .filter(function (category, index, categories) {
      return category && categories.indexOf(category) === index;
    });
  const articleContent = document.querySelector(
    '.blog_text-rich-text[data-country="UK"]'
  ) || document.querySelector(
    '.blog_text-rich-text:not([data-country])'
  );
  const articleBody = articleContent
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const dateText = document.querySelector('.blog_date')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const monthNumbers = {
    january: '01',
    february: '02',
    march: '03',
    april: '04',
    may: '05',
    june: '06',
    july: '07',
    august: '08',
    september: '09',
    october: '10',
    november: '11',
    december: '12'
  };
  const dateMatch = dateText.match(/^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/);
  const datePublished = dateMatch && monthNumbers[dateMatch[1].toLowerCase()]
    ? dateMatch[3] + '-' +
      monthNumbers[dateMatch[1].toLowerCase()] + '-' +
      dateMatch[2].padStart(2, '0')
    : '';
  const videoIframe = document.querySelector('.section_blog-header .blog_video-embed iframe') ||
    articleContent?.querySelector(
      '.w-richtext-figure-type-video iframe, figure[data-rt-type="video"] iframe'
    );
  const videoEmbedUrl = videoIframe?.getAttribute('src')
    ? new URL(videoIframe.getAttribute('src'), pageUrl).href
    : '';
  const youtubeVideoMatch = videoEmbedUrl.match(
    /(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([^?&/]+)/
  );
  const videoId = youtubeVideoMatch ? youtubeVideoMatch[1] : '';
  const videoSchemaId = pageUrl + '#video';
  const logo = document.querySelector('.footer_logo[src]');
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const socialUrls = Array.from(document.querySelectorAll(
    '.section_socials-cta a[href^="http"], .footer_component .social_link[href^="http"]'
  ))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (logo) {
    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: new URL(logo.getAttribute('src'), pageUrl).href,
      contentUrl: new URL(logo.getAttribute('src'), pageUrl).href,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }
  if (socialUrls.length) organization.sameAs = socialUrls;

  const article = {
    '@type': 'BlogPosting',
    '@id': articleId,
    url: pageUrl,
    mainEntityOfPage: { '@id': webpageId },
    headline: headline || document.title,
    name: headline || document.title,
    author: {
      '@type': authorName ? 'Person' : 'Organization',
      name: authorName || siteName
    },
    publisher: { '@id': organizationId },
    isPartOf: { '@id': websiteId },
    inLanguage: document.documentElement.lang || 'en',
    isAccessibleForFree: true
  };

  if (description) article.description = description;
  if (datePublished) article.datePublished = datePublished;
  if (imageUrl) {
    article.image = {
      '@type': 'ImageObject',
      url: imageUrl,
      contentUrl: imageUrl,
      caption: imageElement?.alt || headline || document.title
    };
    article.thumbnailUrl = imageUrl;
  }
  if (categoryNames.length) {
    article.articleSection = categoryNames;
    article.about = categoryNames.map(function (category) {
      return {
        '@type': 'Thing',
        name: category
      };
    });
  }
  if (articleBody) {
    article.articleBody = articleBody;
    article.wordCount = articleBody.split(/\s+/).filter(Boolean).length;
  }

  let videoObject = null;

  if (videoEmbedUrl) {
    videoObject = {
      '@type': 'VideoObject',
      '@id': videoSchemaId,
      name: videoIframe.title?.trim() || headline || document.title,
      description: description || headline || document.title,
      embedUrl: videoEmbedUrl,
      isFamilyFriendly: true,
      inLanguage: document.documentElement.lang || 'en'
    };

    if (videoId) {
      videoObject.thumbnailUrl = 'https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg';
    } else if (imageUrl) {
      videoObject.thumbnailUrl = imageUrl;
    }
    if (datePublished) videoObject.uploadDate = datePublished;

    article.video = { '@id': videoSchemaId };
  }

  const webPage = {
    '@type': 'WebPage',
    '@id': webpageId,
    url: pageUrl,
    name: document.title,
    headline: headline || document.title,
    isPartOf: { '@id': websiteId },
    mainEntity: { '@id': articleId },
    publisher: { '@id': organizationId },
    inLanguage: document.documentElement.lang || 'en',
    breadcrumb: { '@id': breadcrumbId }
  };

  if (description) webPage.description = description;
  if (categoryNames.length) {
    webPage.about = categoryNames.map(function (category) {
      return {
        '@type': 'Thing',
        name: category
      };
    });
  }
  if (imageUrl) {
    webPage.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: imageUrl
    };
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
    try {
      const existingSchema = JSON.parse(script.textContent);
      const graph = Array.isArray(existingSchema['@graph'])
        ? existingSchema['@graph']
        : [existingSchema];

      if (graph.some(function (item) {
        return item && (
          item['@type'] === 'BlogPosting' ||
          item['@id'] === articleId
        );
      })) {
        script.remove();
      }
    } catch (error) {
      // Leave unrelated invalid JSON-LD untouched.
    }
  });

  const schema = document.createElement('script');
  schema.id = 'blog-article-schema';
  schema.type = 'application/ld+json';
  const graph = [
    organization,
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: siteUrl,
      name: siteName,
      publisher: { '@id': organizationId },
      inLanguage: document.documentElement.lang || 'en'
    },
    webPage,
    article
  ];

  if (videoObject) graph.push(videoObject);

  graph.push({
    '@type': 'BreadcrumbList',
    '@id': breadcrumbId,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: new URL('/blog', siteUrl).href
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: headline || document.title,
        item: pageUrl
      }
    ]
  });

  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph
  });
  document.head.appendChild(schema);
}

// PRODUCTS COLLECTION SCHEMA
function generateProductsCollectionSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.products) return;

  const pageUrl = getSchemaPageUrl();
  const itemListElement = [];
  const usedUrls = new Set();

  document.querySelectorAll('.section_product-list .product-list_item').forEach(function (card) {
    if (!isIncludedInUkSchema(card)) return;

    const link = card.querySelector('a.product-list_link[href]');
    const title = card.querySelector('.product-list_title[data-country="UK"]') ||
      card.querySelector('.product-list_title:not([data-country])');

    if (!link || !title) return;

    const url = new URL(link.getAttribute('href'), pageUrl).href;
    const name = title.textContent.replace(/\s+/g, ' ').trim();

    if (!name || name.toLowerCase() === 'n/a' || usedUrls.has(url)) return;

    usedUrls.add(url);

    const listItem = {
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      name: name,
      url: url
    };
    const image = card.querySelector('.product-list_img[data-country="UK"][src]') ||
      card.querySelector('.product-list_img:not([data-country])[src]');
    const details = Array.from(card.querySelectorAll('.product-list_detail'))
      .map(function (detail) {
        return detail.textContent.replace(/\s+/g, ' ').trim();
      })
      .filter(Boolean);

    if (details.length) listItem.description = details.join(' — ');
    if (image && image.alt.trim().toLowerCase() !== 'n/a') {
      listItem.image = new URL(image.src, pageUrl).href;
    }

    itemListElement.push(listItem);
  });

  if (!itemListElement.length) return;

  const existingSchema = document.getElementById('products-collection-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'products-collection-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl + '#collection',
    name: document.title,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    }
  });
  document.head.appendChild(schema);
}

// PRODUCT DETAIL SCHEMA
function generateProductDetailSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.productDetail) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = pageUrl + '#webpage';
  const medicineId = pageUrl + '#medicine';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const productSection = document.querySelector('.section_product-detail');

  if (!productSection) return;

  const productName = (
    productSection.querySelector('h1[data-country="UK"]') ||
    productSection.querySelector('h1:not([data-country])')
  )?.textContent.replace(/\s+/g, ' ').trim();

  if (!productName) return;

  const metaDescription = document.querySelector('meta[name="description"]')?.content.trim();
  const imageElement = productSection.querySelector(
    '.product-detail_img[data-country="UK"][src]'
  ) || productSection.querySelector(
    '.product-detail_img:not([data-country])[src]'
  );
  const imageUrl = imageElement
    ? new URL(imageElement.getAttribute('src'), pageUrl).href
    : '';
  const propertyValues = {};

  productSection.querySelectorAll('.product-detail_item').forEach(function (item) {
    const label = item.querySelector('.product-detail_title')
      ?.textContent.replace(/\s+/g, ' ').trim();
    const valueElement = item.querySelector(
      '.product-detail_content-wrap [data-country="UK"]'
    ) || item.querySelector(
      '.product-detail_text[data-country="UK"]'
    ) || item.querySelector(
      '.product-detail_content-wrap > :not([data-country])'
    ) || item.querySelector(
      '.product-detail_text:not([data-country])'
    );
    const value = valueElement?.textContent.replace(/\s+/g, ' ').trim();

    if (
      !label ||
      !value ||
      /^(?:n\/a|filler(?: text)?|not set|none)$/i.test(value)
    ) return;

    propertyValues[label.toLowerCase()] = value;
  });

  const description = metaDescription || propertyValues.description || '';
  const logo = document.querySelector('.footer_logo[src]');
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const socialUrls = Array.from(document.querySelectorAll(
    '.section_socials-cta a[href^="http"], .footer_component .social_link[href^="http"]'
  ))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (logo) {
    const logoUrl = new URL(logo.getAttribute('src'), pageUrl).href;

    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: logoUrl,
      contentUrl: logoUrl,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }
  if (socialUrls.length) organization.sameAs = socialUrls;

  const isSupplement = /supplement/i.test(propertyValues['product category'] || '');
  const medicine = {
    '@type': 'MedicalEntity',
    '@id': medicineId,
    additionalType: isSupplement ? 'Animal dietary supplement' : 'Veterinary medicine',
    url: pageUrl,
    name: productName,
    mainEntityOfPage: { '@id': webpageId }
  };

  if (description) medicine.description = description;
  if (imageUrl) {
    medicine.image = {
      '@type': 'ImageObject',
      url: imageUrl,
      contentUrl: imageUrl,
      caption: imageElement.alt || productName
    };
  }
  if (!isSupplement && propertyValues['legal category']) {
    medicine.legalStatus = propertyValues['legal category'];
  }
  const identifyingDetails = [
    propertyValues['active ingredient'],
    propertyValues.class,
    propertyValues.species,
    propertyValues['admin route']
  ].filter(Boolean);

  if (identifyingDetails.length) {
    medicine.disambiguatingDescription = identifyingDetails.join('; ');
  }

  const webPage = {
    '@type': 'WebPage',
    '@id': webpageId,
    url: pageUrl,
    name: document.title,
    headline: productName,
    isPartOf: { '@id': websiteId },
    mainEntity: { '@id': medicineId },
    publisher: { '@id': organizationId },
    breadcrumb: { '@id': breadcrumbId },
    inLanguage: document.documentElement.lang || 'en'
  };

  if (description) webPage.description = description;
  if (imageUrl) {
    webPage.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: imageUrl
    };
  }

  function removeLegacyProductSchema(root) {
    const scripts = root.matches?.('script[type="application/ld+json"]')
      ? [root]
      : root.querySelectorAll?.('script[type="application/ld+json"]') || [];

    scripts.forEach(function (script) {
      if (script.id === 'product-detail-schema') return;

      try {
        const existingSchema = JSON.parse(script.textContent);
        const graph = Array.isArray(existingSchema['@graph'])
          ? existingSchema['@graph']
          : [existingSchema];

        if (graph.some(function (item) {
          const types = Array.isArray(item?.['@type']) ? item['@type'] : [item?.['@type']];

          return item && (
            types.includes('Product') ||
            types.includes('Drug') ||
            item['@id'] === pageUrl + '#product'
          );
        })) {
          script.remove();
        }
      } catch (error) {
        // Leave unrelated invalid JSON-LD untouched.
      }
    });
  }

  removeLegacyProductSchema(document);

  const productSchemaObserver = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      mutation.addedNodes.forEach(function (node) {
        if (node.nodeType === Node.ELEMENT_NODE) removeLegacyProductSchema(node);
      });
    });
  });

  productSchemaObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
  window.setTimeout(function () {
    productSchemaObserver.disconnect();
  }, 10000);

  const schema = document.createElement('script');
  schema.id = 'product-detail-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        publisher: { '@id': organizationId },
        inLanguage: document.documentElement.lang || 'en'
      },
      webPage,
      medicine,
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Products',
            item: new URL('/products', siteUrl).href
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: productName,
            item: pageUrl
          }
        ]
      }
    ]
  });
  document.head.appendChild(schema);
}

// LEARN AND CPD COLLECTION SCHEMA
function generateLearnCpdCollectionSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.learnCpd) return;

  const pageUrl = getSchemaPageUrl();
  const itemListElement = [];
  const usedUrls = new Set();

  document.querySelectorAll('.section_learn-video .learn-video_card[data-video-url]').forEach(function (card) {
    if (!isIncludedInUkSchema(card)) return;

    const videoUrl = card.getAttribute('data-video-url');
    const title = card.querySelector('.heading-style-h3');

    if (!videoUrl || !title) return;

    const url = new URL(videoUrl, pageUrl).href;
    const name = title.textContent.replace(/\s+/g, ' ').trim();

    if (!name || usedUrls.has(url)) return;

    usedUrls.add(url);

    const listItem = {
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      name: name,
      url: url
    };
    const content = card.querySelector('.learn-video_card-content-top');
    const image = card.querySelector('.learn-video_image[src]');

    if (content) {
      const contentClone = content.cloneNode(true);
      const removableTitle = contentClone.querySelector('.heading-style-h3');
      const removableTag = contentClone.querySelector('.learn-video_tag');

      if (removableTitle) removableTitle.remove();
      if (removableTag) removableTag.remove();

      const description = contentClone.textContent.replace(/\s+/g, ' ').trim();
      if (description) listItem.description = description;
    }

    if (image) listItem.image = new URL(image.src, pageUrl).href;

    itemListElement.push(listItem);
  });

  const cpdSection = document.querySelector('.section_cpd');
  const cpdLink = cpdSection?.querySelector('a.button[href^="http"]');

  if (cpdSection && cpdLink && isIncludedInUkSchema(cpdLink)) {
    const url = new URL(cpdLink.getAttribute('href'), pageUrl).href;
    const heading = cpdSection.querySelector('.heading-style-h2');
    const description = cpdSection.querySelector('p');
    const name = heading
      ? heading.textContent.replace(/\s+/g, ' ').trim()
      : cpdLink.textContent.replace(/\s+/g, ' ').trim();

    if (name && !usedUrls.has(url)) {
      const listItem = {
        '@type': 'ListItem',
        position: itemListElement.length + 1,
        name: name,
        url: url
      };

      if (description) {
        const descriptionText = description.textContent.replace(/\s+/g, ' ').trim();
        if (descriptionText) listItem.description = descriptionText;
      }

      usedUrls.add(url);
      itemListElement.push(listItem);
    }
  }

  if (!itemListElement.length) return;

  const existingSchema = document.getElementById('learn-cpd-collection-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'learn-cpd-collection-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl + '#collection',
    name: document.title,
    description:
      document.querySelector('meta[name="description"]')?.content || undefined,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    }
  });
  document.head.appendChild(schema);
}

// ONLINE RETAILERS COLLECTION SCHEMA
function generateRetailersCollectionSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.retailers) return;

  const pageUrl = getSchemaPageUrl();
  const itemListElement = [];
  const usedUrls = new Set();

  document.querySelectorAll('.retailers_list .retailers_item').forEach(function (card) {
    if (!isIncludedInUkSchema(card)) return;

    const link = card.querySelector('a.retailers_link[href]');
    const nameElement = card.querySelector('.retailers_name');

    if (!link || !nameElement) return;

    const url = new URL(link.getAttribute('href'), pageUrl).href;
    const name = nameElement.textContent.replace(/\s+/g, ' ').trim();

    if (!name || usedUrls.has(url)) return;

    const listItem = {
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      name: name,
      url: url
    };
    const logo = card.querySelector('.retailers_logo[src]');

    if (logo) listItem.image = new URL(logo.src, pageUrl).href;

    usedUrls.add(url);
    itemListElement.push(listItem);
  });

  if (!itemListElement.length) return;

  const existingSchema = document.getElementById('retailers-collection-schema');

  if (existingSchema) existingSchema.remove();

  const schema = document.createElement('script');
  schema.id = 'retailers-collection-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl + '#online-retailers',
    name: document.title,
    url: pageUrl,
    mainEntity: {
      '@type': 'ItemList',
      name: 'Online Retailers',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    }
  });
  document.head.appendChild(schema);
}

// HOME PAGE SCHEMA
function generateHomePageSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.home) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const webpageId = siteUrl + '#webpage';
  const diseasesId = siteUrl + '#disease-guides';
  const articlesId = siteUrl + '#featured-articles';
  const videosId = siteUrl + '#latest-videos';
  const siteName = document.title.split(/\s*\u00b7\s*/)[0].trim();
  const headline = document.querySelector('.section_home-hero h1')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const heroDescription = document.querySelector(
    '.section_home-hero .text-size-medium.is-home-header'
  )?.textContent.replace(/\s+/g, ' ').trim();
  const description = document.querySelector('meta[name="description"]')?.content.trim() ||
    heroDescription;
  const logo = document.querySelector('.footer_logo[src]');
  const primaryImage = document.querySelector('meta[property="og:image"]')?.content;
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const servedCountryCodes = Array.from(document.querySelectorAll('[data-test-country]'))
    .map(function (trigger) {
      const country = trigger.getAttribute('data-test-country')?.toUpperCase();
      return country === 'UK' ? 'GB' : country;
    })
    .filter(function (country, index, countries) {
      return country && countries.indexOf(country) === index;
    });
  const socialUrls = Array.from(document.querySelectorAll(
    '.section_socials-cta a[href^="http"], .section_social-feed .social_link[href^="http"]'
  ))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (description) organization.description = description;

  if (logo) {
    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: new URL(logo.getAttribute('src'), pageUrl).href,
      contentUrl: new URL(logo.getAttribute('src'), pageUrl).href,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }

  if (servedCountryCodes.length) {
    organization.areaServed = servedCountryCodes.map(function (country) {
      return {
        '@type': 'Country',
        identifier: country
      };
    });
  }

  if (socialUrls.length) organization.sameAs = socialUrls;

  function createItemList(selector, listId, name, getItem) {
    const itemListElement = [];
    const usedUrls = new Set();

    document.querySelectorAll(selector).forEach(function (element) {
      if (!isIncludedInUkSchema(element)) return;

      const item = getItem(element);

      if (!item?.url || !item.name || usedUrls.has(item.url)) return;

      usedUrls.add(item.url);
      itemListElement.push({
        '@type': 'ListItem',
        position: itemListElement.length + 1,
        item: item
      });
    });

    if (!itemListElement.length) return null;

    return {
      '@type': 'ItemList',
      '@id': listId,
      name: name,
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      numberOfItems: itemListElement.length,
      itemListElement: itemListElement
    };
  }

  const diseaseList = createItemList(
    '.section_diseases-more .disease-list_item',
    diseasesId,
    'Animal disease guides',
    function (item) {
      const link = item.querySelector('a.disease-list_link[href]');
      const category = item.closest('.layout_col')?.querySelector('.heading-style-h3')
        ?.textContent.replace(/\s+/g, ' ').trim();
      const name = link?.textContent.replace(/\s+/g, ' ').trim();

      if (!link || !name) return null;

      const page = {
        '@type': 'WebPage',
        name: name,
        url: new URL(link.getAttribute('href'), pageUrl).href
      };

      if (category) {
        page.about = {
          '@type': 'Thing',
          name: category
        };
      }
      return page;
    }
  );
  const articleList = createItemList(
    '.section_blog-featured .blog-list_item',
    articlesId,
    'Featured animal health articles',
    function (item) {
      const link = item.querySelector('a.blog-list_link[href]');
      const title = item.querySelector('.blog-list_title');
      const image = item.querySelector('.blog-list_img[src]');
      const categories = Array.from(item.querySelectorAll('.category_tag'))
        .map(function (category) {
          return category.textContent.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean);

      if (!link || !title) return null;

      const article = {
        '@type': 'BlogPosting',
        name: title.textContent.replace(/\s+/g, ' ').trim(),
        headline: title.textContent.replace(/\s+/g, ' ').trim(),
        url: new URL(link.getAttribute('href'), pageUrl).href
      };

      if (image) article.image = new URL(image.src, pageUrl).href;
      if (categories.length) {
        article.about = categories.map(function (category) {
          return {
            '@type': 'Thing',
            name: category
          };
        });
      }
      return article;
    }
  );
  const videoList = createItemList(
    '.section_video-slider .video-list_item.is-slider',
    videosId,
    'Latest animal health videos',
    function (item) {
      const link = item.querySelector('a.video-list_link[href]');
      const title = item.querySelector('.blog-list_title.is-video-list');
      const image = item.querySelector('.video-list_img-wrap img[src]');
      const categories = Array.from(item.querySelectorAll('.category_tag'))
        .map(function (category) {
          return category.textContent.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean);

      if (!link || !title) return null;

      const videoPage = {
        '@type': 'WebPage',
        name: title.textContent.replace(/\s+/g, ' ').trim(),
        url: new URL(link.getAttribute('href'), pageUrl).href
      };

      if (image) videoPage.image = new URL(image.src, pageUrl).href;
      if (categories.length) {
        videoPage.about = categories.map(function (category) {
          return {
            '@type': 'Thing',
            name: category
          };
        });
      }
      return videoPage;
    }
  );
  const contentLists = [diseaseList, articleList, videoList].filter(Boolean);
  const homePage = {
    '@type': 'WebPage',
    '@id': webpageId,
    url: pageUrl,
    name: document.title,
    headline: headline || document.title,
    isPartOf: { '@id': websiteId },
    about: { '@id': organizationId },
    mainEntity: [{ '@id': organizationId }].concat(
      contentLists.map(function (list) {
        return { '@id': list['@id'] };
      })
    ),
    publisher: { '@id': organizationId },
    inLanguage: document.documentElement.lang || 'en'
  };

  if (description) homePage.description = description;
  if (primaryImage) {
    homePage.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: new URL(primaryImage, pageUrl).href
    };
  }
  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
    try {
      const existingSchema = JSON.parse(script.textContent);
      const graph = Array.isArray(existingSchema['@graph'])
        ? existingSchema['@graph']
        : [existingSchema];

      if (graph.some(function (item) {
        return item && item['@id'] === webpageId;
      })) {
        script.remove();
      }
    } catch (error) {
      // Leave unrelated invalid JSON-LD untouched.
    }
  });

  const schema = document.createElement('script');
  schema.id = 'home-page-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        description: description || undefined,
        publisher: { '@id': organizationId },
        inLanguage: document.documentElement.lang || 'en'
      },
      homePage
    ].concat(contentLists)
  });
  document.head.appendChild(schema);
}

// CONTACT PAGE SCHEMA
function generateContactPageSchema() {
  if (document.documentElement.dataset.wfPage !== WEBFLOW_PAGE_IDS.contact) return;

  const contactSection = document.querySelector('.section_contact');

  if (!contactSection) return;

  const pageUrl = getSchemaPageUrl();
  const siteUrl = new URL('/', pageUrl).href;
  const organizationId = siteUrl + '#organization';
  const websiteId = siteUrl + '#website';
  const pageId = pageUrl + '#webpage';
  const breadcrumbId = pageUrl + '#breadcrumb';
  const description = document.querySelector('meta[name="description"]')?.content || '';
  const headline = contactSection.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim();
  const siteName = document.title.split(/\s*\u00b7\s*/).pop().trim();
  const companyName = contactSection.querySelector('.contact_wrapper .heading-style-h5')
    ?.textContent.replace(/\s+/g, ' ').trim();
  const emailLink = contactSection.querySelector('a[href^="mailto:"]');
  const phoneLink = contactSection.querySelector('a[href^="tel:"]');
  const mapLink = contactSection.querySelector('a.contact_item[href*="google.com/maps"]');
  const companyLink = Array.from(contactSection.querySelectorAll('a.contact_item[href^="http"]'))
    .find(function (link) {
      return !link.href.includes('google.com/maps');
    });
  const logo = document.querySelector('.footer_logo[src]');
  const primaryImage = document.querySelector('meta[property="og:image"]')?.content;
  const copyrightText = document.querySelector('.footer_copyright')
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const legalNameMatch = copyrightText.match(/\u00a9\s*\d{4}\s+(.+?)\s+All Rights/i);
  const email = emailLink
    ? decodeURIComponent(emailLink.href.replace(/^mailto:/i, '').split('?')[0])
    : '';
  const telephone = phoneLink
    ? phoneLink.href.replace(/^tel:/i, '').replace(/\s+/g, '')
    : '';
  const addressText = mapLink
    ? mapLink.textContent.replace(/\s+/g, ' ').trim()
    : '';
  const addressParts = addressText
    .split(',')
    .map(function (part) {
      return part.trim();
    })
    .filter(Boolean);
  const socialUrls = Array.from(contactSection.querySelectorAll('.social_link[href^="http"]'))
    .map(function (link) {
      const url = new URL(link.getAttribute('href'), pageUrl);
      url.search = '';
      return url.href;
    })
    .filter(function (url, index, urls) {
      return urls.indexOf(url) === index;
    });
  const servedCountryCodes = Array.from(document.querySelectorAll('[data-test-country]'))
    .map(function (trigger) {
      const country = trigger.getAttribute('data-test-country')?.toUpperCase();
      return country === 'UK' ? 'GB' : country;
    })
    .filter(function (country, index, countries) {
      return country && countries.indexOf(country) === index;
    });
  const language = document.documentElement.lang || 'en';
  const organization = {
    '@type': 'Organization',
    '@id': organizationId,
    name: siteName,
    url: siteUrl
  };

  if (legalNameMatch) organization.legalName = legalNameMatch[1].trim();
  if (description) organization.description = description;
  if (email) organization.email = email;
  if (telephone) organization.telephone = telephone;
  if (logo) {
    organization.logo = {
      '@type': 'ImageObject',
      '@id': siteUrl + '#logo',
      url: new URL(logo.getAttribute('src'), pageUrl).href,
      contentUrl: new URL(logo.getAttribute('src'), pageUrl).href,
      caption: siteName
    };
    organization.image = { '@id': siteUrl + '#logo' };
  }
  if (companyLink || companyName) {
    organization.parentOrganization = {
      '@type': 'Organization',
      name: companyName || companyLink.textContent.replace(/\s+/g, ' ').trim()
    };
    if (companyLink) organization.parentOrganization.url = companyLink.href;
  }
  const organizationLocation = {
    '@type': 'Place',
    name: companyName || siteName
  };

  if (addressParts.length) {
    organizationLocation.address = {
      '@type': 'PostalAddress',
      streetAddress: addressParts.slice(0, 2).join(', '),
      addressLocality: addressParts[2] || undefined,
      addressRegion: addressParts[3] || undefined,
      addressCountry: addressParts.some(function (part) {
        return /ireland/i.test(part);
      }) ? 'IE' : undefined
    };
  }
  if (mapLink) {
    organizationLocation.hasMap = mapLink.href;

    const coordinates = mapLink.href.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);

    if (coordinates) {
      organizationLocation.geo = {
        '@type': 'GeoCoordinates',
        latitude: Number(coordinates[1]),
        longitude: Number(coordinates[2])
      };
    }
  }
  if (addressParts.length || mapLink) organization.location = organizationLocation;
  if (servedCountryCodes.length) {
    organization.areaServed = servedCountryCodes.map(function (country) {
      return {
        '@type': 'Country',
        identifier: country
      };
    });
  }
  if (email || telephone) {
    organization.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: email || undefined,
      telephone: telephone || undefined,
      areaServed: servedCountryCodes.length ? servedCountryCodes : undefined,
      availableLanguage: [language]
    };
  }
  if (socialUrls.length || companyLink) {
    organization.sameAs = socialUrls.concat(companyLink ? [companyLink.href] : [])
      .filter(function (url, index, urls) {
        return urls.indexOf(url) === index;
      });
  }

  const contactPage = {
    '@type': 'ContactPage',
    '@id': pageId,
    url: pageUrl,
    name: document.title,
    headline: headline || document.title,
    description: description || undefined,
    isPartOf: { '@id': websiteId },
    about: { '@id': organizationId },
    mainEntity: { '@id': organizationId },
    publisher: { '@id': organizationId },
    inLanguage: language,
    breadcrumb: { '@id': breadcrumbId }
  };
  const significantLinks = [
    email ? 'mailto:' + email : '',
    telephone ? 'tel:' + telephone : '',
    companyLink ? companyLink.href : ''
  ].filter(Boolean);
  const potentialActions = [];

  if (primaryImage) {
    contactPage.primaryImageOfPage = {
      '@type': 'ImageObject',
      url: new URL(primaryImage, pageUrl).href
    };
  }
  if (significantLinks.length) contactPage.significantLink = significantLinks;
  if (document.getElementById('message')) {
    potentialActions.push({
      '@type': 'CommunicateAction',
      name: 'Message Us',
      target: pageUrl + '#message'
    });
  }
  if (email) {
    potentialActions.push({
      '@type': 'CommunicateAction',
      name: 'Email Us',
      target: 'mailto:' + email
    });
  }
  if (telephone) {
    potentialActions.push({
      '@type': 'CommunicateAction',
      name: 'Call Us',
      target: 'tel:' + telephone
    });
  }
  if (potentialActions.length) contactPage.potentialAction = potentialActions;

  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
    try {
      const existingSchema = JSON.parse(script.textContent);
      const graph = Array.isArray(existingSchema['@graph'])
        ? existingSchema['@graph']
        : [existingSchema];

      if (graph.some(function (item) {
        return item && item['@type'] === 'ContactPage';
      })) {
        script.remove();
      }
    } catch (error) {
      // Leave unrelated invalid JSON-LD untouched.
    }
  });

  const schema = document.createElement('script');
  schema.id = 'contact-page-schema';
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: siteUrl,
        name: siteName,
        description: description || undefined,
        publisher: { '@id': organizationId },
        inLanguage: language
      },
      contactPage,
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: headline || 'Contact',
            item: pageUrl
          }
        ]
      }
    ]
  });
  document.head.appendChild(schema);
}

// CONVERT FAQ LINKS TO BUTTON LIST AFTER COUNTRY CONTENT IS RESOLVED
function initFaqLinkButtons() {
  $('.faq_answer').each(function () {
    const $answer = $(this);
    let $group = $answer.children('.button-group.is-vertical').first();

    if (!$group.length) {
      $group = $('<div class="button-group is-vertical" style="padding-bottom:1.5rem;"></div>');
      $answer.append($group);
    }

    function makeButton(href, text) {
      text = $.trim(text).replace(/\.{2,}$/, '');

      const $button = $('<a>', {
        href: href,
        class: 'button is-tertiary w-inline-block'
      });

      $button.append($('<div>').text(text));
      $button.append(
        '<div class="button_icon w-embed"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" width="100%" height="100%" fill="none"><path d="M534.9 278.6l22.6-22.6-22.6-22.6-160-160-22.6-22.6-45.3 45.3c1.3 1.3 44 44 128 128l-402.7 0 0 64 402.7 0c-84 84-126.7 126.7-128 128l45.3 45.3 22.6-22.6 160-160z" fill="currentColor" stroke="currentColor"></path></svg></div>'
      );

      return $button;
    }

    const mainButtons = [];
    const extraButtons = [];

    $answer.find('.text-rich-text.is-faq:not(.is-faq-buttons)').each(function () {
      const $lastP = $(this).children('p').last();

      while ($lastP.length) {
        let node = $lastP.contents().last()[0];

        while (
          node &&
          ((node.nodeType === 3 && !$.trim(node.nodeValue)) ||
            (node.nodeType === 1 && node.tagName === 'BR'))
        ) {
          $(node).remove();
          node = $lastP.contents().last()[0];
        }

        if (!node || node.nodeType !== 1 || node.tagName.toLowerCase() !== 'a') break;

        const $link = $(node);
        mainButtons.unshift(makeButton($link.attr('href'), $link.text()));
        $link.remove();
      }
    });

    $answer.find('.text-rich-text.is-faq-buttons').each(function () {
      $(this).find('a').each(function () {
        extraButtons.push(makeButton($(this).attr('href'), $(this).text()));
      });

      $(this).remove();
    });

    $group.empty().append(mainButtons).append(extraButtons);
  });
}

countryContentReady.then(initFaqLinkButtons);

// CONVERT DOSING GUIDE RICH-TEXT LINKS TO THE EXISTING BUTTON LIST
function initDosingGuideLinkButtons() {
  $('.blog_button-wrap.is-dosing').each(function () {
    const $wrap = $(this);
    const $source = $wrap.children('.text-rich-text.is-blog-buttons').first();
    const $group = $wrap.children('.button-group.is-vertical').first();
    const $template = $group.children('a.button.is-tertiary').first();

    if (!$source.length || !$group.length || !$template.length) return;

    const $buttons = $source.find('a[href]').map(function () {
      const $link = $(this);
      const $button = $template.clone();

      $button.attr('href', $link.attr('href'));
      $button.children('div').first().text($.trim($link.text()).replace(/\.{2,}$/, ''));

      return $button[0];
    }).get();

    if (!$buttons.length) {
      $wrap.remove();
      return;
    }

    $group.empty().append($buttons).removeClass('hide');
    $source.remove();
  });
}

countryContentReady.then(initDosingGuideLinkButtons);

// CONVERT BLOG "KEEP LEARNING" RICH-TEXT LINKS TO BUTTONS
function initBlogLinkButtons() {
  $('.blog_button-wrap:not(.is-dosing)').each(function () {
    const $wrap = $(this);
    const $source = $wrap.children('.text-rich-text.is-blog-buttons').first();
    const $links = $source.find('a[href]');

    if (!$source.length || !$links.length) return;

    const $group = $('<div class="button-group is-vertical"></div>');

    $links.each(function () {
      const $link = $(this);
      const $button = $('<a class="button is-tertiary w-inline-block"></a>');
      const target = $link.attr('target');
      const rel = $link.attr('rel');

      $button.attr('href', $link.attr('href'));
      if (target) $button.attr('target', target);
      if (rel) $button.attr('rel', rel);

      $button.append($('<div></div>').text($.trim($link.text()).replace(/\.{2,}$/, '')));
      $button.append(
        '<div class="button_icon w-embed"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" width="100%" height="100%" fill="none"><path d="M534.9 278.6l22.6-22.6-22.6-22.6-160-160-22.6-22.6-45.3 45.3c1.3 1.3 44 44 128 128l-402.7 0 0 64 402.7 0c-84 84-126.7 126.7-128 128l45.3 45.3 22.6-22.6 160-160z" fill="currentColor" stroke="currentColor"></path></svg></div>'
      );
      $group.append($button);
    });

    $source.replaceWith($group);
  });
}

countryContentReady.then(initBlogLinkButtons);

// SET SLIDER MASK HEIGHT
$(function () {
  function setMaskHeights() {
    $('.w-slider').each(function () {
      const $slider = $(this);
      const height = $slider.find('.w-slider-mask').outerHeight();

      if (height) {
        $slider.find('.w-slide').height(height);
      }
    });
  }

  let timeout;

  function runSetMaskHeights() {
    clearTimeout(timeout);
    timeout = setTimeout(setMaskHeights, 50);
  }

  setMaskHeights();
  $(window).on('resize', runSetMaskHeights);

  new MutationObserver(runSetMaskHeights).observe(document.body, {
    childList: true,
    subtree: true
  });
});

// LEARN VIDEO STICKY CARDS
function initLearnVideoStickyCards() {
  const cards = Array.from(document.querySelectorAll('.learn-video_card'));
  const stickyTop = 90;
  const animationLead = 230;
  const overlays = [];
  let ticking = false;

  if (!cards.length) return;

  function update() {
    cards.forEach(function (card, index) {
      if (index === cards.length - 1) {
        card.style.transform = 'scale(1)';
        return;
      }

      const nextCardTop = cards[index + 1].getBoundingClientRect().top;
      const animationStart = stickyTop + animationLead;
      const progress = Math.min(1, Math.max(0,
        (animationStart - nextCardTop) / (animationStart - stickyTop)
      ));
      const easedProgress = progress * progress * (3 - 2 * progress);

      card.style.transform = 'scale(' + (1 - easedProgress * 0.2) + ')';
      overlays[index].style.opacity = String(easedProgress);
    });

    ticking = false;
  }

  cards.slice(0, -1).forEach(function (card) {
    const overlay = document.createElement('div');

    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.cssText =
      'position:absolute;inset:0;z-index:999;pointer-events:none;' +
      'border-radius:inherit;background:rgba(17,17,17,0.25);opacity:0;';
    card.appendChild(overlay);
    overlays.push(overlay);

    card.style.transformOrigin = 'center top';
    card.style.willChange = 'transform';
  });

  window.addEventListener('scroll', function () {
    if (ticking) return;

    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLearnVideoStickyCards);
} else {
  initLearnVideoStickyCards();
}

// LEARN VIDEO EMAIL GATE
(function () {
  const storageKey = 'fhfLearnVideoEmail';
  const pendingVideoKey = 'fhfPendingLearnVideoUrl';
  const pendingVideoIndexKey = 'fhfPendingLearnVideoIndex';
  const cardSelector = '.learn-video_card[data-video-url]';
  const triggerSelector =
    `${cardSelector} .button, ${cardSelector} .learn-video_image-wrapper`;
  const gateFormSelector =
    '.learn_email-gate-popup form, .learn-video_email-gate-popup form';
  const subscriptionFormSelector =
    'form[data-name="Subscribe"], form[name="wf-form-Subscribe"], #wf-form-Subscribe';
  const emailSelector = 'input[type="email"], input[name="EMAIL"]';
  const successSelector = '.w-form-done';
  const failSelector = '.w-form-fail';
  const popupSelector = '.learn_email-gate-popup, .learn-video_email-gate-popup';
  const videoPositionPrefix = 'fhfVideoPosition:';
  const videoPositionTtl = 12 * 60 * 60 * 1000;
  let openedAfterSuccess = false;
  let videoTrackingTimer = null;
  const lastSavedPositions = {};

  function debug(message, data) {
    if (data === undefined) {
      console.log('[FHF video gate]', message);
      return;
    }

    console.log('[FHF video gate]', message, data);
  }

  function getStoredEmail() {
    let storedEmail = '';

    try {
      storedEmail = localStorage.getItem(storageKey) || '';
    } catch (error) {}

    if (storedEmail) return storedEmail;

    const match = document.cookie.match(
      new RegExp('(?:^|; )' + storageKey + '=([^;]*)')
    );

    return match ? decodeURIComponent(match[1]) : '';
  }

  function storeEmail(email) {
    try {
      localStorage.setItem(storageKey, email);
    } catch (error) {}

    document.cookie = storageKey + '=' + encodeURIComponent(email) +
      '; max-age=315360000; path=/; SameSite=Lax';
  }

  function getPendingVideoUrl() {
    try {
      return sessionStorage.getItem(pendingVideoKey) || '';
    } catch (error) {
      return window[pendingVideoKey] || '';
    }
  }

  function setPendingVideoUrl(url, index) {
    try {
      sessionStorage.setItem(pendingVideoKey, url);
      sessionStorage.setItem(pendingVideoIndexKey, String(index));
    } catch (error) {
      window[pendingVideoKey] = url;
      window[pendingVideoIndexKey] = index;
    }

    debug('pending video set', url);
  }

  function clearPendingVideoUrl() {
    try {
      sessionStorage.removeItem(pendingVideoKey);
      sessionStorage.removeItem(pendingVideoIndexKey);
    } catch (error) {
      window[pendingVideoKey] = '';
      window[pendingVideoIndexKey] = '';
    }

    debug('pending video cleared');
  }

  function getVideoItems() {
    return Array.from(document.querySelectorAll(cardSelector)).map(function (card) {
      const title = card.querySelector('.heading-style-h3, h3');

      return {
        src: toVideoEmbedUrl(card.getAttribute('data-video-url')),
        type: 'iframe',
        opts: {
          caption: title ? title.textContent.trim() : ''
        }
      };
    }).filter(function (item) {
      return !!item.src;
    });
  }

  function hideEmailPopup(form) {
    const popup = (form && form.closest(popupSelector)) ||
      document.querySelector(popupSelector);

    if (!popup) return;

    if (window.jQuery) jQuery(popup).stop(true, true).hide();

    popup.style.setProperty('display', 'none', 'important');
    popup.style.opacity = '0';
    popup.setAttribute('aria-hidden', 'true');
    debug('email popup hidden');
  }

  function getPendingVideoIndex() {
    try {
      const value = sessionStorage.getItem(pendingVideoIndexKey);
      return value === null ? -1 : Number(value);
    } catch (error) {
      return Number(window[pendingVideoIndexKey] ?? -1);
    }
  }

  function getYouTubeVideoId(url) {
    try {
      const parsed = new URL(url, window.location.href);
      const host = parsed.hostname.replace(/^www\./, '');

      if (host === 'youtu.be') return parsed.pathname.slice(1).split('/')[0] || '';
      if (parsed.pathname === '/watch') return parsed.searchParams.get('v') || '';
      if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.split('/')[2] || '';
      }
    } catch (error) {
      return '';
    }

    return '';
  }

  function getSavedVideoPosition(videoId) {
    if (!videoId) return 0;

    try {
      const key = videoPositionPrefix + videoId;
      const saved = JSON.parse(localStorage.getItem(key) || 'null');

      if (!saved || !Number.isFinite(saved.position) ||
        !Number.isFinite(saved.savedAt) || Date.now() - saved.savedAt >= videoPositionTtl) {
        localStorage.removeItem(key);
        return 0;
      }

      return Math.max(0, saved.position);
    } catch (error) {
      return 0;
    }
  }

  function saveVideoPosition(videoId, seconds, duration) {
    if (!videoId || !Number.isFinite(seconds)) return;

    const position = duration && duration - seconds <= 5 ? 0 : Math.max(0, Math.floor(seconds));
    if (lastSavedPositions[videoId] === position) return;

    lastSavedPositions[videoId] = position;

    try {
      localStorage.setItem(videoPositionPrefix + videoId, JSON.stringify({
        position: position,
        savedAt: Date.now()
      }));
    } catch (error) {
      debug('video position could not be stored', error);
    }
  }

  function requestVideoPosition() {
    const iframe = document.querySelector('.fancybox-slide--current iframe');

    if (!iframe || !iframe.contentWindow) return;

    iframe.contentWindow.postMessage(JSON.stringify({
      event: 'listening',
      id: 'fhf-video-gate'
    }), 'https://www.youtube.com');
    iframe.contentWindow.postMessage(JSON.stringify({
      event: 'command',
      func: 'getCurrentTime',
      args: []
    }), 'https://www.youtube.com');
  }

  function startVideoTracking() {
    clearInterval(videoTrackingTimer);
    requestVideoPosition();
    videoTrackingTimer = setInterval(requestVideoPosition, 1000);
  }

  function stopVideoTracking() {
    requestVideoPosition();
    clearInterval(videoTrackingTimer);
    videoTrackingTimer = null;
  }

  function openVideo(url, requestedIndex) {
    if (!url) {
      debug('open skipped because URL is empty');
      return;
    }

    const embedUrl = toVideoEmbedUrl(url);
    const items = getVideoItems();
    let startIndex = Number.isInteger(requestedIndex) &&
      requestedIndex >= 0 && requestedIndex < items.length
      ? requestedIndex
      : items.findIndex(function (item) {
        return item.src === embedUrl;
      });

    if (startIndex < 0) {
      items.push({ src: embedUrl, type: 'iframe' });
      startIndex = items.length - 1;
    }

    if (window.jQuery && jQuery.fancybox) {
      debug('opening Fancybox gallery', {
        url: embedUrl,
        startIndex: startIndex,
        itemCount: items.length
      });
      jQuery.fancybox.open(items, {
        loop: false,
        arrows: true,
        infobar: true,
        buttons: ['close'],
        iframe: {
          preload: false
        },
        afterShow: startVideoTracking,
        beforeClose: stopVideoTracking,
        afterClose: stopVideoTracking
      }, startIndex);
    } else {
      debug('Fancybox unavailable, opening new tab', embedUrl);
      window.open(embedUrl, '_blank', 'noopener');
    }
  }

  function toVideoEmbedUrl(url) {
    try {
      const parsed = new URL(url, window.location.href);
      const host = parsed.hostname.replace(/^www\./, '');
      let videoId = '';

      if (host === 'youtube.com' || host === 'm.youtube.com') {
        if (parsed.pathname === '/watch') {
          videoId = parsed.searchParams.get('v') || '';
        } else if (parsed.pathname.startsWith('/embed/')) {
          return parsed.href;
        } else if (parsed.pathname.startsWith('/shorts/')) {
          videoId = parsed.pathname.split('/')[2] || '';
        }
      } else if (host === 'youtu.be') {
        videoId = parsed.pathname.slice(1).split('/')[0] || '';
      }

      if (!videoId) return url;

      const embed = new URL('https://www.youtube.com/embed/' + videoId);
      const list = parsed.searchParams.get('list');
      const index = parsed.searchParams.get('index');
      const savedPosition = getSavedVideoPosition(videoId);

      embed.searchParams.set('autoplay', '1');
      embed.searchParams.set('enablejsapi', '1');
      embed.searchParams.set('origin', window.location.origin);
      embed.searchParams.set('playsinline', '1');
      embed.searchParams.set('rel', '0');

      if (list) embed.searchParams.set('list', list);
      if (index) embed.searchParams.set('index', index);
      if (savedPosition > 0) embed.searchParams.set('start', String(savedPosition));

      return embed.href;
    } catch (error) {
      return url;
    }
  }

  function isVisible(element) {
    return !!(
      element &&
      getComputedStyle(element).display !== 'none' &&
      getComputedStyle(element).visibility !== 'hidden'
    );
  }

  window.addEventListener('message', function (event) {
    if (!/^https:\/\/(?:www\.)?youtube\.com$/.test(event.origin)) return;

    let message = event.data;

    try {
      if (typeof message === 'string') message = JSON.parse(message);
    } catch (error) {
      return;
    }

    const info = message && message.info;
    if (!info || !Number.isFinite(info.currentTime)) return;

    const iframe = Array.from(document.querySelectorAll('.fancybox-iframe, .fancybox-slide iframe'))
      .find(function (candidate) {
        return candidate.contentWindow === event.source;
      });
    const videoId = iframe ? getYouTubeVideoId(iframe.src) : '';

    saveVideoPosition(videoId, info.currentTime, info.duration);
  });

  function completeGate(form) {
    const videoUrl = getPendingVideoUrl();
    const videoIndex = getPendingVideoIndex();

    debug('completeGate called', {
      hasForm: !!form,
      videoUrl: videoUrl,
      openedAfterSuccess: openedAfterSuccess
    });

    if (!form || !videoUrl || openedAfterSuccess) return;

    openedAfterSuccess = true;
    clearPendingVideoUrl();
    hideEmailPopup(form);

    setTimeout(function () {
      openVideo(videoUrl, videoIndex);
      openedAfterSuccess = false;
    }, 100);
  }

  function completeSubscription(form) {
    const emailInput = form && form.querySelector(emailSelector);
    const email = emailInput && emailInput.value.trim();

    if (!email) {
      debug('subscription email missing at completion');
      return false;
    }

    storeEmail(email);
    debug('site-wide subscriber access stored');
    return true;
  }

  function completeSuccessfulSubscription(form) {
    if (!completeSubscription(form)) return;

    if (form.matches(gateFormSelector) && getPendingVideoUrl()) {
      completeGate(form);
    }
  }

  function successIsVisibleForForm(form) {
    const formWrap = form && form.closest('.w-form');
    const success = formWrap && formWrap.querySelector(successSelector);

    return isVisible(success);
  }

  function failureIsVisibleForForm(form) {
    const formWrap = form && form.closest('.w-form');
    const failure = formWrap && formWrap.querySelector(failSelector);

    return isVisible(failure);
  }

  function watchForSuccess(form, onSuccess) {
    const formWrap = form && form.closest('.w-form');
    const success = formWrap && formWrap.querySelector(successSelector);

    debug('watchForSuccess called', {
      hasFormWrap: !!formWrap,
      hasSuccess: !!success,
      successVisible: successIsVisibleForForm(form)
    });

    if (!formWrap || !success) return;

    if (successIsVisibleForForm(form)) {
      debug('success already visible');
      onSuccess(form);
      return;
    }

    const observer = new MutationObserver(function () {
      debug('form mutation observed', {
        successVisible: successIsVisibleForForm(form),
        failureVisible: failureIsVisibleForForm(form)
      });

      if (!successIsVisibleForForm(form)) return;

      observer.disconnect();
      debug('success became visible');
      onSuccess(form);
    });

    observer.observe(formWrap, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  document.addEventListener('click', function (event) {
    const trigger = event.target.closest(triggerSelector);

    if (!trigger) return;

    const card = trigger.closest(cardSelector);
    const videoUrl = card && card.getAttribute('data-video-url');
    const cards = Array.from(document.querySelectorAll(cardSelector));
    const videoIndex = cards.indexOf(card);

    debug('video trigger clicked', {
      trigger: trigger.matches('.learn-video_image-wrapper') ? 'image' : 'button',
      hasCard: !!card,
      videoUrl: videoUrl,
      hasStoredEmail: !!getStoredEmail()
    });

    if (!videoUrl) return;

    setPendingVideoUrl(videoUrl, videoIndex);

    if (!getStoredEmail()) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    openVideo(videoUrl, videoIndex);
  }, true);

  document.addEventListener('submit', function (event) {
    const form = event.target;

    if (!form.matches(subscriptionFormSelector)) return;

    const emailInput = form.querySelector(emailSelector);
    const email = emailInput && emailInput.value.trim();
    const videoUrl = getPendingVideoUrl();

    debug('form submit captured', {
      emailPresent: !!email,
      videoUrl: videoUrl,
      valid: form.checkValidity()
    });

    if (!email || !form.checkValidity()) return;

    watchForSuccess(form, completeSuccessfulSubscription);

    setTimeout(function () {
      debug('500ms success check', {
        successVisible: successIsVisibleForForm(form),
        failureVisible: failureIsVisibleForForm(form)
      });

      if (successIsVisibleForForm(form)) completeSuccessfulSubscription(form);
    }, 500);

    if (!form.matches(gateFormSelector) || !videoUrl) return;

    setTimeout(function () {
      debug('2500ms fallback check', {
        successVisible: successIsVisibleForForm(form),
        failureVisible: failureIsVisibleForForm(form)
      });

      if (successIsVisibleForForm(form) || failureIsVisibleForForm(form)) return;

      debug('no success or failure visible, using fallback completion');
      completeSuccessfulSubscription(form);
    }, 2500);
  }, true);

  document.addEventListener('fhf:subscription-success', function (event) {
    const form = event.detail && event.detail.form;

    if (form && form.matches(subscriptionFormSelector)) {
      completeSuccessfulSubscription(form);
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    debug('DOMContentLoaded setup', {
      formCount: document.querySelectorAll(subscriptionFormSelector).length,
      cardCount: document.querySelectorAll(cardSelector).length,
      fancyboxAvailable: !!(window.jQuery && jQuery.fancybox),
      storedEmailPresent: !!getStoredEmail()
    });

    document.querySelectorAll(subscriptionFormSelector).forEach(function (form) {
      watchForSuccess(form, completeSuccessfulSubscription);
    });
  });
})();

// CLEAR SEARCH INPUT
$(function () {
  const $search = $('#field');

  if (!$search.parent().hasClass('search-wrap')) {
    $search.wrap('<div class="search-wrap"></div>');
    $search.after(
      '<button type="button" class="search-clear" aria-label="Clear search">&times;</button>'
    );
  }

  $('<style>').text(`
    .search-wrap{
      position:relative;
      width:100%;
    }

    .search-clear{
      position:absolute;
      right:0.9rem;
      top:50%;
      transform:translateY(-50%);
      border:0;
      background:transparent;
      color:rgba(0,0,0,0.5);
      font-size:1.4rem;
      line-height:1;
      cursor:pointer;
      display:none;
      z-index:2;
      padding:0;
    }

    .search-clear:hover{
      color:rgba(0,0,0,0.75);
    }

    .search-clear.is-visible{
      display:block;
    }

    #field{
      padding-right:2.5rem!important;
    }
  `).appendTo('head');

  function toggleClear() {
    $('.search-clear').toggleClass('is-visible', $.trim($search.val()).length > 0);
  }

  $search.on('input keyup change paste cut search', function () {
    setTimeout(toggleClear, 0);
  });

  $search.on('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  });

  $('.search-clear').on('click', function () {
    const input = $search[0];

    input.value = '';

    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'Backspace' }));

    $search.focus();

    setTimeout(toggleClear, 0);
  });

  toggleClear();
});

// FAQ SEARCH
$(function () {
  const $search = $('#Search');
  const $items = $('.faq_item');
  const $columns = $('.faq_col');
  const markClass = 'faq-search-highlight';

  $('<style>').text(`
    .${markClass}{
      background:yellow!important;
      color:#000!important;
    }

    .is-no-search-results{
      display:none;
    }

    .faq-search-wrap{
      position:relative;
      width:100%;
    }

    .faq-search-clear{
      position:absolute;
      right:.9rem;
      top:50%;
      transform:translateY(-50%);
      border:0;
      background:transparent;
      color:inherit;
      font-size:1.4rem;
      line-height:1;
      cursor:pointer;
      display:none;
      z-index:2;
      padding:0;
    }

    .faq-search-clear.is-visible{
      display:block;
    }

    #Search{
      padding-right:2.5rem!important;
    }

    .is-faq-searching .faq_icon-wrapper,
    .is-faq-searching .faq_heading-icon,
    .is-faq-searching .faq_list-img{
      display:none!important;
    }
  `).appendTo('head');

  $search.attr({
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'off',
    spellcheck: 'false'
  });

  if (!$search.parent().hasClass('faq-search-wrap')) {
    $search
      .wrap('<div class="faq-search-wrap"></div>')
      .after(
        '<button type="button" class="faq-search-clear" aria-label="Clear search">&times;</button>'
      );
  }

  const $clear = $('.faq-search-clear');

  $('.faq_question-text, .faq_answer').each(function () {
    $(this).data('original-html', this.innerHTML);
  });

  function highlight(html, term) {
    const regex = new RegExp(
      `(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`,
      'gi'
    );

    const $html = $('<div>').html(html);

    $html
      .find('*')
      .addBack()
      .contents()
      .filter(function () {
        return (
          this.nodeType === 3 &&
          this.nodeValue.toLowerCase().includes(term.toLowerCase())
        );
      })
      .each(function () {
        $(this).replaceWith(
          this.nodeValue.replace(
            regex,
            `<mark class="${markClass}">$1</mark>`
          )
        );
      });

    return $html.html();
  }

  function setOpen($item, open) {
    $item
      .toggleClass('is-open', open)
      .find('.faq_answer')
      .first()
      .css({
        width: '100%',
        height: open ? 'auto' : '0px'
      });
  }

  function resetItem($item) {
    const $question = $item.find('.faq_question-text').first();
    const $answer = $item.find('.faq_answer').first();

    $question.html($question.data('original-html'));
    $answer.html($answer.data('original-html'));
  }

  function searchFaqs() {
    const term = $.trim($search.val());
    const query = term.toLowerCase();
    const searching = query.length > 0;

    $('body').toggleClass('is-faq-searching', searching);
    $clear.toggleClass('is-visible', searching);

    if (!searching) {
      $columns.show();

      $items.each(function () {
        const $item = $(this);

        resetItem($item);
        $item.show();
        setOpen($item, false);
      });

      $('.is-no-search-results').hide();
      return;
    }

    $items.each(function () {
      const $item = $(this);
      const $question = $item.find('.faq_question-text').first();
      const $answer = $item.find('.faq_answer').first();

      resetItem($item);

      const questionMatch = $question
        .text()
        .toLowerCase()
        .includes(query);

      const answerMatch = $answer
        .text()
        .toLowerCase()
        .includes(query);

      const match = questionMatch || answerMatch;

      $item.toggle(match);
      setOpen($item, answerMatch);

      if (match) {
        $question.html(
          highlight($question.data('original-html'), term)
        );

        $answer.html(
          highlight($answer.data('original-html'), term)
        );
      }
    });

    $columns.each(function () {
      const hasResults = $(this)
        .find('.faq_item')
        .filter(function () {
          return $(this).css('display') !== 'none';
        })
        .length > 0;

      $(this).toggle(hasResults);
    });

    const hasAnyResults = $items.filter(function () {
      return $(this).css('display') !== 'none';
    }).length > 0;

    $('.is-no-search-results').toggle(!hasAnyResults);
  }

  $search.on('input search', searchFaqs);

  $search.on('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  });

  $clear.on('click', function () {
    $search.val('').trigger('input').focus();
  });

  searchFaqs();
});
// $(function () {
//   const markClass = 'faq-search-highlight';

//   $('<style>')
//     .text(`
//       .${markClass}{
//         background:yellow!important;
//         color:#000!important;
//       }
//       .is-no-search-results{
//         display:none;
//       }
//     `)
//     .appendTo('head');

//   $('#Search').attr({
//     autocomplete: 'off',
//     autocorrect: 'off',
//     autocapitalize: 'off',
//     spellcheck: 'false'
//   });

//   $('.faq_question-text, .faq_answer').each(function () {
//     $(this).data('original-html', $(this).html());
//   });

//   function escapeRegExp(str) {
//     return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//   }

//   function highlightHtml(html, term) {
//     if (!term) return html;

//     const regex = new RegExp('(' + escapeRegExp(term) + ')', 'gi');
//     const $wrapper = $('<div>').html(html);

//     $wrapper.find('*').addBack().contents().each(function () {
//       if (this.nodeType === 3) {
//         const text = this.nodeValue;

//         if (text.toLowerCase().includes(term.toLowerCase())) {
//           $(this).replaceWith(text.replace(regex, `<mark class="${markClass}">$1</mark>`));
//         }
//       }
//     });

//     return $wrapper.html();
//   }

//   function openFaq($item) {
//     $item.addClass('is-open');
//     $item.find('.faq_answer').first().css({ width: '100%', height: 'auto' });
//   }

//   function closeFaq($item) {
//     $item.removeClass('is-open');
//     $item.find('.faq_answer').first().css({ width: '100%', height: '0px' });
//   }

//   function resetItem($item) {
//     const $question = $item.find('.faq_question-text').first();
//     const $answer = $item.find('.faq_answer').first();

//     $question.html($question.data('original-html'));
//     $answer.html($answer.data('original-html'));
//   }

//   function showAllFaqs() {
//     $('.faq_item').each(function () {
//       const $item = $(this);
//       resetItem($item);
//       $item.css('display', '');
//       closeFaq($item);
//     });

//     $('.faq_col').css('display', '');
//     $('.is-no-search-results').hide();
//   }

//   function runFaqSearch() {
//     const term = $.trim($('#Search').val());
//     const cleanTerm = term.toLowerCase();

//     if (!cleanTerm) {
//       showAllFaqs();
//       return;
//     }

//     $('.faq_item').each(function () {
//       const $item = $(this);
//       resetItem($item);

//       const $question = $item.find('.faq_question-text').first();
//       const $answer = $item.find('.faq_answer').first();

//       const questionText = $question.text().toLowerCase();
//       const answerText = $answer.text().toLowerCase();

//       const questionMatch = questionText.includes(cleanTerm);
//       const answerMatch = answerText.includes(cleanTerm);
//       const isMatch = questionMatch || answerMatch;

//       $item.css('display', isMatch ? '' : 'none');

//       if (isMatch) {
//         $question.html(highlightHtml($question.data('original-html'), term));
//         $answer.html(highlightHtml($answer.data('original-html'), term));

//         answerMatch ? openFaq($item) : closeFaq($item);
//       } else {
//         closeFaq($item);
//       }
//     });

//     $('.faq_col').each(function () {
//       $(this).css(
//         'display',
//         $(this).find('.faq_item').filter(function () {
//           return $(this).css('display') !== 'none';
//         }).length ? '' : 'none'
//       );
//     });

//     const hasResults = $('.faq_item').filter(function () {
//       return $(this).css('display') !== 'none';
//     }).length > 0;

//     $('.is-no-search-results').toggle(!hasResults);
//   }

//   $('#Search').on('input keyup change paste cut search', function () {
//     setTimeout(runFaqSearch, 0);
//   });

//   showAllFaqs();
// });
