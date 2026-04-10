import * as React from 'react'

type ClaimAdminNotifyEmailProps = {
  claimantName: string
  claimantEmail: string
  claimantPhone?: string | null
  truckName: string
  truckId: string
  message?: string | null
  adminUrl: string
}

export function ClaimAdminNotifyEmail({
  claimantName,
  claimantEmail,
  claimantPhone,
  truckName,
  message,
  adminUrl,
}: ClaimAdminNotifyEmailProps) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ color: '#282520', fontSize: '24px', marginBottom: '16px' }}>
        New claim request for {truckName}
      </h1>

      <div style={{ backgroundColor: '#F5F0E8', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
        <p style={{ color: '#282520', fontSize: '14px', margin: '0 0 8px 0' }}>
          <strong>Claimant:</strong> {claimantName}
        </p>
        <p style={{ color: '#282520', fontSize: '14px', margin: '0 0 8px 0' }}>
          <strong>Email:</strong> {claimantEmail}
        </p>
        {claimantPhone && (
          <p style={{ color: '#282520', fontSize: '14px', margin: '0 0 8px 0' }}>
            <strong>Phone:</strong> {claimantPhone}
          </p>
        )}
        {message && (
          <p style={{ color: '#282520', fontSize: '14px', margin: '0' }}>
            <strong>Message:</strong> {message}
          </p>
        )}
      </div>

      <a
        href={adminUrl}
        style={{
          display: 'inline-block',
          backgroundColor: '#A86912',
          color: '#F5F0E8',
          padding: '12px 24px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontWeight: '600',
          fontSize: '14px',
        }}
      >
        Review in Admin Dashboard
      </a>

      <hr style={{ border: 'none', borderTop: '1px solid #E5E0D8', margin: '32px 0' }} />

      <p style={{ color: '#8C7B65', fontSize: '12px' }}>
        Graze AVL Admin Notification
      </p>
    </div>
  )
}

export function getClaimAdminNotifySubject(truckName: string, claimantName: string): string {
  return `${truckName} — new claim request from ${claimantName}`
}
