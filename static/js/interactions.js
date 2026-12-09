/**
 * StudyShare - Fluid Interaction Engine
 * Implements Apple Design WWDC standards & Emil Kowalski interaction rules:
 * - Immediate pointer-down feedback
 * - 3D Card Tilt with Specular Glare
 * - Direct manipulation and spring decay
 * - Click ripple waves on buttons
 */

import { celebrateAt } from './particles.js';

export function init3DTiltCards() {
  const cards = document.querySelectorAll('.tilt-3d');
  if (!cards.length) return;

  // Respect reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  cards.forEach(card => {
    // Add specular glare element if absent
    if (!card.querySelector('.tilt-glare')) {
      const glare = document.createElement('div');
      glare.className = 'tilt-glare';
      card.appendChild(glare);
    }

    let isHovered = false;

    card.addEventListener('pointerenter', () => {
      isHovered = true;
    });

    card.addEventListener('pointermove', (e) => {
      if (!isHovered) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Subtle tilt max 8deg for academic composure
      const rotateX = ((y - centerY) / centerY) * -7.5;
      const rotateY = ((x - centerX) / centerX) * 7.5;

      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
      card.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
    });

    card.addEventListener('pointerleave', () => {
      isHovered = false;
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    });
  });
}

export function initMagneticButtons() {
  const magneticButtons = document.querySelectorAll('.btn-magnetic');
  if (!magneticButtons.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  magneticButtons.forEach(btn => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      btn.style.transform = `translate(${x * 0.22}px, ${y * 0.22}px)`;
    });

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = 'translate(0px, 0px)';
    });
  });
}

export function initRipples() {
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-effect';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    const diameter = Math.max(rect.width, rect.height);
    ripple.style.width = `${diameter}px`;
    ripple.style.height = `${diameter}px`;
    ripple.style.marginLeft = `-${diameter / 2}px`;
    ripple.style.marginTop = `-${diameter / 2}px`;

    btn.appendChild(ripple);

    setTimeout(() => {
      ripple.remove();
    }, 450);
  });
}

export function initDownloadCelebration() {
  document.addEventListener('click', (e) => {
    const downloadBtn = e.target.closest('a[href*="/materials/download/"]');
    if (downloadBtn) {
      const rect = downloadBtn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      celebrateAt(x, y);
    }
  });
}

export function initUploadDropzone() {
  const dropzone = document.getElementById('upload-dropzone');
  const fileInput = document.getElementById('file-input');
  const fileSelectedNotice = document.getElementById('file-selected-notice');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      const file = fileInput.files[0];
      if (fileSelectedNotice) {
        fileSelectedNotice.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        fileSelectedNotice.style.display = 'block';
      }
    }
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('is-dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files.length > 0) {
      fileInput.files = dt.files;
      const file = dt.files[0];
      if (fileSelectedNotice) {
        fileSelectedNotice.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        fileSelectedNotice.style.display = 'block';
      }
    }
  });
}
