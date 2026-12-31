/**
 * Step 1 — Basic Information
 * Fields: displayName, headline, bio, location, profilePhoto
 *
 * Requirements: 11.2
 */

import type { UseFormReturn } from 'react-hook-form'
import { Field, Input, Select, Textarea } from '@/components/ui'
import { FormSection, FullWidth } from '@/components/form/FormSection'
import { countryOptions } from '@/lib/format'
import { PHONE_PATTERN } from '@/lib/validators'
import { deleteProfilePhoto, uploadProfilePhoto } from '../tutorOnboarding.api'
import { ProfilePhotoPicker } from '../components/ProfilePhotoPicker'
import type { OnboardingFormData } from '../tutorOnboarding.types'

interface BasicInfoStepProps {
  form: UseFormReturn<OnboardingFormData>
}

export function BasicInfoStep({ form }: BasicInfoStepProps) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form

  const profilePhotoUrl = watch('profilePhotoUrl')

  return (
    <div className="space-y-6">
      <FormSection
        title="Basic Information"
        description="Tell students who you are and what you offer."
      >
        <Field
          id="displayName"
          label="Display Name"
          required
          hint="This is how students will see your name."
          error={errors.displayName?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('displayName', {
                required: 'Please enter the name students will see.',
                maxLength: {
                  value: 100,
                  message: 'Display name must be 100 characters or fewer.',
                },
                validate: (value) =>
                  value.trim().length > 0 || 'Please enter the name students will see.',
              })}
              {...fieldProps}
              placeholder="Your full name"
              autoComplete="name"
              invalid={Boolean(errors.displayName)}
            />
          )}
        </Field>

        <Field
          id="headline"
          label="Headline"
          required
          hint="A short description of your teaching specialty (max 160 characters)."
          error={errors.headline?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('headline', {
                required: 'Please enter a headline.',
                maxLength: {
                  value: 160,
                  message: 'Headline must be 160 characters or fewer.',
                },
                validate: (value) => value.trim().length > 0 || 'Please enter a headline.',
              })}
              {...fieldProps}
              placeholder="High school mathematics and physics teacher"
              maxLength={160}
              invalid={Boolean(errors.headline)}
            />
          )}
        </Field>

        <Field id="countryCode" label="Country" required error={errors.countryCode?.message}>
          {(fieldProps) => (
            <Select {...register('countryCode', { required: 'Choose your country.' })} {...fieldProps} invalid={Boolean(errors.countryCode)}>
              <option value="">Choose a country</option>
              {countryOptions().map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="city" label="City" required error={errors.city?.message}>
          {(fieldProps) => (
            <Input
              {...register('city', { required: 'Enter your city.', maxLength: { value: 120, message: 'City must be 120 characters or fewer.' } })}
              {...fieldProps}
              autoComplete="address-level2"
              placeholder="Addis Ababa"
              invalid={Boolean(errors.city)}
            />
          )}
        </Field>

        <Field
          id="contactPhone"
          label="Phone Number"
          required
          hint="For our team only. It is never shown on your profile."
          error={errors.contactPhone?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('contactPhone', {
                required: 'Enter a phone number we can reach you on.',
                pattern: { value: PHONE_PATTERN, message: 'Use digits, spaces and + - ( ) only.' },
                maxLength: { value: 20, message: 'Phone number must be 20 characters or fewer.' },
              })}
              {...fieldProps}
              type="tel"
              autoComplete="tel"
              placeholder="+251 9XX XXX XXX"
              invalid={Boolean(errors.contactPhone)}
            />
          )}
        </Field>

        <Field id="gender" label="Gender" hint="Shown on your profile if you choose one. Some families ask for it when lessons are at home.">
          {(fieldProps) => (
            <Select {...register('gender')} {...fieldProps}>
              <option value="">Prefer not to say</option>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
            </Select>
          )}
        </Field>

        <Field
          id="location"
          label="Teaching area"
          hint="Neighbourhoods you can travel to for in-person lessons."
          error={errors.location?.message}
        >
          {(fieldProps) => (
            <Input
              {...register('location', {
                maxLength: {
                  value: 120,
                  message: 'Location must be 120 characters or fewer.',
                },
              })}
              {...fieldProps}
              placeholder="Bole, Megenagna, CMC"
              invalid={Boolean(errors.location)}
            />
          )}
        </Field>

        <FullWidth>
          {/* The photo is uploaded as soon as it is chosen, and the resulting
              path is written straight onto the form so the wizard's existing
              save-on-next carries it like any other field. */}
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-800">
              Profile Photo
              <span className="ml-2 text-xs font-normal text-ink-500">Optional</span>
            </span>
            <ProfilePhotoPicker
              value={profilePhotoUrl || null}
              onUpload={uploadProfilePhoto}
              onDelete={deleteProfilePhoto}
              onChange={(url) =>
                setValue('profilePhotoUrl', url ?? '', { shouldDirty: true })
              }
            />
            {errors.profilePhotoUrl && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errors.profilePhotoUrl.message}
              </p>
            )}
          </div>
        </FullWidth>

        <FullWidth>
          <Field
            id="bio"
            label="Bio"
            required
            hint="Tell students about yourself, your teaching style, and your background. (max 2000 characters)"
            error={errors.bio?.message}
          >
            {(fieldProps) => (
              <Textarea
                {...register('bio', {
                  required: 'Please tell students a little about yourself.',
                  maxLength: {
                    value: 2000,
                    message: 'Bio must be 2000 characters or fewer.',
                  },
                  validate: (value) =>
                    value.trim().length > 0 || 'Please tell students a little about yourself.',
                })}
                {...fieldProps}
                rows={6}
                maxLength={2000}
                placeholder="Share your background, teaching philosophy, and what makes you a great tutor…"
                invalid={Boolean(errors.bio)}
              />
            )}
          </Field>
        </FullWidth>
      </FormSection>
    </div>
  )
}
