import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

// jsdom has no object URLs; images in tests only need a string src.
let urlCount = 0;
URL.createObjectURL = () => `blob:test/${++urlCount}`;
URL.revokeObjectURL = () => {};
