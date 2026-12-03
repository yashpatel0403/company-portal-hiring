function sanitizeQuestionsForClient(questions = []) {
    return questions.map((q) => ({
        questionId: q.questionId,
        questionText: q.questionText,
        shuffledOptions: q.shuffledOptions,
        selectedOptionIndex: q.selectedOptionIndex ?? null,
        isVisited: Boolean(q.isVisited),
    }));
}

module.exports = { sanitizeQuestionsForClient };