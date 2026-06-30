import { useEffect, useRef, useState } from 'react'
import type { MembershipType, MembershipSlug } from '../../types'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Checkbox from '../ui/Checkbox'
import Button from '../ui/Button'
import { publicApi } from '../../lib/publicApiClient'

const STEPS = ['Personal Info', 'Address', 'Interests & Details', 'Final Step']

interface PaymentSettings {
  bankName: string
  accountHolder: string
  iban: string
  bic: string | null
  paymentInstructions: string
  showBankDetails: boolean
  provisionalMessage: string
}

const DEFAULT_PROVISIONAL_MESSAGE =
  'Thank you very much for applying to International Society of Freediving Medicine & Physiology. Our board reviews applications every 3 months. Once the provisional acceptance is granted, you will be required to pay the membership fee to complete the membership. We will send you the payment details separately.'

const TITLE_OPTIONS = [
  { value: '', label: 'Select title' },
  { value: 'Dr', label: 'Dr' },
  { value: 'Dr (med)', label: 'Dr (med)' },
  { value: 'Prof', label: 'Prof' },
  { value: 'Mrs', label: 'Mrs' },
  { value: 'Miss', label: 'Miss' },
  { value: 'Mr', label: 'Mr' },
  { value: 'Other', label: 'Other' },
]

const DOC_OPTIONS = [
  { value: '', label: 'Select document type' },
  { value: 'ID_CARD', label: 'ID Card / National ID' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'FOREIGN_RESIDENT_ID_CARD', label: 'Foreign Resident ID' },
]

const INTERESTS = [
  'Hyperbaric Oxygen Therapy', 'Hyperbaric Physiology', 'Diving Medicine',
  'Diving Physiology', 'Hyperbaric Technics', 'Fundamental Research',
  'Clinical Research', 'Regulation and Legislation', 'Training and Education',
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[+\d][\d\s().-]{6,29}$/
const MAX_FILES = 5
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
const ALLOWED_FILE_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
])

function clean(value: string): string {
  return value.trim()
}

function hasMinLength(value: string, minLength: number): boolean {
  return clean(value).length >= minLength
}

function validateFiles(files: File[]): string | null {
  if (files.length > MAX_FILES) {
    return `You can upload up to ${MAX_FILES} supporting documents.`
  }

  const invalidType = files.find((file) => !ALLOWED_FILE_TYPES.has(file.type))
  if (invalidType) {
    return 'Supported document types are PDF, DOC, DOCX, JPG, and PNG.'
  }

  const oversized = files.find((file) => file.size > MAX_FILE_SIZE_BYTES)
  if (oversized) {
    return 'Each supporting document must be 10 MB or smaller.'
  }

  return null
}

