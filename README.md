# specimen-duplicate-detector

[日本語](README.ja.md)

Find duplicate specimen candidates by catalog key or external ID.

## Install and use

```sh
npm install https://github.com/mush-dot-com/specimen-duplicate-detector/archive/refs/tags/v0.1.0.tar.gz
```

```js
import { findDuplicates } from 'specimen-duplicate-detector';
console.log(findDuplicates(['a','b'].map(id=>({id,institutionCode:'DEMO',collectionCode:'X',catalogNumber:'007'}))));
```

Review conflicting institutions even when external IDs match. A group of n records can generate n(n-1)/2 pairs. No automatic merges.

[TypeScript](index.d.ts) · [ESM](examples/basic.mjs)

## Development

Run from the repository root with Node.js. No build or external dependencies required.

```sh
npm test
node examples/basic.mjs
```

[MIT](LICENSE)
