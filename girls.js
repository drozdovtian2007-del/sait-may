const GIRL_IMGS = [
    'cd23d070a6704b86cff3c4e1be484b7e.jpg',
    '968105b17fea5bc692cd4cb609fc842f.jpg',
    'f36fef5bc3a8fc2f81d22dd0dd68a487.jpg',
];

const ANIMS = ['gf1', 'gf2', 'gf3'];

// Сетка: колонки × ряды. Весь сайт покрыт.
const COLS = 7;
const ROWS = 4;
const TOTAL = COLS * ROWS; // 28 тянок

const container = document.getElementById('bgGirls');

for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
        const img = GIRL_IMGS[(row * COLS + col) % GIRL_IMGS.length];
        const anim = ANIMS[Math.floor(Math.random() * ANIMS.length)];
        const dur  = 7 + Math.random() * 8;        // 7–15s
        const delay = -(Math.random() * dur);        // случайная фаза
        const w    = 160 + Math.random() * 80;      // 160–240px
        const h    = w * (1.6 + Math.random() * 0.4); // пропорционально

        // Позиция: ячейка сетки + небольшой jitter
        const cellW = 100 / COLS;
        const cellH = 100 / ROWS;
        const left  = col * cellW + (Math.random() - 0.5) * cellW * 0.5;
        const top   = row * cellH + (Math.random() - 0.5) * cellH * 0.3;

        // Прозрачность — задний ряд темнее
        const opacity = 0.10 + (row / ROWS) * 0.14 + Math.random() * 0.06;

        const div = document.createElement('div');
        div.className = 'girl';
        div.style.cssText = `
            left: ${left}%;
            top: ${top}%;
            width: ${w}px;
            height: ${h}px;
            animation: ${anim} ${dur.toFixed(1)}s ease-in-out infinite;
            animation-delay: ${delay.toFixed(1)}s;
        `;

        const imgEl = document.createElement('img');
        imgEl.src = img;
        imgEl.alt = '';
        imgEl.style.opacity = opacity.toFixed(2);

        div.appendChild(imgEl);
        container.appendChild(div);
    }
}