export default function ApplicationForm({ membershipTypes }: { membershipTypes: MembershipType[] }) {
  const [step, setStep] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null)

  useEffect(() => {
    let active = true
    publicApi
      .get<PaymentSettings>('/api/membership-payment-settings')
      .then((settings) => {
        if (active) setPaymentSettings(settings)
      })
      .catch(() => {
        // Non-blocking: the final step falls back to the provisional message.
      })
    return () => {
      active = false
    }
  }, [])

  const formRef = useRef<HTMLFormElement>(null)
  const hasMountedRef = useRef(false)

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      return
    }

    if (!formRef.current) return

    const top = formRef.current.getBoundingClientRect().top + window.scrollY - 120
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }, [step])

  const [title, setTitle] = useState('')
  const [lastName, setLastName] = useState('')
  const [firstName, setFirstName] = useState('')

  // New Fields
  const [docType, setDocType] = useState('')
  const [docNumber, setDocNumber] = useState('')
  const [profession, setProfession] = useState('')

  const [email, setEmail] = useState('')
  const [qualification, setQualification] = useState('')
  const [membershipType, setMembershipType] = useState<MembershipSlug | ''>('')

  // Single Contact Address
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [country, setCountry] = useState('')
  const [phone, setPhone] = useState('')

  const [interests, setInterests] = useState<string[]>([])
  const [sup1Name, setSup1Name] = useState('')
  const [sup1City, setSup1City] = useState('')
  const [sup1Institution, setSup1Institution] = useState('')
  const [sup2Name, setSup2Name] = useState('')
  const [sup2City, setSup2City] = useState('')
  const [sup2Institution, setSup2Institution] = useState('')
  const [additionalInfo, setAdditionalInfo] = useState('')
  const [supportingDocuments, setSupportingDocuments] = useState<File[]>([])
  const [gdprConsent, setGdprConsent] = useState(false)
  const [error, setError] = useState('')

  const typeOptions = membershipTypes
    .filter((t) => t.slug !== 'honorary')
    .map((t) => ({ value: t.slug, label: `${t.name}${t.fee ? ` — €${t.fee}/year` : ''}` }))

  const isLastStep = step === STEPS.length - 1

  function toggleInterest(interest: string) {
    setInterests((prev) => prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest])
  }

  function validateStep(currentStep: number): string | null {
    if (currentStep === 0) {
      if (!clean(title)) return 'Please select your title.'
      if (!hasMinLength(lastName, 2)) return 'Last name must be at least 2 characters.'
      if (!hasMinLength(firstName, 2)) return 'First name must be at least 2 characters.'
      if (!clean(docType)) return 'Please select an identification document type.'
      if (!hasMinLength(docNumber, 3)) return 'Document number must be at least 3 characters.'
      if (!EMAIL_REGEX.test(clean(email))) return 'Please enter a valid email address.'
      if (!membershipType) return 'Please select a membership type.'
    }

    if (currentStep === 1) {
      if (!hasMinLength(address, 5)) return 'Address must be at least 5 characters.'
      if (!hasMinLength(city, 2)) return 'City must be at least 2 characters.'
      if (!hasMinLength(zip, 2)) return 'Zip code must be at least 2 characters.'
      if (!hasMinLength(country, 2)) return 'Country must be at least 2 characters.'
      if (!PHONE_REGEX.test(clean(phone))) return 'Please enter a valid phone number.'
    }

    if (currentStep === 2) {
      if (!hasMinLength(profession, 2)) return 'Profession or job title must be at least 2 characters.'
      const fileError = validateFiles(supportingDocuments)
      if (fileError) return fileError
      if (!gdprConsent) return 'GDPR consent is required before continuing.'
    }

    return null
  }

  function firstValidationError(): { step: number; message: string } | null {
    for (let index = 0; index < STEPS.length; index += 1) {
      const message = validateStep(index)
      if (message) return { step: index, message }
    }
    return null
  }

  function next() {
    const validationError = validateStep(step)
    if (validationError) {
      setError(validationError)
      return
    }
    setError('')
    if (step < STEPS.length - 1) setStep(step + 1)
  }
  function prev() {
    if (step > 0) {
      setError('')
      setStep(step - 1)
    }
  }

  function goToStep(targetStep: number) {
    if (targetStep < step) {
      setError('')
      setStep(targetStep)
    } else if (targetStep === step + 1) {
      next()
    }
  }

  async function completeApplication() {
    if (!isLastStep) return

    const validationError = firstValidationError()
    if (validationError) {
      setError(validationError.message)
      setStep(validationError.step)
      return
    }

    setSubmitting(true)
    setError('')

    const fullName = `${clean(title)} ${clean(firstName)} ${clean(lastName)}`.replace(/\s+/g, ' ').trim()
    const fullAddress = `${clean(address)}, ${clean(zip)} ${clean(city)}, ${clean(country)}`.replace(/\s+/g, ' ').trim()
    const sourceOfFunds = [
      'Bank transfer',
      clean(additionalInfo) ? `Additional information: ${clean(additionalInfo)}` : '',
      clean(sup1Name) ? `Supporter 1: ${clean(sup1Name)}${clean(sup1Institution) ? `, ${clean(sup1Institution)}` : ''}${clean(sup1City) ? `, ${clean(sup1City)}` : ''}` : '',
      clean(sup2Name) ? `Supporter 2: ${clean(sup2Name)}${clean(sup2Institution) ? `, ${clean(sup2Institution)}` : ''}${clean(sup2City) ? `, ${clean(sup2City)}` : ''}` : '',
    ].filter(Boolean).join('\n')

    const formData = new FormData()
    formData.append('fullName', fullName)
    formData.append('email', clean(email))
    formData.append('institution', clean(qualification) || clean(profession))
    formData.append('membershipType', membershipType.toUpperCase())
    formData.append('identificationDocumentType', docType)
    formData.append('identificationDocumentNumber', clean(docNumber))
    formData.append('address', fullAddress)
    formData.append('phoneNumber', clean(phone))
    formData.append('profession', clean(profession))
    formData.append('sourceOfFunds', sourceOfFunds)
    formData.append('interests', JSON.stringify(interests))
    formData.append('gdprConsent', String(gdprConsent))

    supportingDocuments.forEach((file) => {
      formData.append('files', file)
    })

    try {
      await publicApi.postFormData('/api/membership-applications', formData)
      setSubmitted(true)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Application could not be submitted. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="relative bg-success/5 border border-success/20 rounded-2xl p-10 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent" />
        <div className="relative">
          <div className="w-16 h-16 bg-success/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <h3 className="text-2xl font-heading font-bold text-primary">Application Submitted</h3>
          <p className="mt-3 text-neutral-600 max-w-md mx-auto">Thank you for your interest. The board reviews applications quarterly. You will receive a confirmation email shortly.</p>
        </div>
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement) && !isLastStep) {
          e.preventDefault()
          next()
        }
      }}
      noValidate
      className="scroll-mt-32"
    >
      {/* Stepper */}
      <div className="flex items-center justify-between mb-8 pb-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 min-w-0">
            <button type="button" onClick={() => goToStep(i)}
              className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 transition-all duration-300 ${i === step ? 'bg-primary text-white shadow-md shadow-primary/20' :
                i < step ? 'bg-success text-white' : 'bg-neutral-100 text-neutral-400'
                }`}>
              {i < step ? '✓' : i + 1}
            </button>
            <span className={`text-xs font-medium hidden sm:block whitespace-nowrap ${i === step ? 'text-primary' : 'text-neutral-400'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`w-6 sm:w-12 h-px mx-1 flex-shrink-0 ${i < step ? 'bg-success' : 'bg-neutral-200'}`} />}
          </div>
        ))}
      </div>

      <div className="space-y-6">
        {/* Step 1: Personal Information */}
        {step === 0 && (
          <>
            <Select label="Title" name="title" required options={TITLE_OPTIONS} value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Last Name" name="lastName" required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Surname" />
              <Input label="First Name" name="firstName" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <div className="w-6 h-[2px] bg-secondary" />
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Identification</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select label="Document Type" name="docType" required options={DOC_OPTIONS} value={docType} onChange={(e) => setDocType(e.target.value)} />
              <Input label="Document Number" name="docNumber" required value={docNumber} onChange={(e) => setDocNumber(e.target.value)} placeholder="ID, Passport, etc." />
            </div>

            <Input label="Email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
            <Input label="Educational Qualification" name="qualification" value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="Course being studied and expected graduation date" />
            <Select label="Membership Type" name="membershipType" required options={typeOptions} value={membershipType} onChange={(e) => setMembershipType(e.target.value as MembershipSlug)} />
          </>
        )}

        {/* Step 2: Addresses */}
        {step === 1 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-[2px] bg-secondary" />
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Contact Address</span>
            </div>
            <p className="text-sm text-neutral-500 mb-4">Please provide your primary address (where you can be contacted if necessary).</p>

            <Input label="Full Address (Street + Number)" name="address" required value={address} onChange={(e) => setAddress(e.target.value)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="City" name="city" required value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="Zip Code" name="zip" required value={zip} onChange={(e) => setZip(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Country" name="country" required value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Select your country" />
              <Input label="Contact Telephone Number" name="phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+123456789" />
            </div>
          </>
        )}

        {/* Step 3: Interests, Supporters & Additional */}
        {step === 2 && (
          <>
            <Input label="Declared Profession or Job" name="profession" required value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="Enter your current profession or exact job title" />

            <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent my-6" />

            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-[2px] bg-secondary" />
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">My Interests</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INTERESTS.map((interest) => (
                <label key={interest} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-300 ${interests.includes(interest) ? 'border-secondary/30 bg-secondary/5' : 'border-neutral-100 hover:border-neutral-200'
                  }`}>
                  <input type="checkbox" checked={interests.includes(interest)} onChange={() => toggleInterest(interest)} className="sr-only" />
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${interests.includes(interest) ? 'bg-secondary border-secondary' : 'border-neutral-300'
                    }`}>
                    {interests.includes(interest) && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <span className="text-sm text-neutral-700">{interest}</span>
                </label>
              ))}
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent my-6" />
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-[2px] bg-gold" />
              <span className="text-xs font-semibold text-gold uppercase tracking-wider">Membership Supporter 1</span>
            </div>
            <Input label="Name" name="sup1Name" value={sup1Name} onChange={(e) => setSup1Name(e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="City" name="sup1City" value={sup1City} onChange={(e) => setSup1City(e.target.value)} />
              <Input label="Institution" name="sup1Institution" value={sup1Institution} onChange={(e) => setSup1Institution(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 mb-2 mt-4">
              <div className="w-6 h-[2px] bg-gold" />
              <span className="text-xs font-semibold text-gold uppercase tracking-wider">Membership Supporter 2</span>
            </div>
            <Input label="Name" name="sup2Name" value={sup2Name} onChange={(e) => setSup2Name(e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="City" name="sup2City" value={sup2City} onChange={(e) => setSup2City(e.target.value)} />
              <Input label="Institution" name="sup2Institution" value={sup2Institution} onChange={(e) => setSup2Institution(e.target.value)} />
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent my-6" />
            <div className="flex flex-col gap-1">
              <label htmlFor="additionalInfo" className="text-sm font-medium text-neutral-700">Additional Information</label>
              <textarea id="additionalInfo" name="additionalInfo" rows={4} value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)}
                className="rounded-xl border border-neutral-300 hover:border-neutral-400 px-4 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-secondary/50 bg-white resize-none" />
            </div>
            <div>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <label className="text-sm font-medium text-neutral-700">Supporting Documents</label>
                {supportingDocuments.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {supportingDocuments.length} file{supportingDocuments.length > 1 ? 's' : ''} selected successfully
                  </span>
                )}
              </div>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? [])
                  const fileError = validateFiles(files)

                  if (fileError) {
                    setSupportingDocuments([])
                    setError(fileError)
                    e.target.value = ''
                    return
                  }

                  setSupportingDocuments(files)
                  setError('')
                }}
                className="mt-2 block w-full text-sm text-neutral-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-primary/5 file:text-primary hover:file:bg-primary/10 transition-colors"
              />
              {supportingDocuments.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-neutral-500" aria-live="polite">
                  {supportingDocuments.map((file) => (
                    <li key={`${file.name}-${file.size}`} className="truncate">
                      {file.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Checkbox label="I consent to the processing of my personal data in accordance with GDPR." name="gdprConsent" checked={gdprConsent} onChange={setGdprConsent} required />
            <p className="text-xs text-neutral-400">Fields marked with * must be filled in.</p>
          </>
        )}

        {/* Step 4: Final Step — bank details or provisional acceptance message */}
        {step === 3 && (
          <>
            {paymentSettings?.showBankDetails ? (
              <div className="p-6 bg-neutral-50/80 rounded-2xl border border-neutral-200/60 shadow-sm space-y-4">
                <div>
                  <h4 className="text-base font-bold text-primary mb-1">Bank Transfer Details</h4>
                  <p className="text-sm text-neutral-500">Please transfer the membership fee directly to our bank account using the details below.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm bg-white p-4 rounded-xl border border-neutral-100">
                  <div className="flex flex-col"><span className="text-neutral-400 text-[10px] sm:text-xs uppercase tracking-wider mb-0.5">Bank Name</span> <span className="text-neutral-800 font-medium">{paymentSettings.bankName}</span></div>
                  <div className="flex flex-col"><span className="text-neutral-400 text-[10px] sm:text-xs uppercase tracking-wider mb-0.5">Account Holder</span> <span className="text-neutral-800 font-medium">{paymentSettings.accountHolder}</span></div>
                  <div className="flex flex-col"><span className="text-neutral-400 text-[10px] sm:text-xs uppercase tracking-wider mb-0.5">IBAN</span> <span className="text-neutral-800 font-medium tracking-wide">{paymentSettings.iban}</span></div>
                  {paymentSettings.bic && (
                    <div className="flex flex-col"><span className="text-neutral-400 text-[10px] sm:text-xs uppercase tracking-wider mb-0.5">BIC / SWIFT</span> <span className="text-neutral-800 font-medium tracking-wide">{paymentSettings.bic}</span></div>
                  )}
                </div>

                {paymentSettings.paymentInstructions && (
                  <div className="flex items-start gap-3 p-3 bg-secondary/5 border border-secondary/20 rounded-xl">
                    <svg className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <p className="text-xs text-neutral-600 leading-relaxed">{paymentSettings.paymentInstructions}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 bg-secondary/5 rounded-2xl border border-secondary/20 shadow-sm text-center space-y-4">
                <div className="w-14 h-14 bg-secondary/10 rounded-2xl flex items-center justify-center mx-auto">
                  <svg className="w-7 h-7 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </div>
                <h4 className="text-lg font-heading font-bold text-primary">Almost done</h4>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
                  Bank transfer details are not currently shown
                </p>
                <p className="text-sm text-neutral-600 leading-relaxed max-w-xl mx-auto">
                  {paymentSettings?.provisionalMessage || DEFAULT_PROVISIONAL_MESSAGE}
                </p>
                <p className="text-xs text-neutral-400">Review your details, then submit your application below.</p>
              </div>
            )}
          </>
        )}
      </div>

      <div className="mt-6 mb-2 min-h-[76px] sm:min-h-[58px]" aria-live="polite">
        <div
          className={`flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-red-600 shadow-sm transition-opacity duration-200 ${
            error ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <p className="text-sm font-medium">{error || ' '}</p>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-6 border-t border-neutral-100">
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={prev}>
            ← Previous
          </Button>
        ) : <div />}

        {!isLastStep ? (
          <Button type="button" onClick={next}>
            Next Step →
          </Button>
        ) : (
          <Button type="button" onClick={() => void completeApplication()} disabled={!gdprConsent || submitting}>
            {submitting ? 'Submitting...' : 'Complete Application'}
          </Button>
        )}
      </div>
    </form>
  )
}
