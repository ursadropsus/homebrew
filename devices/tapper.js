// TAPPER: the rack's tempo by hand. It makes no sound and has nothing to plug in; what the taps mean is worked out in tap.js.
import { Device } from '../kit/device.js';

export class Tapper extends Device {
  static type = 'tapper';
  static family = 'tool';
  static params() { return []; }
}
