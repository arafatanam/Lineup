import test from 'node:test';
import assert from 'node:assert/strict';
import { editHair } from './gemini.js';
import { jpegSize, toBase64 } from './util.js';

// SOI, a 2-byte APP0 segment, then SOF0 with the given size.
const jpeg = (w, h) =>
  new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0]);

test('jpegSize reads the size and rejects other data', () => {
  assert.deepEqual(jpegSize(jpeg(768, 1024)), { width: 768, height: 1024 });
  assert.equal(jpegSize(new Uint8Array([0x89, 0x50])), null);
  assert.equal(jpegSize(jpeg(768, 1024).slice(0, 12)), null);
});

test('editHair sends Workers AI the photo size, capped at 1024', async () => {
  let sent;
  const AI = {
    run: async (model, { multipart }) => {
      sent = await new Response(multipart.body, { headers: { 'content-type': multipart.contentType } }).formData();
      return { image: 'abc' };
    },
  };
  const out = await editHair({ AI }, toBase64(jpeg(1536, 2048)), 'image/jpeg', 'fade');
  assert.deepEqual(out, { b64: 'abc', mimeType: 'image/jpeg' });
  assert.equal(sent.get('width'), '768');
  assert.equal(sent.get('height'), '1024');
  assert.equal(sent.get('prompt'), 'fade');
});

test('editHair explains a used-up daily allowance', async () => {
  const AI = { run: async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); } };
  await assert.rejects(editHair({ AI }, toBase64(jpeg(8, 8)), 'image/jpeg', 'x'), /used up for today/);
});
