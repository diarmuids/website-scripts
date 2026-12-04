// Last updated: 2026-12-04 11:31:00

// ALTERNATE SERVICE LINKS
function addAlternatingServiceLinkClasses() {
  document.querySelectorAll('.service-list_link').forEach(function (link, index) {
    if (index % 2 === 1) link.classList.add('is-alt');
  });
}

// PRICING PAGE STICKY NAVIGATION
function initMindwavePricingNavigation() {
  if (location.pathname.replace(/\/+$/, '') !== '/pricing') return;

  const pricingNavSection = document.querySelector('.section_pricing-nav');
  const pricingNav = pricingNavSection?.querySelector('.pricing_nav');
  const header = document.querySelector('.nav_component');
  const finalPricingSection = document.querySelector('#faq');

  if (!pricingNavSection || !pricingNav || !finalPricingSection) return;

  const googleAdsSection = document.querySelector(
    '.section_pricing-google, .section_pricing-ads'
  );

  // Ad blockers hide elements with ad-like ids such as "google-ads" (EasyList
  // rule ###google-ads), so this section always uses "google-search".
  if (
    googleAdsSection &&
    (!googleAdsSection.id || googleAdsSection.id === 'google-ads')
  ) {
    googleAdsSection.id = 'google-search';
  }

  pricingNav.querySelectorAll('a[href="#google-ads"]').forEach(function (link) {
    link.setAttribute('href', '#google-search');
  });

  if (!document.getElementById('mindwave-pricing-navigation-styles')) {
    const style = document.createElement('style');

    style.id = 'mindwave-pricing-navigation-styles';
    style.textContent = `
      .section_pricing-nav {
        position: sticky;
        top: var(--mindwave-header-height, 0px);
        z-index: 20;
        opacity: 1;
        transform: translateY(0);
        transition: opacity 180ms ease, transform 180ms ease;
      }

      .section_pricing-nav.is-past-pricing {
        opacity: 0;
        transform: translateY(-0.5rem);
        pointer-events: none;
      }

      .section_pricing-nav .pricing_nav {
        width: 100%;
        max-width: 100%;
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        overflow-y: hidden;
        overscroll-behavior-x: contain;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }

      .section_pricing-nav .pricing_nav::-webkit-scrollbar {
        display: none;
      }

      .section_pricing-nav .pricing_nav-link {
        white-space: nowrap;
      }

      #google-search,
      #klaviyo,
      #both-channels,
      #calculator,
      #why-both-together,
      #other-services,
      #onboarding,
      #faq {
        scroll-margin-top: calc(
          var(--mindwave-header-height, 0px) +
          var(--mindwave-pricing-nav-height, 0px) +
          12px
        );
      }

      @media (prefers-reduced-motion: reduce) {
        .section_pricing-nav {
          transition: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  const pricingNavItems = Array.from(
    pricingNav.querySelectorAll('.pricing_nav-link[href^="#"]')
  )
    .map(function (link) {
      return { link: link, section: document.querySelector(link.hash) };
    })
    .filter(function (item) {
      return item.section;
    });
  let activePricingNavLink = null;
  let frameId = 0;

  // Scrolls only the nav strip (never the page) so the current link sits in
  // the middle, with the previous and next sections visible either side.
  function centerPricingNavLink(link) {
    const maxScroll = pricingNav.scrollWidth - pricingNav.clientWidth;

    if (maxScroll <= 0) return;

    const navRect = pricingNav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const offset =
      linkRect.left + linkRect.width / 2 - (navRect.left + navRect.width / 2);
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    pricingNav.scrollTo({
      left: Math.min(maxScroll, Math.max(0, pricingNav.scrollLeft + offset)),
      behavior: reduceMotion ? 'auto' : 'smooth'
    });
  }

  function updateActivePricingNavLink(activationLine) {
    let currentLink = null;
    let currentTop = -Infinity;

    // Use page position rather than nav order, so the highlight stays correct
    // even if sections are reordered in Webflow.
    pricingNavItems.forEach(function (item) {
      const sectionTop = item.section.getBoundingClientRect().top;

      if (sectionTop <= activationLine && sectionTop > currentTop) {
        currentTop = sectionTop;
        currentLink = item.link;
      }
    });

    if (currentLink === activePricingNavLink) return;

    if (activePricingNavLink) {
      activePricingNavLink.classList.remove('is-active');
      activePricingNavLink.removeAttribute('aria-current');
    }

    activePricingNavLink = currentLink;

    if (!currentLink) return;

    currentLink.classList.add('is-active');
    currentLink.setAttribute('aria-current', 'location');
    centerPricingNavLink(currentLink);
  }

  function getPricingHeaderHeight() {
    if (!header) return 0;

    return window.matchMedia('(min-width: 992px)').matches
      ? 60
      : Math.ceil(header.getBoundingClientRect().height);
  }

  function updatePricingNavigation() {
    frameId = 0;

    const headerHeight = getPricingHeaderHeight();
    const pricingNavHeight = Math.ceil(
      pricingNavSection.getBoundingClientRect().height
    );
    const stickyTop = headerHeight;
    const finalPricingBottom =
      finalPricingSection.getBoundingClientRect().bottom + window.scrollY;
    const shouldHide =
      window.scrollY + stickyTop + pricingNavHeight >= finalPricingBottom;

    document.documentElement.style.setProperty(
      '--mindwave-header-height',
      headerHeight + 'px'
    );
    document.documentElement.style.setProperty(
      '--mindwave-pricing-nav-height',
      pricingNavHeight + 'px'
    );
    pricingNavSection.classList.toggle('is-past-pricing', shouldHide);
    updateActivePricingNavLink(stickyTop + pricingNavHeight + 24);
  }

  function queuePricingNavigationUpdate() {
    if (frameId) return;
    frameId = window.requestAnimationFrame(updatePricingNavigation);
  }

  window.addEventListener('scroll', queuePricingNavigationUpdate, {
    passive: true
  });
  window.addEventListener('resize', queuePricingNavigationUpdate, {
    passive: true
  });

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(queuePricingNavigationUpdate);

    if (header) resizeObserver.observe(header);
    resizeObserver.observe(pricingNavSection);
  }

  pricingNav.addEventListener('click', function (event) {
    const link = event.target.closest('a[href*="#"]');
    const target = link ? document.querySelector(link.hash) : null;

    if (!target) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const headerHeight = getPricingHeaderHeight();
    const pricingNavHeight = Math.ceil(
      pricingNavSection.getBoundingClientRect().height
    );
    const targetTop =
      target.getBoundingClientRect().top +
      window.scrollY -
      headerHeight -
      pricingNavHeight -
      12;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.history.pushState(null, '', link.hash);
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: reduceMotion ? 'auto' : 'smooth'
    });
  }, true);

  updatePricingNavigation();
}

// PRICING CALCULATOR
const MINDWAVE_PRICING_CONFIG = {
  MIN_SPEND: 3000,
  COMBINED_DISCOUNT: 750,
  // Google Ads tiers — exact, from the deck. A tier applies from its min up to the next tier's min.
  GOOGLE_TIERS: [
    { min: 3000, fee: 1000 },
    { min: 7000, fee: 1750 },
    { min: 20000, fee: 2750 },
    { min: 35000, fee: 3250 },
    { min: 50000, fee: 4000, from: true }
  ],
  // Klaviyo bands — confirmed by Mindwave. A band applies from its min up to the next band's min.
  KLAVIYO_BANDS: [
    { min: 0, fee: 1000 }, // Under 25k
    { min: 25000, fee: 1250 }, // 25k–50k
    { min: 50000, fee: 1500 }, // 50k–100k
    { min: 100000, fee: 2250 }, // 100k–150k
    { min: 150000, fee: 3000, from: true } // 150k+
  ]
};

function getMindwavePricingBand(bands, value) {
  let match = null;

  bands.forEach(function (band) {
    if (value >= band.min) match = band;
  });

  return match;
}

function formatMindwaveEuro(amount) {
  return '€' + Math.round(amount).toLocaleString('en-IE');
}

function formatMindwavePricingFee(band) {
  return (band.from ? 'From ' : '') + formatMindwaveEuro(band.fee);
}

function formatMindwaveProfiles(value) {
  return Math.round(value / 1000) + 'k';
}

function initMindwavePricingCalculator() {
  const calculators = document.querySelectorAll('[data-pricing-calculator]');

  if (!calculators.length) return;

  // Range track and thumb pseudo-elements cannot be styled with native Webflow
  // controls, so the slider styling is injected here alongside its behaviour.
  if (!document.getElementById('mindwave-pricing-calculator-styles')) {
    const style = document.createElement('style');

    style.id = 'mindwave-pricing-calculator-styles';
    style.textContent = `
      [data-pricing-calculator] .pricing_range {
        -webkit-appearance: none;
        appearance: none;
        height: 1.5rem;
        background: transparent;
        cursor: pointer;
      }

      [data-pricing-calculator] .pricing_range::-webkit-slider-runnable-track {
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(90deg, #6e85ff 0%, #cb94ff var(--pricing-range-progress, 50%), #e6e6ee var(--pricing-range-progress, 50%), #e6e6ee 100%);
      }

      [data-pricing-calculator] .pricing_range::-moz-range-track {
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(90deg, #6e85ff 0%, #cb94ff var(--pricing-range-progress, 50%), #e6e6ee var(--pricing-range-progress, 50%), #e6e6ee 100%);
      }

      [data-pricing-calculator] .pricing_range::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 22px;
        height: 22px;
        margin-top: -7px;
        border: 3px solid #fff;
        border-radius: 50%;
        background: #6e85ff;
        box-shadow: 0 2px 8px rgba(110, 133, 255, 0.45);
      }

      [data-pricing-calculator] .pricing_range::-moz-range-thumb {
        width: 22px;
        height: 22px;
        border: 3px solid #fff;
        border-radius: 50%;
        background: #6e85ff;
        box-shadow: 0 2px 8px rgba(110, 133, 255, 0.45);
      }

      [data-pricing-calculator] .pricing_range:focus-visible {
        outline: 2px solid #6e85ff;
        outline-offset: 4px;
        border-radius: 999px;
      }
    `;
    document.head.appendChild(style);
  }

  calculators.forEach(function (calculator) {
    const config = MINDWAVE_PRICING_CONFIG;
    const googleToggle = calculator.querySelector('[data-pricing-toggle="google"]');
    const klaviyoToggle = calculator.querySelector('[data-pricing-toggle="klaviyo"]');
    const spendInput = calculator.querySelector('[data-pricing-input="google-spend"]');
    const profilesInput = calculator.querySelector(
      '[data-pricing-input="klaviyo-profiles"]'
    );

    function setText(selector, text) {
      calculator.querySelectorAll(selector).forEach(function (element) {
        element.textContent = text;
      });
    }

    function setVisible(selector, isVisible, display) {
      calculator.querySelectorAll(selector).forEach(function (element) {
        element.style.display = isVisible ? display || '' : 'none';
      });
    }

    function updateRangeProgress(input) {
      const min = Number(input.min) || 0;
      const max = Number(input.max) || 100;
      const progress =
        max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;

      input.style.setProperty('--pricing-range-progress', progress + '%');
    }

    function updatePricingCalculator() {
      const hasGoogle = Boolean(spendInput) && (!googleToggle || googleToggle.checked);
      const hasKlaviyo =
        Boolean(profilesInput) && (!klaviyoToggle || klaviyoToggle.checked);
      const spend = spendInput ? Number(spendInput.value) : 0;
      const profiles = profilesInput ? Number(profilesInput.value) : 0;
      const spendLabel =
        formatMindwaveEuro(spend) +
        (spendInput && spend >= Number(spendInput.max) ? '+' : '');
      const profilesLabel =
        formatMindwaveProfiles(profiles) +
        (profilesInput && profiles >= Number(profilesInput.max) ? '+' : '');
      const isBelowMinSpend = hasGoogle && spend < config.MIN_SPEND;
      const googleBand =
        hasGoogle && !isBelowMinSpend
          ? getMindwavePricingBand(config.GOOGLE_TIERS, spend)
          : null;
      const klaviyoBand = hasKlaviyo
        ? getMindwavePricingBand(config.KLAVIYO_BANDS, profiles)
        : null;
      const hasDiscount = hasGoogle && hasKlaviyo && !isBelowMinSpend;

      if (spendInput) {
        spendInput.setAttribute('aria-valuetext', spendLabel + ' per month');
        updateRangeProgress(spendInput);
      }

      if (profilesInput) {
        profilesInput.setAttribute('aria-valuetext', profilesLabel + ' profiles');
        updateRangeProgress(profilesInput);
      }

      setText('[data-pricing-output="google-spend"]', spendLabel);
      setText('[data-pricing-output="klaviyo-profiles"]', profilesLabel);

      setVisible('[data-pricing-field="google"]', hasGoogle);
      setVisible('[data-pricing-field="klaviyo"]', hasKlaviyo);
      setVisible('[data-pricing-row="google"]', hasGoogle);
      setVisible('[data-pricing-row="klaviyo"]', hasKlaviyo);
      setVisible('[data-pricing-row="discount"]', hasDiscount);
      setVisible('[data-pricing-klaviyo-only]', hasKlaviyo);
      setVisible('[data-pricing-discount-note]', hasDiscount);
      setVisible('[data-pricing-notice="min-spend"]', isBelowMinSpend, 'inline-flex');
      setVisible('[data-pricing-output="google-fee"]', !isBelowMinSpend);

      if (googleBand) {
        setText('[data-pricing-output="google-fee"]', formatMindwavePricingFee(googleBand));
      }

      if (klaviyoBand) {
        setText('[data-pricing-output="klaviyo-fee"]', formatMindwavePricingFee(klaviyoBand));
      }

      setText(
        '[data-pricing-output="discount"]',
        '−' + formatMindwaveEuro(config.COMBINED_DISCOUNT)
      );

      let total = 'Pick a channel';

      if (isBelowMinSpend) {
        total = 'Let’s talk';
      } else if (hasGoogle || hasKlaviyo) {
        const bands = [googleBand, klaviyoBand].filter(Boolean);
        const sum =
          bands.reduce(function (runningTotal, band) {
            return runningTotal + band.fee;
          }, 0) - (hasDiscount ? config.COMBINED_DISCOUNT : 0);
        const isFrom = bands.some(function (band) {
          return band.from;
        });

        total = (isFrom ? 'From ' : '') + formatMindwaveEuro(sum);
      }

      setText('[data-pricing-output="total"]', total);
    }

    calculator.querySelectorAll('[data-pricing-output="total"]').forEach(function (output) {
      if (!output.hasAttribute('aria-live')) output.setAttribute('aria-live', 'polite');
    });

    [googleToggle, klaviyoToggle, spendInput, profilesInput].forEach(function (input) {
      if (!input) return;

      input.addEventListener('input', updatePricingCalculator);
      input.addEventListener('change', updatePricingCalculator);
    });

    updatePricingCalculator();
  });
}

// FAQ KEYBOARD ACCESS
// The FAQ questions are divs driven by a Webflow interaction on click. This
// makes each one focusable, announces it as a button with its open state, and
// lets Enter / Space trigger the same click the interaction listens for.
function initMindwaveFaqKeyboard() {
  document.querySelectorAll('.faq_question').forEach(function (question) {
    if (question.dataset.faqKeyboard) return;

    question.dataset.faqKeyboard = 'true';
    question.setAttribute('role', 'button');
    question.setAttribute('tabindex', '0');
    question.setAttribute('aria-expanded', 'false');

    question.addEventListener('click', function () {
      question.setAttribute(
        'aria-expanded',
        question.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'
      );
    });

    question.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;

      event.preventDefault();
      question.click();
    });
  });
}

// GENTLE PULSE
// Add data-pulse to any element in Webflow to give it a slow, soft pulse.
// Uses the Web Animations API so no custom CSS keyframes are needed.
function initMindwavePulse() {
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (reduceMotion || !('animate' in Element.prototype)) return;

  document.querySelectorAll('[data-pulse]').forEach(function (element) {
    element.animate(
      [
        {
          offset: 0,
          transform: 'scale(1)',
          boxShadow: '0 0 0 0 rgba(110, 133, 255, 0.45)'
        },
        { offset: 0.5, transform: 'scale(1.08)' },
        {
          offset: 1,
          transform: 'scale(1)',
          boxShadow: '0 0 0 0.5rem rgba(110, 133, 255, 0)'
        }
      ],
      { duration: 2400, easing: 'ease-out', iterations: Infinity }
    );
  });
}

// MOTIVATION TABS (Who We Are page)
// Slides one gradient highlight behind the active tab and lifts each newly
// opened tab's text into place. Webflow's native tabs can only fade, and a
// moving highlight needs positions measured at runtime, so this is done here.
// The page's static gradient on .w--current stays as the no-JS fallback.
function initMindwaveMotivationTabs() {
  const tabs = document.querySelector('.mission-tabs_component');
  const menu = tabs?.querySelector('.mission-tabs_menu');
  const links = menu
    ? Array.from(menu.querySelectorAll('.mission-tabs_tab-link'))
    : [];

  if (!links.length) return;

  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const glideEasing = 'cubic-bezier(0.22, 1, 0.36, 1)';

  if (!document.getElementById('mindwave-motivation-tabs-styles')) {
    const style = document.createElement('style');

    style.id = 'mindwave-motivation-tabs-styles';
    style.textContent = `
      .mission-tabs_menu.is-gliding {
        position: relative;
      }

      .mission-tabs_menu.is-gliding .mission-tabs_tab-link {
        position: relative;
        z-index: 1;
        background-color: transparent;
        background-image: none;
      }

      .mission-tabs_menu.is-gliding .mission-tabs_tab-link.w--current {
        border-color: transparent;
        color: #ffffff;
      }

      .mission-tabs_menu.is-gliding .mission-tabs_tab-link:not(.w--current):hover {
        background-color: var(--brand--black);
        color: #ffffff;
      }

      .mission-tabs_indicator {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 0;
        border-radius: 6.25rem;
        background-image: linear-gradient(90deg, #cb94ff 0%, #6e85ff 50%, #73d5ff 100%);
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);
  }

  const indicator = document.createElement('div');

  indicator.className = 'mission-tabs_indicator';
  indicator.setAttribute('aria-hidden', 'true');
  menu.prepend(indicator);
  menu.classList.add('is-gliding');

  function moveIndicator(animate) {
    const active =
      menu.querySelector('.mission-tabs_tab-link.w--current') || links[0];
    const glide = `500ms ${glideEasing}`;

    indicator.style.transition =
      animate && !reduceMotion
        ? `transform ${glide}, width ${glide}, height ${glide}`
        : 'none';
    indicator.style.width = active.offsetWidth + 'px';
    indicator.style.height = active.offsetHeight + 'px';
    indicator.style.transform =
      'translate(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px)';
  }

  moveIndicator(false);
  window.addEventListener('resize', function () {
    moveIndicator(false);
  });
  if (document.fonts) {
    document.fonts.ready.then(function () {
      moveIndicator(false);
    });
  }

  // Webflow moves .w--current between links when a tab is chosen.
  const linkObserver = new MutationObserver(function () {
    moveIndicator(true);
  });

  links.forEach(function (link) {
    linkObserver.observe(link, { attributes: true, attributeFilter: ['class'] });
  });

  if (reduceMotion || !('animate' in Element.prototype)) return;

  // Lift the text of whichever pane has just become active.
  const paneObserver = new MutationObserver(function (records) {
    records.forEach(function (record) {
      const pane = record.target;
      const wasActive = (record.oldValue || '').includes('w--tab-active');

      if (wasActive || !pane.classList.contains('w--tab-active')) return;

      pane.querySelector('.mission-tabs_content')?.animate(
        [
          { opacity: 0, transform: 'translateY(1.5rem)', filter: 'blur(6px)' },
          { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }
        ],
        { duration: 700, easing: glideEasing }
      );
    });
  });

  tabs.querySelectorAll('.mission-tabs_pane').forEach(function (pane) {
    paneObserver.observe(pane, {
      attributes: true,
      attributeFilter: ['class'],
      attributeOldValue: true
    });
  });
}

// SERVICE PAGES: WHY-SECTION IMAGE FADE
// Fades the sticky "why" image in once as it scrolls into view. This replaces
// the old Webflow scroll interactions on the text blocks, which faded the image
// back out as each block left the screen. The Webflow MCP can't create
// Interactions, so the fade is done here. Without JavaScript, or with reduced
// motion, the image simply shows.
function initMindwaveServiceWhyFade() {
  const images = document.querySelectorAll('.section_service-why .service-why_image');

  if (!images.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;

        entry.target.style.opacity = '';
        entry.target.style.transform = '';
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.2 }
  );

  images.forEach(function (image) {
    image.style.opacity = '0';
    image.style.transform = 'translateY(1.5rem)';
    image.style.transition = `opacity 800ms ease, transform 800ms ${easing}`;
    observer.observe(image);
  });
}

// MINDWAVE FOR GOOD FORM: PLAUSIBLE GOAL
// Counts a charity application when the form on the hub or a For Good page is
// submitted. The site footer code does the same for Message Us and Job
// Application. The goal "For Good Application" must exist in Plausible.
// It listens in the capture phase because the form's own submit handler (Good
// Page Code) calls stopImmediatePropagation, so the event never bubbles up.
function initMindwaveForGoodGoal() {
  document.addEventListener(
    'submit',
    function (event) {
      const form = event.target;

      // The form carries data-good-form (set in Webflow); its ID is
      // wf-form-Mindwave-for-Good (it was mindwave-for-good-form until 2026-11-10).
      if (!form || !form.matches || !form.matches('form[data-good-form]')) return;
      if (typeof window.plausible === 'function') window.plausible('For Good Application');
    },
    true
  );
}

function initMindwavePage() {
  initMindwaveForGoodGoal();
  addAlternatingServiceLinkClasses();
  initMindwavePricingNavigation();
  initMindwavePricingCalculator();
  initMindwaveFaqKeyboard();
  initMindwavePulse();
  initMindwaveMotivationTabs();
  initMindwaveServiceWhyFade();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMindwavePage);
} else {
  initMindwavePage();
}

