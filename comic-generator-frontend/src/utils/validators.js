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
    if (![3, 6].includes(count)) {
        return 'Page count must be 3 or 6';
    }
    return null;
};
