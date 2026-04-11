export const validateTopic = (topic) => {
    if (!topic || topic.trim().length === 0) {
        return 'Topic is required';
    }
    if (topic.trim().length < 10) {
        return 'Topic must be at least 10 characters';
    }
    return null;
};

export const validatePageCount = (count) => {
    // Fix #14: Creator uses [3, 4, 5] — 6 was from old backend design and is no longer valid
    if (![3, 4, 5].includes(count)) {
        return 'Page count must be 3, 4, or 5';
    }
    return null;
};