// // INSERT TABLE SCROLL WRAPPER
// $('.table_component').each(function () {
//   const scrollElement = $('.global_table-scroll').first().clone();
//   $(this).after(scrollElement);
// });

// // SET ALL PROCESS BLOCKS TO SAME HEIGHT
// let tallest = 0;
// $('.process_content-item').each(function () {
//   const height = $(this).outerHeight(); // includes padding and border
//   if (height > tallest) {
//     tallest = height;
//   }
// });
// $('.process_content-item').each(function () {
//   $(this).outerHeight(tallest); // this sets the total height correctly
// });

// // PAGE LOAD ANIMATION
// $(document).ready(function () {
//   const hasVisited = localStorage.getItem('hasVisited');
//   const expiry = localStorage.getItem('hasVisitedExpiry');
//   const now = Date.now();

//   if (!hasVisited || now > parseInt(expiry)) {
//     localStorage.setItem('hasVisited', 'true');
//     localStorage.setItem('hasVisitedExpiry', now + 2 * 24 * 60 * 60 * 1000); // 30 minutes

//     $(".global_animation").css("display", "flex");
//     const fullText = "Mindwave";
//     const $target = $(".global_animation-text");
//     $target.empty();
//     const tl = gsap.timeline({ repeat: 0 });
//     tl.to({}, { duration: 0.3 }); // Wait 300ms before starting
//     fullText.split("").forEach((char, i) => {
//       tl.call(() => {
//         const $span = $("<span>").text(char);
//         if (i >= 4) {
//           if (i === 4) {
//             const $wrapper = $("<span>").addClass("text-color-gradient");
//             $target.append($wrapper);
//             $wrapper.append($span);
//           } else {
//             $target.find(".text-color-gradient").append($span);
//           }
//         } else {
//           $target.append($span);
//         }
//       }, null, "+=0.13");
//     });
//     tl.to({}, { duration: 0.2 })
//       .to(".global_animation-text-wrapper", { opacity: 0, duration: 0.3 })
//       .to(".global_animation-door", { width: "0%", duration: 1 })
//       .set(".global_animation", { display: "none" });
//   } else {
//     $(".global_animation").css("display", "none");
//   }
// });

// NAV WAVE ANIMATION
// $(".nav_link.is-test, .nav_logo-text").each(function () {
//   const text = $(this).text();
//   const wrapped = text
//     .split("")
//     .map((char) => (char === " " ? `<span>&nbsp;</span>` : `<span>${char}</span>`))
//     .join("");
//   $(this).html(wrapped);
// });

// $(".nav_link.is-test, .nav_logo-text").on("mouseenter", function () {
//   gsap.to($(this).find("span"), {
//     y: -12,
//     stagger: {
//       each: 0.04,
//       from: "start",
//       yoyo: true,
//       repeat: 1,
//     },
//     ease: "power2.out",
//     duration: 0.2,
//   });
// });
