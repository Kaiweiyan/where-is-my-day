import 'fake-indexeddb/auto';
import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// jsdom has no object URLs; images in tests only need a string src.
let urlCount = 0;
URL.createObjectURL = () => `blob:test/${++urlCount}`;
URL.revokeObjectURL = () => {};

// Opening a tab also loads the other three right after (spec: 版面), so on a busy machine a
// page can take longer than Testing Library's default 1 second to show its data.
configure({ asyncUtilTimeout: 3000 });
