import { Elysia } from 'elysia'
import { treaty } from '../src'

const code = () => (Math.random() > 0.5 ? 201 : 204)

const app = new Elysia().get('/', ({ status }) =>
	Math.random() > 0.5 ? status(code(), 'rand') : 'base'
)

const { data, error } = await treaty(app).get()
if(error) throw error


data
