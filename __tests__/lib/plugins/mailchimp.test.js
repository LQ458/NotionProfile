import BLOG from '@/blog.config'
import subscribeToMailchimpApi from '@/lib/plugins/mailchimp'

describe('Mailchimp double opt-in request', () => {
  beforeEach(() => {
    BLOG.MAILCHIMP_LIST_ID = 'list-1'
    BLOG.MAILCHIMP_API_KEY = 'secret-us21'
    global.fetch = jest.fn().mockResolvedValue({ ok: true })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('uses the API key data center and creates a pending member', async () => {
    await subscribeToMailchimpApi({
      email: 'reader@example.com',
      first_name: 'Ada',
      last_name: 'Lovelace'
    })

    expect(fetch).toHaveBeenCalledWith(
      'https://us21.api.mailchimp.com/3.0/lists/list-1/members',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email_address: 'reader@example.com',
          status: 'pending',
          merge_fields: { FNAME: 'Ada', LNAME: 'Lovelace' }
        })
      })
    )
  })
})
