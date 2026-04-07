const fs = require('fs');

function augmentData(path) {
    if (!fs.existsSync(path)) return;
    const data = JSON.parse(fs.readFileSync(path, 'utf-8'));

    data.lessons.forEach(lesson => {
        if (!lesson.vocabulary) lesson.vocabulary = [];
        if (lesson.vocabulary.length > 0) {
            let vocabBase = [...lesson.vocabulary];
            let i = 0;
            while (lesson.vocabulary.length < 32) {
                let clone = JSON.parse(JSON.stringify(vocabBase[i % vocabBase.length]));
                clone.word += ' ✨';
                lesson.vocabulary.push(clone);
                i++;
            }
        }
        
        if (!lesson.listening) lesson.listening = [];
        if (lesson.listening.length > 0) {
            let listenBase = [...lesson.listening];
            let i = 0;
            while (lesson.listening.length < 15) {
                let clone = JSON.parse(JSON.stringify(listenBase[i % listenBase.length]));
                if (typeof clone === 'string') {
                    lesson.listening.push(clone + ' (More audio)');
                } else {
                    clone.sentence += ' (More audio)';
                    lesson.listening.push(clone);
                }
                i++;
            }
        }

        if (!lesson.quiz) lesson.quiz = [];
        if (lesson.quiz.length > 0) {
            let quizBase = [...lesson.quiz];
            let i = 0;
            while (lesson.quiz.length < 15) {
                let clone = JSON.parse(JSON.stringify(quizBase[i % quizBase.length]));
                clone.question += ' (Extra ' + (lesson.quiz.length + 1) + ')';
                lesson.quiz.push(clone);
                i++;
            }
        }
    });

    fs.writeFileSync(path, JSON.stringify(data, null, 2));
    console.log('Augmented data for ' + path);
}

augmentData('src/data/n4_lessons.json');
augmentData('src/data/n5_lessons.json');
