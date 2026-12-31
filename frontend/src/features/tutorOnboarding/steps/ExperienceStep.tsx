/**
 * Step 5 — Experience
 * Free-text description of the tutor's teaching and professional experience.
 *
 * Requirements: 11.2
 */

import type { UseFormReturn } from 'react-hook-form'
import { Field, Input, Textarea } from '@/components/ui'
import { FormSection, FullWidth } from '@/components/form/FormSection'
import type { OnboardingFormData } from '../tutorOnboarding.types'

interface ExperienceStepProps {
  form: UseFormReturn<OnboardingFormData>
}

export function ExperienceStep({ form }: ExperienceStepProps) {
  const {
    register,
    formState: { errors },
  } = form

  return (
    <div className="space-y-6">
      <FormSection
        title="Teaching Experience"
        description="Describe your tutoring background, previous students, and any relevant professional experience."
      >
        <Field id="experienceYears" label="Years of teaching" error={errors.experienceYears?.message}>
          {(fieldProps) => (
            <Input
              {...register('experienceYears', { validate: (value) => value === '' || (/^\d{1,2}$/.test(value) && Number(value) <= 70) || 'Enter whole years, such as 3.' })}
              {...fieldProps}
              inputMode="numeric"
              placeholder="3"
              invalid={Boolean(errors.experienceYears)}
            />
          )}
        </Field>
        <FullWidth>
          <Field
            id="experience"
            label="Experience"
            hint="Share your teaching history and relevant professional background. (max 2000 characters)"
            error={errors.experience?.message}
          >
            {(fieldProps) => (
              <Textarea
                {...register('experience')}
                {...fieldProps}
                rows={8}
                maxLength={2000}
                placeholder="Where you have taught, which grades, and what your students were preparing for."
                invalid={Boolean(errors.experience)}
              />
            )}
          </Field>
        </FullWidth>
      </FormSection>
    </div>
  )
}
