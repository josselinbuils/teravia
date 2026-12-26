/** Also keeps the values here, for a browser that refuses its storage. */
const memory: { [key: string]: string } = {};

function load(key: string): string {
    try {
        return memory[key] || localStorage.getItem(key);
    } catch {
        return undefined;
    }
}

function save(key: string, value: string): void {
    memory[key] = value;

    try {
        localStorage.setItem(key, value);
    } catch {
        // The memory is enough until the page is closed
    }
}

export { load, save };
