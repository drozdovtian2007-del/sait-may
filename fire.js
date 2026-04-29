function createFire(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const particles = [];
    const COUNT = 40;

    function randomParticle() {
        return {
            x: W / 2 + (Math.random() - 0.5) * W * 0.6,
            y: H,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(1.2 + Math.random() * 2.2),
            life: 0,
            maxLife: 40 + Math.random() * 40,
            size: 6 + Math.random() * 12,
        };
    }

    for (let i = 0; i < COUNT; i++) {
        const p = randomParticle();
        p.life = Math.random() * p.maxLife;
        particles.push(p);
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);

        for (const p of particles) {
            const t = p.life / p.maxLife; // 0=bottom, 1=top

            // Цвет: белый → жёлтый → оранжевый → красный → прозрачный
            let r, g, b, a;
            if (t < 0.15) {
                r = 255; g = 255; b = 200; a = t / 0.15;
            } else if (t < 0.4) {
                const u = (t - 0.15) / 0.25;
                r = 255; g = Math.round(255 - u * 105); b = Math.round(200 - u * 200); a = 1;
            } else if (t < 0.7) {
                const u = (t - 0.4) / 0.3;
                r = 255; g = Math.round(150 - u * 100); b = 0; a = 1;
            } else {
                const u = (t - 0.7) / 0.3;
                r = Math.round(255 - u * 100); g = Math.round(50 - u * 50); b = 0; a = 1 - u;
            }

            const size = p.size * (1 - t * 0.5);
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
            grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
            grad.addColorStop(1, `rgba(${r},${g},${b},0)`);

            ctx.beginPath();
            ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();

            // Обновляем
            p.x += p.vx + Math.sin(p.life * 0.3) * 0.4;
            p.y += p.vy;
            p.vy -= 0.015; // ускоряется вверх
            p.life++;

            if (p.life >= p.maxLife) {
                Object.assign(p, randomParticle());
            }
        }

        requestAnimationFrame(draw);
    }

    draw();
}

createFire('fireLeft');
createFire('fireRight');
