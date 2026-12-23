# @elysia/eden
Fully type-safe Elysia client refers to the [documentation](https://elysiajs.com/eden/overview)

## Installation
```bash
bun add elysia @elysia/eden
```

## Example
```typescript
// server.ts
import { Elysia, t } from 'elysia'

const app = new Elysia()
    .get('/', () => 'Hi Elysia')
    .get('/id/:id', ({ params: { id } }) => id)
    .post('/mirror', ({ body }) => body, {
        schema: {
            body: t.Object({
                id: t.Number(),
                name: t.String()
            })
        }
    })
    .listen(8080)

export type App = typeof app

// client.ts
import { edenTreaty } from '@elysia/eden'
import type { App } from './server'

const app = edenTreaty<App>('http://localhost:8080')

// data: Hi Elysia (fully type-safe)
const { data: pong } = app.index.get()

// data: 1895
const { data: id } = app.id.1895.get()

// data: { id: 1895, name: 'Skadi' }
const { data: nendoroid } = app.mirror.post({
    id: 1895,
    name: 'Skadi'
})
```

See [documentation](https://elysiajs.com/eden/overview) for more details.

## Multipart form data

The `treaty` client (`import { treaty } from '@elysia/eden'`) supports multipart form data.
The legacy `edenTreaty` client only detects files at the top level. When a request body
contains a `File`, `Blob`, or `FileList`, `treaty` sends the request as `multipart/form-data`
and encodes nested objects and arrays using dotted/bracketed field paths compatible with
Elysia's form parser. Reconstructing those nested paths requires Elysia 1.4.28 or newer;
earlier 1.4.x versions keep bracketed paths as literal field names.

- `Date` values are sent as unquoted ISO strings and can be validated with `t.Date()`.
- Multipart text fields arrive at the server as strings. For nested numbers or booleans
  next to a file, use `t.Numeric()` and `t.BooleanString()` in the server schema.
- Nested multipart string fields whose values look like JSON arrays or objects (for
  example `'["one"]'`) are rejected because Elysia's form parser would deserialize them as
  JSON instead of preserving the string. Top-level JSON-looking strings keep their existing
  behavior of being parsed as JSON, so passing manually `JSON.stringify`-ed objects or
  arrays continues to work.
- Flat primitive arrays are sent as repeated fields. Empty, single-element, nested, and
  container arrays are JSON-encoded so the form parser can reconstruct them.
- Objects with a `toJSON` method are serialized with `JSON.stringify`, matching JSON bodies.
  Circular file-bearing objects without `toJSON` are rejected with a `TypeError`.
- Nested arrays of arrays that contain files (for example `rows: [[{ file }]]`) cannot be
  represented by Elysia's form parser and are rejected instead of being silently
  misencoded.
