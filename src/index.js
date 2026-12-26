// Fixed logical column order for this object-based API (rows/columns start at 1).
const FIELDS = ['id', 'institutionCode', 'collectionCode', 'catalogNumber'];
const REASON_ORDER = ['EXACT_CATALOG_KEY', 'EXTERNAL_ID_MATCH', 'INSTITUTION_CONFLICT'];

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function nonblank(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function checkRow(record, row, counts, issues) {
  if (!isRecord(record)) {
    issues.push({ row, column: 1, field: 'id', code: 'INVALID_RECORD' });
    return { validId: false, validCatalog: false, validExternal: false };
  }
  let validId = true;
  let validCatalog = true;
  for (const [i, field] of FIELDS.entries()) {
    const value = record[field];
    let code;
    if (value == null || (typeof value === 'string' && !nonblank(value))) {
      code = field === 'id' ? 'MISSING_ROW_ID' : 'MISSING_KEY_PART';
    } else if (typeof value !== 'string') {
      code = 'INVALID_FIELD_TYPE';
    } else if (field === 'id' && counts.get(value) > 1) {
      code = 'DUPLICATE_ROW_ID';
    }
    if (code) {
      issues.push({ row, column: i + 1, field, code });
      if (field === 'id') validId = false;
      else validCatalog = false;
    }
  }
  let validExternal = false;
  const ext = record.externalID;
  if (ext != null) {
    if (typeof ext !== 'string') {
      issues.push({ row, column: 5, field: 'externalID', code: 'INVALID_FIELD_TYPE' });
    } else if (nonblank(ext)) {
      validExternal = true;
    }
  }
  return { validId, validCatalog, validExternal };
}

/** Exact catalog-key and optional externalID matches are review candidates, never merges. */
export function findDuplicates(records) {
  if (!Array.isArray(records)) throw new TypeError('records must be an array');
  const counts = new Map();
  for (const record of records) {
    if (isRecord(record) && nonblank(record.id)) {
      counts.set(record.id, (counts.get(record.id) ?? 0) + 1);
    }
  }
  const catalogIndex = new Map();
  const externalIndex = new Map();
  const validEntries = new Map();
  const pairs = [];
  const issues = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const check = checkRow(record, i + 1, counts, issues);
    if (!check.validId) continue;

    const id = record.id;
    const institution = nonblank(record.institutionCode) ? record.institutionCode : null;
    validEntries.set(i, { id, institution });

    // Merge catalog-key and externalID hits into a single pair per (earlier, current).
    const matches = new Map();
    const addReason = (earlierIdx, reason) => {
      let set = matches.get(earlierIdx);
      if (set === undefined) {
        set = new Set();
        matches.set(earlierIdx, set);
      }
      set.add(reason);
    };

    if (check.validCatalog) {
      // JSON array encoding is collision-free for string triples, including separators.
      const key = JSON.stringify([record.institutionCode, record.collectionCode, record.catalogNumber]);
      let earlier = catalogIndex.get(key);
      if (earlier === undefined) {
        earlier = [];
        catalogIndex.set(key, earlier);
      }
      for (const prevIdx of earlier) addReason(prevIdx, 'EXACT_CATALOG_KEY');
      earlier.push(i);
    }

    if (check.validExternal) {
      const extKey = record.externalID;
      let earlier = externalIndex.get(extKey);
      if (earlier === undefined) {
        earlier = [];
        externalIndex.set(extKey, earlier);
      }
      for (const prevIdx of earlier) {
        addReason(prevIdx, 'EXTERNAL_ID_MATCH');
        const prevInst = validEntries.get(prevIdx).institution;
        if (prevInst !== null && institution !== null && prevInst !== institution) {
          addReason(prevIdx, 'INSTITUTION_CONFLICT');
        }
      }
      earlier.push(i);
    }

    if (matches.size > 0) {
      const ordered = [...matches.keys()].sort((a, b) => a - b);
      for (const prevIdx of ordered) {
        const reasonSet = matches.get(prevIdx);
        const reasons = REASON_ORDER.filter(r => reasonSet.has(r));
        pairs.push({ ids: [validEntries.get(prevIdx).id, id], reasons, level: 'review' });
      }
    }
  }
  return { pairs, issues };
}
