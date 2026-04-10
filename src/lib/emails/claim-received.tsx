import * as React from 'react'

type ClaimReceivedEmailProps = {
  claimantName: string
  truckName: string
}

export function ClaimReceivedEmail({
  claimantName,
  truckName,
}: ClaimReceivedEmailProps) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ color: '#282520', fontSize: '24px', marginBottom: '16px' }}>
        We got your claim request!
      </h1>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Hey {claimantName},
      </p>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Thanks for reaching out about <strong>{truckName}</strong>. We received your claim request and will review it within 24 hours.
      </p>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Once approved, you&apos;ll receive an email with a link to set up your account and take control of your truck&apos;s profile on Graze AVL.
      </p>

      <p style={{ color: '#8C7B65', fontSize: '14px', lineHeight: '1.6', marginTop: '32px' }}>
        Questions? Just reply to this email.
      </p>

      <hr style={{ border: 'none', borderTop: '1px solid #E5E0D8', margin: '32px 0' }} />

      <p style={{ color: '#8C7B65', fontSize: '12px' }}>
        Graze AVL — Real-time food truck tracking for Asheville
      </p>
    </div>
  )
}

export function getClaimReceivedSubject(truckName: string): string {
  return `We got your claim request for ${truckName}`
}
