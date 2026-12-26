import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'

test('the renderer produces one full-color square PNG', async t => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const dir = mkdtempSync(join(root, '.render-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const previous = process.env.OUTPUT_DIR
  process.env.OUTPUT_DIR = dir
  try {
    await import('../main.ts')
  } finally {
    if (previous === undefined) delete process.env.OUTPUT_DIR
    else process.env.OUTPUT_DIR = previous
  }
  assert.deepEqual(readdirSync(dir), ['entry.png'])
  const file = readFileSync(join(dir, 'entry.png'))
  await t.test('PNG signature and size below 1 MiB', () => {
    assert.equal(file.subarray(0,8).toString('hex'), '89504e470d0a1a0a')
    assert.ok(file.length < 1024 * 1024)
    t.diagnostic(`${file.length} bytes`)
  })
  await t.test('1024 by 1024 RGB header', () => {
    assert.equal(file.toString('ascii',12,16), 'IHDR')
    assert.equal(file.readUInt32BE(16), 1024)
    assert.equal(file.readUInt32BE(20), 1024)
    assert.deepEqual([...file.subarray(24,29)], [8,2,0,0,0])
  })
  await t.test('decompressed pixels have substantial color variation', () => {
    const chunks = []
    for (let pos=8; pos<file.length;) {
      const length = file.readUInt32BE(pos)
      if (file.toString('ascii',pos+4,pos+8)==='IDAT') {
        chunks.push(file.subarray(pos+8,pos+8+length))
      }
      pos += length + 12
    }
    assert.equal(file.toString('ascii',file.length-8,file.length-4), 'IEND')
    const data = inflateSync(Buffer.concat(chunks))
    const stride = 1 + 1024*3
    assert.equal(data.length, stride*1024)
    const colors = new Set()
    for (let y=0; y<data.length; y+=stride) {
      assert.equal(data[y], 1, 'expected PNG Sub filter')
      for (let i=y+1; i<y+stride; i+=3) {
        if (i>y+1) for (let k=0;k<3;k++) data[i+k] += data[i+k-3]
        colors.add(data.readUIntBE(i,3))
      }
    }
    t.diagnostic(`${colors.size} distinct colors`)
    assert.ok(colors.size > 1000)
  })
})
