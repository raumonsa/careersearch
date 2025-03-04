import supertest from 'supertest'
import { app, server } from '../index'
const api = supertest(app)
describe('GET /', () => {
  test('should respond with api works!!, world!', async () => {
    const response = await api.get('/')
    expect(response.statusCode).toBe(200)

    // Check the response body
    expect(response.body).toEqual({
      message: 'api works!!',
      success: true
    })
  })
})

afterAll(() => {
  server.close()
})
