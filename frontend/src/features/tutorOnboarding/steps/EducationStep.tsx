/**
 * Step 6 — Education
 * Free-text description of the tutor's academic qualifications.
 *
 * Requirements: 11.2
 */

import type { UseFormReturn } from 'react-hook-form'
import { Field, Input, Select, Textarea } from '@/components/ui'
import { FormSection, FullWidth } from '@/components/form/FormSection'
import { QUALIFICATIONS } from '@/lib/format'
import type { OnboardingFormData } from '../tutorOnboarding.types'

const TEXT_FIELDS = [
  ['institution', 'University or college', 'Addis Ababa University'],
  ['fieldOfStudy', 'Field of study', 'Mathematics'],
  ['department', 'Department', 'Department of Mathematics'],
] as const

const EXAM_FIELDS = [
  ['grade8Result', 'Grade 8 exam result', '92 / 100'],
  ['grade12Result', 'Grade 12 exam result', '560 / 700'],
  ['entranceExamResult', 'University entrance result', '520 / 700'],
] as const

interface EducationStepProps {
  form: UseFormReturn<OnboardingFormData>
}

export function EducationStep({ form }: EducationStepProps) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <div className="space-y-6">
      <FormSection
        title="Education"
        description="List your academic qualifications, degrees, and any relevant certifications."
      >
        <Field id="qualificationLevel" label="Highest qualification">
          {(fieldProps) => (
            <Select {...register('qualificationLevel')} {...fieldProps}>
              <option value="">Choose one</option>
              {QUALIFICATIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {TEXT_FIELDS.map(([name, label, placeholder]) => (
          <Field key={name} id={name} label={label}>
            {(fieldProps) => <Input {...register(name)} {...fieldProps} maxLength={160} placeholder={placeholder} />}
          </Field>
        ))}
        <FullWidth>
          <Field
            id="education"
            label="More about your education"
            hint="Describe your academic background and qualifications. (max 2000 characters)"
            error={errors.education?.message}
          >
            {(fieldProps) => (
              <Textarea
                {...register('education')}
                {...fieldProps}
                rows={8}
                maxLength={2000}
                placeholder="Other courses, training and certificates."
                invalid={Boolean(errors.education)}
              />
            )}
          </Field>
        </FullWidth>
      </FormSection>

      <FormSection
        title="Exam results"
        description="Private. Only our review team sees these, and only the ones that apply to you are needed."
      >
        {EXAM_FIELDS.map(([name, label, placeholder]) => (
          <Field key={name} id={name} label={label}>
            {(fieldProps) => <Input {...register(name)} {...fieldProps} maxLength={60} placeholder={placeholder} />}
          </Field>
        ))}
      </FormSection>
    </div>
  )
}
