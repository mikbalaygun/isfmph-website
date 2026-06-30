import type { ApplicationFormData } from '../types'

export interface FormErrors {
  fullName?: string
  email?: string
  institution?: string
  membershipType?: string
  gdprConsent?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateApplicationForm(data: Partial<ApplicationFormData>): FormErrors {
  const errors: FormErrors = {}

  if (!data.fullName || data.fullName.trim().length < 2) {
    errors.fullName = 'Full name is required (min 2 characters)'
  }
  if (!data.email || !EMAIL_REGEX.test(data.email)) {
    errors.email = 'Please enter a valid email address'
  }
  if (!data.institution || data.institution.trim().length === 0) {
    errors.institution = 'Institution is required'
  }
  if (!data.membershipType) {
    errors.membershipType = 'Please select a membership type'
  }
  if (!data.gdprConsent) {
    errors.gdprConsent = 'GDPR consent is required'
  }

  return errors
}

export function isFormValid(errors: FormErrors): boolean {
  return Object.keys(errors).length === 0
}
