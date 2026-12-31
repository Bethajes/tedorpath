/**
 * Step 7 — Pricing
 * Fields: hourlyRate, languages, availability.
 *
 * Requirements: 11.2
 */

import type { UseFormRegister, UseFormReturn } from 'react-hook-form'
import { Field, Input, Select, Textarea } from '@/components/ui'
import { FormSection, FullWidth } from '@/components/form/FormSection'
import { CURRENCIES, DAYS, TIMES } from '@/lib/format'
import type { OnboardingFormData } from '../tutorOnboarding.types'

interface PricingStepProps {
  form: UseFormReturn<OnboardingFormData>
}

export function PricingStep({ form }: PricingStepProps) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <div className="space-y-6">
      <FormSection
        title="Pricing & Availability"
        description="Set your rate and let students know when you are available."
      >
        <Field
          id="hourlyRate"
          label="Hourly Rate"
          required
          hint="You can change it later."
          error={errors.hourlyRate?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('hourlyRate', {
                required: 'Please enter your hourly rate — it is required to submit.',
                validate: (value) => {
                  const trimmed = value.trim()
                  if (trimmed === '') return 'Please enter your hourly rate — it is required to submit.'

                  const parsed = Number(trimmed)
                  if (!Number.isFinite(parsed)) return 'Hourly rate must be a number.'
                  if (parsed < 0) return 'Hourly rate cannot be negative.'
                  if (parsed > 99999.99) return 'Hourly rate must be 99,999.99 or less.'
                  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
                    return 'Hourly rate can have at most two decimal places.'
                  }
                  return true
                },
              })}
              {...fieldProps}
              type="number"
              min="0"
              max="99999.99"
              step="0.01"
              placeholder="400"
              invalid={Boolean(errors.hourlyRate)}
            />
          )}
        </Field>

        <Field id="currency" label="Currency" required error={errors.currency?.message}>
          {(fieldProps) => (
            <Select {...register('currency', { required: 'Choose the currency of your rate.' })} {...fieldProps} invalid={Boolean(errors.currency)}>
              <option value="">Choose a currency</option>
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field
          id="languages"
          label="Languages"
          hint="Comma-separated list of languages you can teach in."
          error={errors.languages?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('languages', {
                maxLength: {
                  value: 200,
                  message: 'Languages must be 200 characters or fewer.',
                },
              })}
              {...fieldProps}
              placeholder="Amharic, English"
              invalid={Boolean(errors.languages)}
            />
          )}
        </Field>

        <FullWidth>
          <CheckGroup legend="Days you can teach" name="availableDays" options={DAYS} register={register} />
        </FullWidth>
        <FullWidth>
          <CheckGroup legend="Times of day" name="availableTimes" options={TIMES} register={register} />
        </FullWidth>

        <FullWidth>
          <Field
            id="availability"
            label="More about your availability"
            hint="Describe when you are typically available for sessions. (max 300 characters)"
            error={errors.availability?.message}
          >
            {(fieldProps) => (
              <Textarea
                {...register('availability', {
                  maxLength: {
                    value: 300,
                    message: 'Availability must be 300 characters or fewer.',
                  },
                })}
                {...fieldProps}
                rows={4}
                maxLength={300}
                placeholder="e.g. Weekday evenings (6–9 pm) and weekend mornings."
                invalid={Boolean(errors.availability)}
              />
            )}
          </Field>
        </FullWidth>
      </FormSection>
    </div>
  )
}

function CheckGroup({
  legend,
  name,
  options,
  register,
}: {
  legend: string
  name: 'availableDays' | 'availableTimes'
  options: readonly (readonly [string, string])[]
  register: UseFormRegister<OnboardingFormData>
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-800">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <label
            key={value}
            className="cursor-pointer rounded-lg border border-ink-200 px-3.5 py-2 text-sm font-medium text-ink-700 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-800 has-focus-visible:outline-2 has-focus-visible:outline-brand-600"
          >
            <input type="checkbox" value={value} {...register(name)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
