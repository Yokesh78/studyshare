/**
 * StudyShare - Hardware-Accelerated Interactive Particle System
 * Tailored for modern GPUs (RTX 5050 Grade) with 60-120fps fluid simulation.
 * Includes interactive constellation physics, cursor gravity field, and celebration bursts.
 */

export function initParticles(canvasId = 'particles-canvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Respect reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let animationFrameId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Mouse interaction state
  const mouse = {
    x: -9999,
    y: -9999,
    radius: 140
  };

  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  }, { passive: true });

  // Academic palette for nodes: Oxford ink & Warm amber highlight
  const colors = [
    'rgba(27, 42, 74, 0.35)',   // Oxford Ink
    'rgba(42, 61, 102, 0.3)',   // Navy
    'rgba(232, 168, 56, 0.45)', // Amber Highlight
    'rgba(90, 98, 115, 0.25)'   // Graphite
  ];

  class Particle {
    constructor() {
      this.init();
    }

    init() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.baseX = this.x;
      this.baseY = this.y;
      this.vx = (Math.random() - 0.5) * 0.65;
      this.vy = (Math.random() - 0.5) * 0.65;
      this.radius = Math.random() * 2.2 + 1.2;
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.density = Math.random() * 25 + 10;
    }

    update() {
      // Natural ambient drift
      this.x += this.vx;
      this.y += this.vy;

      // Soft boundary bounce
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;

      // Mouse proximity interaction (Curved spring field)
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < mouse.radius) {
        const forceDirectionX = dx / distance;
        const forceDirectionY = dy / distance;
        const maxDistance = mouse.radius;
        const force = (maxDistance - distance) / maxDistance;
        const directionX = forceDirectionX * force * this.density * 0.45;
        const directionY = forceDirectionY * force * this.density * 0.45;

        this.x -= directionX;
        this.y -= directionY;
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
  }

  // Particle pool (adjusted for silky performance)
  const particleCount = Math.min(Math.floor((width * height) / 12000), 95);
  const particles = [];
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  // Dynamic connection lines
  function drawConnections() {
    const maxDistance = 115;
    for (let a = 0; a < particles.length; a++) {
      for (let b = a + 1; b < particles.length; b++) {
        const dx = particles[a].x - particles[b].x;
        const dy = particles[a].y - particles[b].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDistance) {
          const alpha = (1 - dist / maxDistance) * 0.16;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(27, 42, 74, ${alpha})`;
          ctx.lineWidth = 0.85;
          ctx.moveTo(particles[a].x, particles[a].y);
          ctx.lineTo(particles[b].x, particles[b].y);
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }

    drawConnections();
    animationFrameId = requestAnimationFrame(loop);
  }

  loop();
}

/**
 * Celebration Confetti Burst on download or approval
 */
export function celebrateAt(x, y) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const count = 35;
  const colors = ['#E8A838', '#1B2A4A', '#1E7E4E', '#2563EB'];

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'celebration-particle';

    const color = colors[Math.floor(Math.random() * colors.length)];
    const size = Math.random() * 8 + 4;
    particle.style.width = `${size}px`;
    particle.style.height = `${size * 0.6}px`;
    particle.style.backgroundColor = color;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;

    document.body.appendChild(particle);

    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 220 + 80;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity - 80; // Upward initial boost
    const rotation = Math.random() * 720 - 360;

    const startTime = performance.now();
    const duration = 1200;

    function animate(time) {
      const elapsed = time - startTime;
      const progress = elapsed / duration;

      if (progress < 1) {
        const currentX = vx * (elapsed / 1000);
        const currentY = vy * (elapsed / 1000) + 0.5 * 600 * Math.pow(elapsed / 1000, 2); // Gravity
        const currentRotation = rotation * progress;
        const currentOpacity = 1 - progress;

        particle.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${currentRotation}deg)`;
        particle.style.opacity = currentOpacity;

        requestAnimationFrame(animate);
      } else {
        particle.remove();
      }
    }

    requestAnimationFrame(animate);
  }
}
