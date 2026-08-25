export function normalizePlateInput(value = '') {
    try {
        return String(value ?? '')
            .replace(/[·•.。．\s]/g, '')
            .toUpperCase();
    } catch (_err) {
        return '';
    }
}
