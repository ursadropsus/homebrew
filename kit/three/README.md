three.js 0.187.0, MIT licence (see `LICENSE`). Files from the npm package `three`
(https://registry.npmjs.org/three/-/three-0.187.0.tgz, checked against its published sha512):
`build/three.module.js`, `build/three.core.js`, and from `examples/jsm`: `loaders/GLTFLoader.js`,
`utils/BufferGeometryUtils.js`, `utils/SkeletonUtils.js`.
One change: the three `examples/jsm` files import `../three.module.js` instead of `three`, because workers have no
import maps.
