import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface VerificationEmailProps {
  verificationUrl: string
}

export function VerificationEmail({ verificationUrl }: VerificationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Verify your Graze AVL account</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Verify your email</Heading>
          <Text style={text}>
            Thanks for signing up for Graze AVL! Click the button below to verify your email and access your owner dashboard.
          </Text>
          <Section style={buttonContainer}>
            <Link style={button} href={verificationUrl}>
              Verify Email
            </Link>
          </Section>
          <Text style={text}>
            Or copy and paste this link into your browser:
          </Text>
          <Text style={link}>{verificationUrl}</Text>
          <Text style={footer}>
            If you didn&apos;t create an account with Graze AVL, you can ignore this email.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: '#F5F0E8',
  fontFamily: 'system-ui, -apple-system, sans-serif',
}

const container = {
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '480px',
}

const h1 = {
  color: '#282520',
  fontSize: '24px',
  fontWeight: '600',
  margin: '0 0 20px',
}

const text = {
  color: '#282520',
  fontSize: '16px',
  lineHeight: '24px',
  margin: '0 0 16px',
}

const buttonContainer = {
  margin: '24px 0',
}

const button = {
  backgroundColor: '#A86912',
  borderRadius: '8px',
  color: '#F5F0E8',
  display: 'inline-block',
  fontSize: '16px',
  fontWeight: '600',
  padding: '12px 24px',
  textDecoration: 'none',
}

const link = {
  color: '#A86912',
  fontSize: '14px',
  wordBreak: 'break-all' as const,
}

const footer = {
  color: '#8C7B65',
  fontSize: '14px',
  marginTop: '32px',
}

export default VerificationEmail
