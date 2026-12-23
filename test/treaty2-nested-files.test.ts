import { describe, expect, it } from 'bun:test'
import { Elysia, t } from 'elysia'
import { treaty } from '../src'

const file = new File([new Uint8Array([137, 80, 78, 71])], 'pixel.png', {
	type: 'image/png'
})

const app = new Elysia().post(
	'/upload',
	({ body }) => ({
		name: body.images.create[0].file.name,
		label: body.images.create[0].label,
		title: body.images.title,
		tags: body.images.tags,
		notes: body.notes
	}),
	{
		body: t.Object({
			images: t.Object({
				title: t.String(),
				tags: t.Array(t.String()),
				create: t.Array(
					t.Object({
						file: t.File({ type: 'image/png' }),
						label: t.String()
					})
				)
			}),
			notes: t.Array(t.String())
		})
	}
)

const client = treaty(app)

describe('Treaty2 nested file uploads', () => {
	it('sends files nested in objects and arrays as multipart/form-data', async () => {
		const { data, error, status } = await client.upload.post({
			images: {
				title: 'batch',
				tags: ['one'],
				create: [{ file, label: 'first' }]
			},
			notes: []
		})

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(data).toEqual({
			name: 'pixel.png',
			label: 'first',
			title: 'batch',
			tags: ['one'],
			notes: []
		})
	})

	it('preserves empty and multi-item arrays alongside nested files', async () => {
		const { data, error, status } = await client.upload.post({
			images: {
				title: 'batch',
				tags: ['one', 'two'],
				create: [{ file, label: 'first' }]
			},
			notes: ['solo']
		})

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(data).toEqual({
			name: 'pixel.png',
			label: 'first',
			title: 'batch',
			tags: ['one', 'two'],
			notes: ['solo']
		})
	})
})

describe('Treaty2 nested multipart edge cases', () => {
	const detailedApp = new Elysia().post(
		'/detailed',
		({ body }) => ({
			name: body.asset.file.name,
			count: body.asset.count,
			active: body.asset.active,
			at: body.asset.at.toISOString()
		}),
		{
			body: t.Object({
				asset: t.Object({
					file: t.File({ type: 'image/png' }),
					count: t.Numeric(),
					active: t.BooleanString(),
					at: t.Date()
				})
			})
		}
	)

	const detailedClient = treaty(detailedApp)

	it('sends nested dates as ISO text and supports numeric/boolean siblings', async () => {
		const at = new Date('2024-01-02T03:04:05.000Z')
		const { data, error, status } = await detailedClient.detailed.post({
			asset: {
				file,
				count: 2,
				active: true,
				at
			}
		})

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(data).toEqual({
			name: 'pixel.png',
			count: 2,
			active: true,
			at
		})
	})

	const jsonApp = new Elysia().post('/json', ({ body }) => body)
	const jsonClient = treaty(jsonApp)

	it('falls back to JSON for cyclic objects with toJSON', async () => {
		const payload: Record<string, unknown> = { name: 'cycle' }
		payload.self = payload
		payload.toJSON = () => ({ name: 'cycle' })

		const { data, error, status } = await jsonClient.json.post(
			payload as never
		)

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(data).toEqual({ name: 'cycle' })
	})

	const flatApp = new Elysia().post(
		'/flat',
		({ body }) => ({
			name: body.file.name,
			tags: body.tags
		}),
		{
			body: t.Object({
				file: t.File(),
				tags: t.Array(t.String())
			})
		}
	)

	it('keeps flat primitive arrays as repeated multipart fields', async () => {
		let capturedTags: string[] | undefined
		const flatClient = treaty(flatApp, {
			onRequest: (_path, init) => {
				if (init.body instanceof FormData)
					capturedTags = init.body.getAll('tags') as string[]
			}
		})

		const { data, error, status } = await flatClient.flat.post({
			file,
			tags: ['one', 'two']
		})

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(capturedTags).toEqual(['one', 'two'])
		expect(data).toEqual({
			name: 'pixel.png',
			tags: ['one', 'two']
		})
	})

	const rowsApp = new Elysia().post('/rows', ({ body }) => body, {
		body: t.Object({
			rows: t.Array(t.Array(t.Object({ file: t.File() })))
		})
	})
	const rowsClient = treaty(rowsApp)

	it('rejects nested arrays containing files instead of emitting ambiguous paths', async () => {
		await expect(
			rowsClient.rows.post({
				rows: [[{ file }]]
			})
		).rejects.toThrow(
			'Nested arrays containing files are not supported in multipart/form-data'
		)
	})
})
