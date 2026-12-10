import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory()
        ? sourceFiles(path)
        : path.endsWith('.ts') || path.endsWith('.tsx')
          ? [path]
          : [];
    })
  );
  return nested.flat();
}

describe('client source security checks', () => {
  it('never uses dangerouslySetInnerHTML in application source', async () => {
    const files = await sourceFiles(join(process.cwd(), 'src'));
    for (const file of files) {
      const contents = await readFile(file, 'utf8');
      expect(contents, file).not.toContain('dangerouslySetInnerHTML');
    }
  });

  it('keeps the Gemini API key out of client components and shared client modules', async () => {
    const clientDirectories = [
      join(process.cwd(), 'src', 'components'),
      join(process.cwd(), 'src', 'app'),
      join(process.cwd(), 'src', 'lib'),
    ];
    const files = (await Promise.all(clientDirectories.map(sourceFiles)))
      .flat()
      .filter((file) => !file.endsWith('\\gemini.ts') && !file.endsWith('\\rateLimit.ts'));
    for (const file of files) {
      const contents = await readFile(file, 'utf8');
      if (contents.includes('server-only')) continue;
      if (contents.includes('server-only')) continue;
      expect(contents, file).not.toContain('GEMINI_API_KEY');
    }
  });
});
