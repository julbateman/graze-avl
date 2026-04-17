import { DemoDashboard, DemoAccountSwitcher } from './client'

export default function AdminDemoPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-charcoal">Demo Mode</h1>
        <p className="text-sm text-clay mt-1">
          Go live on behalf of any truck for demos and testing. Sessions appear on the real map instantly.
        </p>
      </div>

      <DemoAccountSwitcher />

      <DemoDashboard />
    </div>
  )
}
