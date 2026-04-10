import * as React from 'react'

type ClaimApprovedEmailProps = {
  claimantName: string
  truckName: string
  magicLink: string
}

export function ClaimApprovedEmail({
  claimantName,
  truckName,
  magicLink,
}: ClaimApprovedEmailProps) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ color: '#282520', fontSize: '24px', marginBottom: '16px' }}>
        Your truck is ready!
      </h1>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Hey {claimantName},
      </p>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Great news! Your claim for <strong>{truckName}</strong> has been approved. Click the button below to set up your account and start managing your truck on Graze AVL.
      </p>

      <div style={{ margin: '32px 0' }}>
        <a
          href={magicLink}
          style={{
            display: 'inline-block',
            backgroundColor: '#A86912',
            color: '#F5F0E8',
            padding: '16px 32px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '16px',
          }}
        >
          Set Up Your Account
        </a>
      </div>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Once you&apos;re in, you can:
      </p>

      <ul style={{ color: '#282520', fontSize: '16px', lineHeight: '1.8' }}>
        <li>Go live and show up on the map instantly</li>
        <li>Update your truck&apos;s photo and description</li>
        <li>See how many people have recommended your truck</li>
      </ul>

      <p style={{ color: '#8C7B65', fontSize: '14px', lineHeight: '1.6', marginTop: '32px' }}>
        This link expires in 24 hours. If you need a new one, just reply to this email.
      </p>

      <hr style={{ border: 'none', borderTop: '1px solid #E5E0D8', margin: '32px 0' }} />

      <p style={{ color: '#8C7B65', fontSize: '12px' }}>
        Graze AVL — Real-time food truck tracking for Asheville
      </p>
    </div>
  )
}

export function getClaimApprovedSubject(): string {
  return "Your truck is ready — set up your Graze AVL account"
}
