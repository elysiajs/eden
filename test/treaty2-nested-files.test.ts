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
		title: body.images.title
	}),
	{
		body: t.Object({
			images: t.Object({
				title: t.String(),
				create: t.Array(
					t.Object({
						file: t.File({ type: 'image/png' }),
						label: t.String()
					})
				)
			})
		})
	}
)

const client = treaty(app)

describe('Treaty2 nested file uploads', () => {
	it('sends files nested in objects and arrays as multipart/form-data', async () => {
		const { data, error, status } = await client.upload.post({
			images: {
				title: 'batch',
				create: [{ file, label: 'first' }]
			}
		})

		expect(error).toBeNull()
		expect(status).toBe(200)
		expect(data).toEqual({
			name: 'pixel.png',
			label: 'first',
			title: 'batch'
		})
	})
})
