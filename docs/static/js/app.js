/**
 * StudyShare - Primary Application Orchestrator
 */

import { initParticles } from './particles.js';
import { 
  init3DTiltCards, 
  initMagneticButtons, 
  initRipples, 
  initDownloadCelebration,
  initUploadDropzone 
} from './interactions.js';
import { initSearch } from './search.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Hardware Accelerated Particle Canvas
  initParticles('particles-canvas');

  // 2. Interaction Engines
  init3DTiltCards();
  initMagneticButtons();
  initRipples();
  initDownloadCelebration();
  initUploadDropzone();
  initSearch();

  // 3. Staggered Orchestrated Entrances
  const animatedElements = document.querySelectorAll('.animate-in');
  animatedElements.forEach((el, index) => {
    const delay = index * 40; // 40ms stagger
    el.style.setProperty('--delay', `${delay}ms`);
  });

  // 4. User Menu Popover Handling (Anchored spatial origin)
  const userMenuBtn = document.getElementById('user-menu-trigger');
  const userMenuPopover = document.getElementById('user-menu-popover');

  if (userMenuBtn && userMenuPopover) {
    userMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = userMenuPopover.classList.toggle('is-open');
      userMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.addEventListener('click', (e) => {
      if (!userMenuBtn.contains(e.target) && !userMenuPopover.contains(e.target)) {
        userMenuPopover.classList.remove('is-open');
        userMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 5. Mobile Navigation Sheet Drawer
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileOverlay = document.getElementById('mobile-drawer-overlay');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');

  function openDrawer() {
    if (mobileOverlay) mobileOverlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (mobileOverlay) mobileOverlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', openDrawer);
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
  if (mobileOverlay) {
    mobileOverlay.addEventListener('click', (e) => {
      if (e.target === mobileOverlay) closeDrawer();
    });
  }

  // 6. Toast Notification Dismissal System
  const toasts = document.querySelectorAll('.toast');
  toasts.forEach(toast => {
    const dismissBtn = toast.querySelector('.toast-dismiss');
    const autoDismissMs = parseInt(toast.dataset.autoDismiss || '4000', 10);

    const timer = setTimeout(() => {
      dismissToast(toast);
    }, autoDismissMs);

    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        clearTimeout(timer);
        dismissToast(toast);
      });
    }
  });

  function dismissToast(toastEl) {
    toastEl.classList.remove('is-visible');
    setTimeout(() => {
      toastEl.remove();
    }, 320);
  }
});
