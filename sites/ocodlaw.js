// Last updated: 2026-12-04 10:56:35

// OCOD Law site script. Loaded from the site head by the Studio loader
// (dev.wsitefiles.com on *.webflow.io only; wsitefiles.com everywhere else), so it can run before
// the page body exists: everything that touches the DOM waits for it.

(function () {
  // Run once, even if the page includes the script twice.
  if (window.ocodlawLoaded) return;
  window.ocodlawLoaded = true;

  // -------------------------------------------------------
  // LOCATION PAGE FAQS
  // -------------------------------------------------------

  // The service pages list their FAQs with a native CMS list and a Webflow
  // interaction. The location pages hold theirs in one rich text field (h3
  // question + answer paragraphs), so this rebuilds that rich text into the same
  // structure with the same Webflow classes (faq-item, faq-question,
  // faq-open-icon, faq-answer-outer, faq-answer). The look therefore comes from
  // the Designer's own FAQ styles, and a change there restyles both.
  //
  // Behaviour matches the "FAQ open" / "FAQ close" interactions: all closed to
  // start, the answer's height opens over 300ms and closes over 200ms, and the
  // upright bar of the plus turns flat while open. The click is handled here and
  // kept from Webflow's own .faq-item interaction, which would otherwise run on
  // top of it without the initial closed state.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FAQ_OPEN_MS = 300;
  const FAQ_CLOSE_MS = 200;

  function toggleFaq(item) {
    const outer = item.querySelector('.faq-answer-outer');
    const bar = item.querySelector('.faq-icon-vert');
    const question = item.querySelector('.faq-question');
    const opening = question.getAttribute('aria-expanded') !== 'true';
    const duration = reduceMotion ? 0 : opening ? FAQ_OPEN_MS : FAQ_CLOSE_MS;
    question.setAttribute('aria-expanded', String(opening));

    bar.style.transition = `transform ${duration}ms ease-in-out`;
    bar.style.transform = opening ? 'rotate(90deg)' : '';

    const from = outer.offsetHeight;
    outer.style.height = opening ? 'auto' : '0px';
    if (!duration || !outer.animate) return;
    const to = opening ? outer.scrollHeight : 0;
    outer.getAnimations().forEach((animation) => animation.cancel());
    outer.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing: 'ease-in-out' });
  }

  function initFaqs() {
    document.querySelectorAll('.page-faqs_rich-text').forEach((rt) => {
      const headings = [...rt.querySelectorAll(':scope > h3')];
      if (!headings.length) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'faq-wrapper fw-services';
      const list = document.createElement('div');
      list.className = 'faq-list';
      wrapper.appendChild(list);

      headings.forEach((heading, i) => {
        const item = document.createElement('div');
        item.className = 'faq-item';

        const question = document.createElement('div');
        question.className = 'faq-question';
        question.setAttribute('role', 'button');
        question.setAttribute('tabindex', '0');
        question.setAttribute('aria-expanded', 'false');
        question.setAttribute('aria-controls', `page-faq-${i + 1}`);

        // Everything up to the next question is this item's answer. Collected
        // before the heading moves, while it still has its siblings.
        const answerNodes = [];
        let node = heading.nextSibling;
        while (node && !(node.nodeType === 1 && node.tagName === 'H3')) {
          answerNodes.push(node);
          node = node.nextSibling;
        }

        // The heading stays an h3 for document structure but takes the
        // question's own text style, as the service page questions are plain text.
        heading.style.cssText = 'margin:0;font:inherit;color:inherit;';
        question.appendChild(heading);

        const icon = document.createElement('div');
        icon.className = 'faq-open-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = '<div class="faq-icon-hoz"></div><div class="faq-icon-vert"></div>';
        question.appendChild(icon);

        const outer = document.createElement('div');
        outer.className = 'faq-answer-outer';
        outer.id = `page-faq-${i + 1}`;
        outer.style.height = '0px';
        const answer = document.createElement('div');
        answer.className = 'faq-answer w-richtext';
        answerNodes.forEach((answerNode) => answer.appendChild(answerNode));
        outer.appendChild(answer);

        item.append(question, outer);
        list.appendChild(item);

        item.addEventListener('click', (event) => {
          event.stopPropagation();
          // A click on a link inside an answer follows the link instead.
          if (event.target.closest('a')) return;
          toggleFaq(item);
        });
        question.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          toggleFaq(item);
        });
      });

      rt.replaceChildren(wrapper);
    });
  }

  // Structured data (JSON-LD) is no longer built here. It lives in each page's
  // native Webflow schema settings (home, hub, service and location templates),
  // so crawlers that do not run JavaScript (GPTBot, ClaudeBot, PerplexityBot)
  // see it in the HTML. Location FAQs come from the faq-N-question/answer fields.

  // -------------------------------------------------------
  // APPOINTMENT POPUP
  // -------------------------------------------------------

  // The "Book Appointment" triggers are native Webflow links and divs that open
  // the popup through Webflow interactions. They act as buttons, not links, so
  // they get button semantics here: the role and popup hint for screen readers,
  // keyboard focus on the div ones, no jump to the top from href="#", and Space
  // (plus Enter on the divs) activating them as on a real button.
  const APPOINTMENT_TRIGGERS =
    '.nav-link.nl-cta, .top-nav-link.tnl-book, a[role="button"][href="#"], .service-cta-link[href="#"], [data-appointment="open"]';
  // Triggers that Webflow opens the popup for itself: the two class-based
  // interactions, and any element carrying its own (data-w-id).
  const OWN_INTERACTION = '.nav-link.nl-cta, .top-nav-link.tnl-book, [data-w-id]';

  function initAppointmentTriggers() {
    document.querySelectorAll(APPOINTMENT_TRIGGERS).forEach((el) => {
      el.setAttribute('role', 'button');
      el.setAttribute('aria-haspopup', 'dialog');
      if (el.tagName !== 'A' && !el.hasAttribute('tabindex')) el.tabIndex = 0;
    });
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[role="button"]');
    if (!trigger) return;
    if (trigger.matches('a[href="#"]')) event.preventDefault();
    // A trigger with no interaction of its own (the Contact page one, and the
    // one in the location page contact block) forwards its click to the nav
    // trigger.
    if (trigger.matches(APPOINTMENT_TRIGGERS) && !trigger.matches(OWN_INTERACTION)) {
      const navTrigger = document.querySelector('.nav-link.nl-cta');
      if (navTrigger) navTrigger.click();
    }
  });

  document.addEventListener('keydown', (event) => {
    const trigger = event.target.closest('[role="button"]');
    if (!trigger || !trigger.matches(APPOINTMENT_TRIGGERS)) return;
    const isLink = trigger.tagName === 'A';
    if (event.key === ' ' || (event.key === 'Enter' && !isLink)) {
      event.preventDefault();
      trigger.click();
    }
  });

  function init() {
    initFaqs();
    initAppointmentTriggers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
