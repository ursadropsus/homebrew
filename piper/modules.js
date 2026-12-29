// What the game takes from the studio: its engine (host.js) with only these modules. A chapter that needs another one adds it here; its worklets go in the list if the module doesn't name them itself.
import { stock } from '../instruments/studio/host.js';
import { Bagpipes } from '../devices/pipes.js';
import { Crowd } from '../devices/crowd.js';
import { Drums } from '../devices/drums.js';
import { Gamepad } from '../devices/gamepad.js';
import { HorseheadFiddle } from '../devices/khuur.js';
import { Nebula } from '../devices/nebula.js';
import { Puff } from '../devices/puff.js';

stock({ types: { pipes: Bagpipes, crowd: Crowd, drums: Drums, gamepad: Gamepad, khuur: HorseheadFiddle, nebula: Nebula, puff: Puff }, worklets: ['khuur', 'shifter', 'quickcomp'] });
export { Studio } from '../instruments/studio/host.js';
