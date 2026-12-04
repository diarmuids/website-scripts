// Last updated: 2026-12-04 11:45:39

// Structured data (JSON-LD) now lives in the page HTML via Webflow page settings,
// so crawlers see it without JavaScript. This file only handles gallery behaviour.

(() => {
  'use strict';

  function cleanText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function removeLoadingIndicator(wrapper) {
    const loadingIndicator = wrapper.querySelector('.work_loading');
    if (loadingIndicator) loadingIndicator.style.display = 'none';
  }

  function clearGalleryLoaders() {
    document.querySelectorAll('.work_wrapper').forEach(function (wrapper) {
      const image = wrapper.querySelector('.work_image');
      if (!image) return;

      if (image.complete) {
        removeLoadingIndicator(wrapper);
        return;
      }

      image.addEventListener('load', function () { removeLoadingIndicator(wrapper); }, { once: true });
      image.addEventListener('error', function () { removeLoadingIndicator(wrapper); }, { once: true });
      window.setTimeout(function () { removeLoadingIndicator(wrapper); }, 5000);
    });

    document.querySelectorAll('.showreel_wrapper').forEach(function (wrapper) {
      const video = wrapper.querySelector('video');
      if (!video) return;

      if (video.readyState > HTMLMediaElement.HAVE_NOTHING) {
        removeLoadingIndicator(wrapper);
        return;
      }

      video.addEventListener('loadeddata', function () { removeLoadingIndicator(wrapper); }, { once: true });
      video.addEventListener('error', function () { removeLoadingIndicator(wrapper); }, { once: true });
      window.setTimeout(function () { removeLoadingIndicator(wrapper); }, 5000);
    });
  }

  // Autoplaying background videos play only while on screen, so off-screen
  // videos stop using bandwidth and CPU.
  function playVideosOnlyInView() {
    if (!('IntersectionObserver' in window)) return;
    const videos = Array.from(document.querySelectorAll('video[autoplay]'));
    if (!videos.length) return;

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        const video = entry.target;
        if (entry.isIntersecting) {
          const playing = video.play();
          if (playing && playing.catch) playing.catch(function () {});
        } else {
          video.pause();
        }
      });
    }, { rootMargin: '200px 0px' });

    videos.forEach(function (video) { observer.observe(video); });
  }

  function combineWorkGalleryItems() {
    const placeholderList = document.querySelector('.section_content-waterfall .work_list.is-one-list');
    const projectList = document.querySelector('.section_content-waterfall .work_list-wrapper:not(.is-multiple-list) > .work_list');
    const targetList = projectList || placeholderList;
    const randomSetting = document.querySelector('.work_random, .work-random, [data-work-random]');
    const placeholderItems = Array.from(placeholderList?.children || []).filter(function (item) {
      return item.classList.contains('work_item');
    });
    const legacyRandomisationRan = Boolean(
      placeholderList && !placeholderList.querySelector('.work_random, .work-random, [data-work-random]')
    );
    const shouldRandomise = document.documentElement.dataset.itchyfeetRandomise === 'true'
      || /random/i.test(cleanText(randomSetting?.textContent))
      || legacyRandomisationRan;
    if (!targetList) return;

    if (placeholderList && projectList && placeholderList !== projectList) {
      placeholderItems.forEach(function (item) {
        projectList.append(item);
      });
      placeholderList.remove();
    }

    const items = Array.from(targetList.children).filter(function (item) {
      return item.classList.contains('work_item');
    });

    if (shouldRandomise && items.length > 1) {
      for (let index = items.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        const item = items[index];
        items[index] = items[randomIndex];
        items[randomIndex] = item;
      }
      items.forEach(function (item) { targetList.append(item); });
    }

    if (window.jQuery?.fn?.masonry) {
      window.jQuery(targetList).masonry('reloadItems').masonry('layout');
    }
  }

  function initialisePageEnhancements() {
    clearGalleryLoaders();
    playVideosOnlyInView();
    const randomSetting = document.querySelector('.work_random, .work-random, [data-work-random]');
    document.documentElement.dataset.itchyfeetRandomise = String(/random/i.test(cleanText(randomSetting?.textContent)));
    window.setTimeout(combineWorkGalleryItems, 50);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialisePageEnhancements, { once: true });
  } else {
    initialisePageEnhancements();
  }
})();
