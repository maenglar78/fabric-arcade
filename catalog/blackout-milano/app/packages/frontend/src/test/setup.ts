//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import '@testing-library/jest-dom';
import { createRequire } from 'node:module';
import { vi } from 'vitest';
import type { EngineModule } from '../game';

const require = createRequire(import.meta.url);
const engine: EngineModule = require('../../../../../control-room/engine.js');
window.BlackoutMilano = engine;
window.scrollTo = vi.fn();
