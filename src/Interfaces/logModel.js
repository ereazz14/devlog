export const createNewLog = (title, category, content) => {
    return {
        id: Date.now(),
        title: title,
        category: category,
        content: content,
        date: new Date().toLocaleDateString('tr-TR')
    };
};