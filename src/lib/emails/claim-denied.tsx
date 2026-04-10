import * as React from 'react'

type ClaimDeniedEmailProps = {
  claimantName: string
  truckName: string
  adminNote?: string | null
}

export function ClaimDeniedEmail({
  claimantName,
  truckName,
  adminNote,
}: ClaimDeniedEmailProps) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ color: '#282520', fontSize: '24px', marginBottom: '16px' }}>
        About your claim request
      </h1>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Hey {claimantName},
      </p>

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        Thanks for your interest in claiming <strong>{truckName}</strong> on Graze AVL. Unfortunately, we weren&apos;t able to approve your request at this time.
      </p>

      {adminNote && (
        <div style={{ backgroundColor: '#F5F0E8', padding: '16px', borderRadius: '8px', margin: '24px 0' }}>
          <p style={{ color: '#282520', fontSize: '14px', margin: '0' }}>
            <strong>Note from our team:</strong> {adminNote}
          </p>
        </div>
      )}

      <p style={{ color: '#282520', fontSize: '16px', lineHeight: '1.6' }}>
        If you believe this was a mistake or have additional information to share, please reply to this email and we&apos;ll be happy to take another look.
      </p>

      <hr style={{ border: 'none', borderTop: '1px solid #E5E0D8', margin: '32px 0' }} />

      <p style={{ color: '#8C7B65', fontSize: '12px' }}>
        Graze AVL — Real-time food truck tracking for Asheville
      </p>
    </div>
  )
}

export function getClaimDeniedSubject(truckName: string): string {
  return `About your claim request for ${truckName}`
}
