import { Resend } from 'resend'

let _resend: Resend | null = null

// Lazy initialization to avoid build-time errors when API key is not set
function getResend(): Resend {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) {
      console.warn('RESEND_API_KEY is not set. Emails will not be sent.')
      // Return a mock Resend instance that reports failure
      return {
        emails: {
          send: async () => {
            console.error('Email not sent: RESEND_API_KEY is not configured')
            return { data: null, error: { message: 'RESEND_API_KEY is not configured', name: 'missing_api_key' } }
          },
        },
      } as unknown as Resend
    }
    _resend = new Resend(process.env.RESEND_API_KEY)
  }
  return _resend
}

// Export a proxy object that lazily initializes Resend
export const resend = {
  emails: {
    send: async (...args: Parameters<Resend['emails']['send']>) => {
      return getResend().emails.send(...args)
    },
  },
}

export const FROM_EMAIL = 'Graze AVL <hello@graze-avl.com>'
export const ADMIN_EMAIL = 'admin@graze-avl.com'
