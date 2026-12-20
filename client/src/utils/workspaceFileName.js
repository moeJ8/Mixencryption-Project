export function normalizeWorkspaceFileName(name) {
  return String(name ?? '').trim();
}

/**
 * @param {string} name
 * @param {Iterable<string>} takenNames trimmed names already in Vault
 */
export function isWorkspaceFileNameTaken(name, takenNames) {
  const normalized = normalizeWorkspaceFileName(name);
  if (!normalized) return false;
  for (const existing of takenNames) {
    if (existing === normalized) return true;
  }
  return false;
}

/**
 * Names already in Vault or repeated within the same batch.
 * @param {string[]} names
 * @param {Iterable<string>} takenNames
 * @returns {string[]}
 */
export function workspaceFileNameConflicts(names, takenNames) {
  const conflicts = [];
  const seen = new Set();
  for (const raw of names) {
    const normalized = normalizeWorkspaceFileName(raw);
    if (!normalized) {
      conflicts.push('(empty name)');
      continue;
    }
    if (seen.has(normalized)) {
      conflicts.push(normalized);
    }
    seen.add(normalized);
    if (isWorkspaceFileNameTaken(normalized, takenNames)) {
      conflicts.push(normalized);
    }
  }
  return [...new Set(conflicts)];
}