document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    
    let particles = [];
    let mouse = { x: -1000, y: -1000 };
    
    // We use the parent element's dimensions, which is the hero section
    const parent = canvas.parentElement;

    // Background blobs for parallax
    const blobs = parent.querySelectorAll('.animate-blob');
    let blobOffsets = Array.from(blobs).map(() => ({ x: 0, y: 0 }));

    function resize() {
        // Use offsetWidth/offsetHeight of the parent
        canvas.width = parent.offsetWidth;
        canvas.height = parent.offsetHeight;
        initParticles();
    }

    class Particle {
        constructor() {
            this.baseX = Math.random() * canvas.width;
            this.baseY = Math.random() * canvas.height;
            this.x = this.baseX;
            this.y = this.baseY;
            this.size = Math.random() * 1.5 + 0.5; // 0.5 to 2 radius
            // Add some variation to how they float
            this.seed1 = Math.random() * 100;
            this.seed2 = Math.random() * 100;
            this.alpha = Math.random() * 0.4 + 0.1; // opacity 0.1 to 0.5
            
            // Randomly choose between indigo and purple
            const isIndigo = Math.random() > 0.5;
            this.color = isIndigo ? '99, 102, 241' : '168, 85, 247'; // indigo-500 or purple-500
        }

        update(time) {
            // Gentle floating using sine/cosine
            let targetX = this.baseX + Math.sin(time * 0.001 + this.seed1) * 30;
            let targetY = this.baseY + Math.cos(time * 0.0012 + this.seed2) * 30;

            if (mouse.x !== -1000 && mouse.y !== -1000) {
                // Distance from particle's current position to mouse
                let dx = mouse.x - this.x;
                let dy = mouse.y - this.y;
                let dist = Math.sqrt(dx * dx + dy * dy);

                // Gravitational force region
                const maxDist = 250;

                if (dist < maxDist) {
                    // Force increases as distance decreases
                    let force = (maxDist - dist) / maxDist;
                    
                    // Pull target directly toward mouse
                    targetX = targetX + (mouse.x - targetX) * force;
                    targetY = targetY + (mouse.y - targetY) * force;
                }
            }

            // Ease towards target for fluid motion
            this.x += (targetX - this.x) * 0.04;
            this.y += (targetY - this.y) * 0.04;
        }

        draw() {
            let currentAlpha = this.alpha;
            let currentSize = this.size;

            if (mouse.x !== -1000 && mouse.y !== -1000) {
                let dx = mouse.x - this.x;
                let dy = mouse.y - this.y;
                let dist = Math.sqrt(dx * dx + dy * dy);
                
                // Glow radius
                const glowDist = 150;
                if (dist < glowDist) {
                    const intensity = 1 - (dist / glowDist);
                    // Increase opacity (up to 0.8 max)
                    currentAlpha = Math.min(this.alpha + (0.5 * intensity), 0.8);
                    // Slightly increase size for the glow
                    currentSize = this.size + (1 * intensity);
                }
            }

            ctx.fillStyle = `rgba(${this.color}, ${currentAlpha})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function initParticles() {
        particles = [];
        // Use 200 particles for smooth performance and dense network
        const numParticles = 200;
        for (let i = 0; i < numParticles; i++) {
            particles.push(new Particle());
        }
    }

    function drawLines() {
        for (let i = 0; i < particles.length; i++) {
            const p1 = particles[i];
            
            // Connect to mouse
            if (mouse.x !== -1000 && mouse.y !== -1000) {
                const dxMouse = mouse.x - p1.x;
                const dyMouse = mouse.y - p1.y;
                const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
                if (distMouse < 150) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(${p1.color}, ${0.2 * (1 - distMouse / 150)})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
            }

            for (let j = i + 1; j < particles.length; j++) {
                const p2 = particles[j];
                const dx = p1.x - p2.x;
                const dy = p1.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 100) {
                    ctx.beginPath();
                    // Average opacity based on distance
                    const opacity = 0.15 * (1 - dist / 100);
                    // Use gradient for line color between particles
                    const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
                    grad.addColorStop(0, `rgba(${p1.color}, ${opacity})`);
                    grad.addColorStop(1, `rgba(${p2.color}, ${opacity})`);
                    
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.stroke();
                }
            }
        }
    }

    function updateParallax() {
        if (mouse.x !== -1000 && mouse.y !== -1000) {
            blobs.forEach((blob, index) => {
                // Calculate target offset based on mouse position relative to center
                const centerX = parent.offsetWidth / 2;
                const centerY = parent.offsetHeight / 2;
                
                // Different blobs move at different speeds and directions
                const factor = index === 0 ? -0.05 : 0.08;
                const targetX = (mouse.x - centerX) * factor;
                const targetY = (mouse.y - centerY) * factor;

                // Smoothly ease towards target
                blobOffsets[index].x += (targetX - blobOffsets[index].x) * 0.05;
                blobOffsets[index].y += (targetY - blobOffsets[index].y) * 0.05;

                blob.style.transform = `translate(${blobOffsets[index].x}px, ${blobOffsets[index].y}px)`;
            });
        } else {
            // Smoothly return to center
            blobs.forEach((blob, index) => {
                blobOffsets[index].x += (0 - blobOffsets[index].x) * 0.02;
                blobOffsets[index].y += (0 - blobOffsets[index].y) * 0.02;
                blob.style.transform = `translate(${blobOffsets[index].x}px, ${blobOffsets[index].y}px)`;
            });
        }
    }

    function animate(time) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach(p => {
            p.update(time);
        });

        drawLines();

        particles.forEach(p => {
            p.draw();
        });

        updateParallax();

        requestAnimationFrame(animate);
    }

    // Attach resize listener
    window.addEventListener('resize', resize);
    
    // Attach mouse move relative to the hero section (parent)
    parent.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
    });
    
    parent.addEventListener('mouseleave', () => {
        mouse.x = -1000;
        mouse.y = -1000;
    });

    // Initialize & start
    resize();
    requestAnimationFrame(animate);
});
