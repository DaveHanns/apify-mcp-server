import { describe, expect, it } from 'vitest';

import { HELPER_TOOLS } from '../../src/const.js';
import { SERVER_MODE } from '../../src/types.js';
import { getServerInstructions } from '../../src/utils/server-instructions/index.js';

describe('getServerInstructions()', () => {
    it('advertises share-feedback when feedback is available', () => {
        const instructions = getServerInstructions(SERVER_MODE.DEFAULT, true);
        expect(instructions).toContain(HELPER_TOOLS.FEEDBACK_SHARE);
        expect(instructions).toContain('Reporting problems and feedback');
    });

    it('omits share-feedback when feedback is unavailable', () => {
        const instructions = getServerInstructions(SERVER_MODE.DEFAULT, false);
        expect(instructions).not.toContain(HELPER_TOOLS.FEEDBACK_SHARE);
    });

    it('omits share-feedback by default', () => {
        expect(getServerInstructions()).not.toContain(HELPER_TOOLS.FEEDBACK_SHARE);
    });
});
