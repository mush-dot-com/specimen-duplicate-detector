# specimen-duplicate-detector

[English](README.md)

標本番号を含む台帳キーや外部IDで重複候補を探します。

## 導入と使用例

```sh
npm install https://github.com/mush-dot-com/specimen-duplicate-detector/archive/refs/tags/v0.1.0.tar.gz
```

```js
import { findDuplicates } from 'specimen-duplicate-detector';
console.log(findDuplicates(['a','b'].map(id=>({id,institutionCode:'DEMO',collectionCode:'X',catalogNumber:'007'}))));
```

外部IDが一致しても機関の違いを確認してください。n件の一致群から最大n(n-1)/2組が生じます。自動統合はしません。

[TypeScript](index.d.ts) · [ESM](examples/basic.mjs)

## 開発

Node.jsでリポジトリのルートから実行できます。外部依存やビルドは不要です。

```sh
npm test
node examples/basic.mjs
```

[MIT](LICENSE)
