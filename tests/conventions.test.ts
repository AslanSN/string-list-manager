import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const SOURCE_ROOTS = ['apps/vanilla/src', 'apps/react/src', 'apps/vanilla/index.html', 'e2e'];

function sourceFiles(path: string): string[] {
  if (statSync(path).isFile()) {
    return [path];
  }
  return readdirSync(path).flatMap((entry) => sourceFiles(join(path, entry)));
}

describe('testing conventions', () => {
  it('never uses data-testid: tests must query what users perceive (role + accessible name)', () => {
    const offenders = SOURCE_ROOTS.flatMap(sourceFiles).filter((file) =>
      readFileSync(file, 'utf-8').includes('data-testid'),
    );
    expect(offenders).toEqual([]);
  });
});
