import { findDuplicates } from 'specimen-duplicate-detector';

// Fictional records. Identical keys or external IDs are review candidates, never auto-merged.
const key = { institutionCode: 'DEMO', collectionCode: 'INSECT', catalogNumber: '0007' };
const rows = ['sample-a', 'sample-b', 'sample-c'].map((id) => ({ id, ...key }));
rows.push({ ...key, id: 'sample-d', institutionCode: 'OTHER' });
rows.push({ ...key, id: 'sample-e', catalogNumber: '' });
rows.push({ id: 'ext-1', institutionCode: 'M1', collectionCode: 'X', catalogNumber: '7', externalID: 'demo:42' });
rows.push({ id: 'ext-2', institutionCode: 'M2', collectionCode: 'X', catalogNumber: '7', externalID: 'demo:42' });
console.log(JSON.stringify(findDuplicates(rows), null, 2));
