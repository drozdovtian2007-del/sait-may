let questions = [];
let currentQ = 0;
let scores = {};
let answered = false;

const PENALTIES = [
    'пьёт ШОТ 🥃',
    'пьёт ШОТ 🥃',
    'пьёт ШОТ 🥃',
    'делает 10 приседаний 😅',
    'признаётся в любви кому-то из компании ❤️',
    'пьёт ШОТ 🥃',
    'показывает последнюю переписку 👀',
    'пьёт ШОТ 🥃',
];

function startQuiz() {
    questions = decodeQuestions();
    // Перемешиваем
    questions.sort(() => Math.random() - 0.5);
    currentQ = 0;
    scores = {};
    answered = false;

    document.getElementById('quizStart').classList.add('hidden');
    document.getElementById('quizEnd').classList.add('hidden');
    document.getElementById('quizGame').classList.remove('hidden');
    document.getElementById('qTotal').textContent = questions.length;

    renderScoreboard();
    showQuestion();
}

function showQuestion() {
    const q = questions[currentQ];
    answered = false;

    document.getElementById('qNum').textContent = `Вопрос ${currentQ + 1}`;
    document.getElementById('quizQuestion').textContent = q.q;

    const answersEl = document.getElementById('quizAnswers');
    answersEl.innerHTML = '';

    // Перемешиваем ответы вместе с флагом правильности
    const opts = q.a.map((text, i) => ({ text, correct: i === q.r }));
    opts.sort(() => Math.random() - 0.5);

    opts.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = opt.text;
        btn.dataset.correct = opt.correct;
        btn.onclick = () => selectAnswer(btn, opt.correct);
        answersEl.appendChild(btn);
    });

    document.getElementById('quizFeedback').classList.add('hidden');
    document.getElementById('nextBtn').classList.add('hidden');
}

function selectAnswer(btn, isCorrect) {
    if (answered) return;
    answered = true;

    const allBtns = document.querySelectorAll('.answer-btn');
    allBtns.forEach(b => {
        b.disabled = true;
        if (b.dataset.correct === 'true') b.classList.add('correct');
    });

    const feedback = document.getElementById('quizFeedback');
    feedback.classList.remove('hidden', 'good', 'bad');

    if (isCorrect) {
        btn.classList.add('correct');
        feedback.textContent = '✅ ПРАВИЛЬНО! +1 очко';
        feedback.classList.add('good');
        // Кто-то отвечает — пока просто общий счёт
        scores['Команда'] = (scores['Команда'] || 0) + 1;
    } else {
        btn.classList.add('wrong');
        const penalty = PENALTIES[Math.floor(Math.random() * PENALTIES.length)];
        feedback.innerHTML = `❌ НЕПРАВИЛЬНО!<br>Ответивший ${penalty}`;
        feedback.classList.add('bad');
    }

    renderScoreboard();
    document.getElementById('nextBtn').classList.remove('hidden');
}

function nextQuestion() {
    currentQ++;
    if (currentQ >= questions.length) {
        endQuiz();
    } else {
        showQuestion();
    }
}

function endQuiz() {
    document.getElementById('quizGame').classList.add('hidden');
    document.getElementById('quizEnd').classList.remove('hidden');
    const total = scores['Команда'] || 0;
    document.getElementById('finalScore').textContent =
        `Правильных ответов: ${total} из ${questions.length} 🎉`;
    launchConfetti();
}

function restartQuiz() {
    document.getElementById('quizEnd').classList.add('hidden');
    document.getElementById('quizStart').classList.remove('hidden');
    document.getElementById('quizGame').classList.add('hidden');
    document.getElementById('scoreList').innerHTML = '';
}

function renderScoreboard() {
    const list = document.getElementById('scoreList');
    list.innerHTML = '';
    Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .forEach(([name, score], i) => {
            const row = document.createElement('div');
            row.className = 'score-row';
            row.innerHTML = `<span>${i === 0 ? '🏆 ' : ''}${name}</span><span>${score} очков</span>`;
            list.appendChild(row);
        });
}
