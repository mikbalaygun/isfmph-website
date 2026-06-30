interface MembershipPlanItem {
  key: string
  name: string
  feeInput: string
  currency: string
  benefitsText: string
  displayOrder: number
  isPopular: boolean
  isActive: boolean
}

interface MembershipPlanFormErrors {
  name?: string
  feeInput?: string
  currency?: string
  benefitsText?: string
}

const MEMBERSHIP_PLAN_LABELS: Record<string, string> = {
  FULL: 'Full membership plan',
  UNDERGRADUATE: 'Undergraduate / non-degree plan',
  CORPORATE: 'Corporate plan',
  HONORARY: 'Honorary plan',
}

export interface MembershipPlansSectionProps {
  membershipPlans: MembershipPlanItem[]
  membershipPlanErrors: Record<string, MembershipPlanFormErrors>
  savingMembershipPlanKey: string | null
  reorderingPlans: boolean
  onFieldChange: (
    key: string,
    field:
      | 'name'
      | 'feeInput'
      | 'currency'
      | 'benefitsText'
      | 'isPopular'
      | 'isActive',
    value: string | boolean,
  ) => void
  onSave: (key: string) => void
  onReorder: (index: number, direction: 'up' | 'down') => void
}

export function MembershipPlansSection({
  membershipPlans,
  membershipPlanErrors,
  savingMembershipPlanKey,
  reorderingPlans,
  onFieldChange,
  onSave,
  onReorder,
}: MembershipPlansSectionProps) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Membership Plans</h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage public plan names, annual fees, benefits, visibility, and
          display order. Plan keys stay fixed so applications still map cleanly
          in the backend.
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {membershipPlans.map((plan, index) => {
          const errorsForPlan = membershipPlanErrors[plan.key] ?? {}
          const planLabel = MEMBERSHIP_PLAN_LABELS[plan.key] ?? plan.key

          return (
            <div key={plan.key} className="rounded-lg border border-gray-200 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{plan.name}</h3>
                  <p className="mt-1 text-xs text-gray-500">{planLabel}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Order {plan.displayOrder + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0 || reorderingPlans}
                      onClick={() => onReorder(index, 'up')}
                      className="rounded border border-gray-200 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      disabled={index === membershipPlans.length - 1 || reorderingPlans}
                      onClick={() => onReorder(index, 'down')}
                      className="rounded border border-gray-200 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Down
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                <FieldInput
                  label="Public plan name"
                  value={plan.name}
                  onChange={(value) => onFieldChange(plan.key, 'name', value)}
                  error={errorsForPlan.name}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FieldInput
                    label="Annual fee"
                    value={plan.feeInput}
                    onChange={(value) => onFieldChange(plan.key, 'feeInput', value)}
                    error={errorsForPlan.feeInput}
                    placeholder="Leave empty for invitation-only"
                  />
                  <FieldInput
                    label="Currency code"
                    value={plan.currency}
                    onChange={(value) =>
                      onFieldChange(plan.key, 'currency', value.toUpperCase())
                    }
                    error={errorsForPlan.currency}
                    placeholder="EUR"
                  />
                </div>

                <FieldTextarea
                  label="Benefits (one per line)"
                  value={plan.benefitsText}
                  onChange={(value) => onFieldChange(plan.key, 'benefitsText', value)}
                  error={errorsForPlan.benefitsText}
                  rows={6}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={plan.isPopular}
                      onChange={(event) =>
                        onFieldChange(plan.key, 'isPopular', event.target.checked)
                      }
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Highlight as popular
                  </label>

                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={plan.isActive}
                      onChange={(event) =>
                        onFieldChange(plan.key, 'isActive', event.target.checked)
                      }
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Visible on public site
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingMembershipPlanKey === plan.key}
                    onClick={() => onSave(plan.key)}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingMembershipPlanKey === plan.key ? 'Saving...' : 'Save Plan'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  placeholder?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
        }`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

function FieldTextarea({
  label,
  value,
  onChange,
  error,
  rows,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  rows: number
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
        }`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
